import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  BusinessRuleError,
  HospitalBackendEngine,
  SQL_QUERY_CATALOG,
} from './src/server/hospitalEngine.ts';
import type { ApiResponse, AuthUser } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const engine = new HospitalBackendEngine();

function ok<T>(message: string, data: T, procedure?: string): ApiResponse<T> {
  return {
    success: true,
    message,
    data,
    procedure,
    timestamp: new Date().toISOString(),
  };
}

function fail(
  res: Response,
  err: unknown,
  fallbackMessage = 'Lỗi hệ thống khi xử lý yêu cầu'
): void {
  if (err instanceof BusinessRuleError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      data: null,
      ruleCode: err.ruleCode,
      procedure: err.procedure,
      timestamp: new Date().toISOString(),
    } satisfies ApiResponse<null>);
    return;
  }

  const msg = err instanceof Error ? err.message : fallbackMessage;
  res.status(500).json({
    success: false,
    message: msg,
    data: null,
    ruleCode: 'INTERNAL_ERROR',
    timestamp: new Date().toISOString(),
  } satisfies ApiResponse<null>);
}

function resolveActor(req: Request): AuthUser {
  const headerId = req.header('x-dt01-user-id');
  const parsed = headerId ? Number(headerId) : 2;
  return engine.getAccountById(Number.isFinite(parsed) ? parsed : 2);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // 1. Health endpoint matching HealthController.java
  app.get('/api/health', (_req, res) => {
    res.json(
      ok(
        'Hệ thống quản lý bệnh viện DT01 đang hoạt động',
        {
          service: 'hospital-management-dt01',
          status: 'UP',
          database: 'PostgreSQL 16 (DT01 Rules Engine)',
          activeMigrations: 'V1, V2, V3, V3_1, V4, R__phan_quyen',
        },
        'HealthController.checkHealth'
      )
    );
  });

  // 2. Auth endpoints matching AuthController.java + account listing for demo switcher
  app.get('/api/auth/accounts', (_req, res) => {
    res.json(ok('Danh sách tài khoản mẫu DT01', engine.getAccounts(), 'tai_khoan JOIN vai_tro'));
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { username, password } = req.body ?? {};
      const user = engine.login(String(username ?? ''), String(password ?? ''));
      res.json(ok('Đăng nhập thành công', user, 'AuthService.login'));
    } catch (err) {
      fail(res, err);
    }
  });

  // 3. Dashboard Analytics Overview
  app.get('/api/dashboard/overview', (_req, res) => {
    try {
      res.json(
        ok(
          'Tổng hợp dữ liệu bảng điều khiển DT01',
          engine.getDashboardOverview(),
          'Q18_ROLLUP + Q19_LAG + Q13_LOW_STOCK + Q20_CANCEL'
        )
      );
    } catch (err) {
      fail(res, err);
    }
  });

  // 4. Encounters & Prescriptions (BR02, BR03, BR05, BR06, FEFO)
  app.get('/api/encounters', (_req, res) => {
    res.json(ok('Danh sách ca khám ngoại trú', engine.getEncounters(), 'SELECT FROM ca_kham'));
  });

  app.get('/api/prescriptions', (_req, res) => {
    res.json(
      ok(
        'Danh sách đơn thuốc điện tử',
        engine.getPrescriptions(),
        'SELECT FROM don_thuoc JOIN chi_tiet_don_thuoc'
      )
    );
  });

  app.post('/api/prescriptions', (req, res) => {
    try {
      const actor = resolveActor(req);
      const created = engine.spKeDon(req.body, actor);
      res
        .status(201)
        .json(
          ok(
            `Kê đơn thành công: ${created.ma_don_thuoc} (đã giữ tồn kho qua trg_chan_ke_vuot_ton)`,
            created,
            'CALL sp_ke_don(...)'
          )
        );
    } catch (err) {
      fail(res, err);
    }
  });

  app.patch('/api/prescriptions/:donThuocId/items/:itemId', (req, res) => {
    try {
      const actor = resolveActor(req);
      const donThuocId = Number(req.params.donThuocId);
      const itemId = Number(req.params.itemId);
      const result = engine.updatePrescriptionItem(donThuocId, itemId, req.body, actor);
      res.json(
        ok(
          result.auditLog
            ? `Cập nhật thành công & đã ghi audit_log #${result.auditLog.audit_log_id} (JSONB)`
            : 'Không có trường nào thay đổi nên fn_ghi_audit bỏ qua',
          result,
          'UPDATE chi_tiet_don_thuoc -> trg_audit_chi_tiet_don_thuoc'
        )
      );
    } catch (err) {
      fail(res, err);
    }
  });

  app.post('/api/prescriptions/:donThuocId/dispense', (req, res) => {
    try {
      const actor = resolveActor(req);
      const donThuocId = Number(req.params.donThuocId);
      const dispensed = engine.spXuatKhoFefo(donThuocId, actor);
      res.json(
        ok(
          `Đã xuất kho FEFO cho đơn ${dispensed.ma_don_thuoc} (trạng thái DA_XUAT)`,
          dispensed,
          'CALL sp_xuat_kho_fefo(...)'
        )
      );
    } catch (err) {
      fail(res, err);
    }
  });

  app.delete('/api/prescriptions/:donThuocId', (req, res) => {
    try {
      const actor = resolveActor(req);
      const donThuocId = Number(req.params.donThuocId);
      const deleted = engine.deletePrescription(donThuocId, actor);
      res.json(
        ok(
          `Đã xóa đơn ${deleted.ma_don_thuoc} và ghi nhật ký kiểm toán DELETE`,
          deleted,
          'DELETE FROM don_thuoc -> trg_br05_don_thuoc + trg_audit_don_thuoc'
        )
      );
    } catch (err) {
      fail(res, err);
    }
  });

  // 5. Inventory & FEFO Batches
  app.get('/api/inventory/stock', (_req, res) => {
    res.json(
      ok(
        'Báo cáo tồn khả dụng theo fn_ton_kha_dung()',
        engine.getStockSummaries(),
        'SELECT *, fn_ton_kha_dung(thuoc_id) FROM thuoc'
      )
    );
  });

  app.post('/api/inventory/import', (req, res) => {
    try {
      const actor = resolveActor(req);
      const batch = engine.importBatch(req.body, actor);
      res
        .status(201)
        .json(
          ok(
            `Nhập lô thuốc ${batch.so_lo} thành công (+${batch.so_luong_ton} đơn vị)`,
            batch,
            'INSERT INTO phieu_nhap_kho + lo_thuoc'
          )
        );
    } catch (err) {
      fail(res, err);
    }
  });

  // 6. Audit Log JSONB (BR06 + BR13 RBAC)
  app.get('/api/audit-logs', (req, res) => {
    try {
      const actor = resolveActor(req);
      const logs = engine.getAuditLogs(actor);
      res.json(ok('Nhật ký kiểm toán JSONB (BR06)', logs, 'SELECT * FROM fn_lich_su_don(...)'));
    } catch (err) {
      fail(res, err);
    }
  });

  // 7. SQL Queries Explorer (Q01-Q20)
  app.get('/api/queries', (_req, res) => {
    res.json(ok('Danh mục truy vấn nghiệp vụ DT01', SQL_QUERY_CATALOG, 'database/queries.sql'));
  });

  app.get('/api/queries/:code', (req, res) => {
    try {
      const result = engine.executeBusinessQuery(req.params.code);
      res.json(ok(`Thực thi truy vấn ${result.query.code} thành công`, result, `queries.sql::${result.query.code}`));
    } catch (err) {
      fail(res, err);
    }
  });

  // 8. Reset Demo State
  app.post('/api/demo/reset', (_req, res) => {
    engine.reset();
    res.json(ok('Đã khôi phục dữ liệu mẫu DT01 về trạng thái ban đầu', { reset: true }, '01_danh_muc.sql'));
  });

  // Vite middleware in dev / static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`DT01 Hospital Backend Dashboard running on http://localhost:${port}`);
  });
}

startServer();
