import type {
  AuditFieldDiff,
  AuditLogRecord,
  AuthUser,
  CaKhamItem,
  ChiTietDonThuocItem,
  DashboardOverview,
  DbRoleName,
  DepartmentRevenuePoint,
  DoctorCancelRatePoint,
  DonThuocRecord,
  KhoaPhong,
  LoThuoc,
  MonthlyRevenuePoint,
  RoleCode,
  SqlQueryCatalogItem,
  SqlQueryExecutionResult,
  ThuocStockSummary,
  XuatLoRecord,
} from '../shared/types';

export class BusinessRuleError extends Error {
  public readonly statusCode: number;
  public readonly ruleCode: string;
  public readonly procedure: string;

  constructor(statusCode: number, ruleCode: string, message: string, procedure: string) {
    super(message);
    this.name = 'BusinessRuleError';
    this.statusCode = statusCode;
    this.ruleCode = ruleCode;
    this.procedure = procedure;
  }
}

interface InternalAccount {
  tai_khoan_id: number;
  nhan_vien_id: number;
  ma_nhan_vien: string;
  ten_dang_nhap: string;
  ho_ten: string;
  chuc_danh: string;
  ma_vai_tro: RoleCode;
  ten_vai_tro: string;
  db_role_name: DbRoleName;
  ten_khoa: string;
}

interface InternalThuoc {
  thuoc_id: number;
  ma_thuoc: string;
  ten_thuoc: string;
  hoat_chat: string;
  don_vi_tinh: string;
  gia_ban: number;
  nguong_canh_bao: number;
  thuoc_bhyt: boolean;
  is_active: boolean;
}

export interface CreatePrescriptionInput {
  ca_kham_id: number;
  bac_si_id?: number;
  loi_dan: string;
  ds_thuoc: Array<{
    thuoc_id: number;
    so_luong: number;
    lieu_dung: string;
    so_ngay_dung: number;
    cach_dung: string;
  }>;
}

export interface UpdatePrescriptionItemInput {
  so_luong?: number;
  lieu_dung?: string;
  so_ngay_dung?: number;
  cach_dung?: string;
}

export interface ImportBatchInput {
  thuoc_id: number;
  so_lo: string;
  ngay_san_xuat: string;
  han_su_dung: string;
  so_luong_nhap: number;
  nha_cung_cap: string;
}

function addDays(baseDate: Date, days: number): string {
  const d = new Date(baseDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const KHOA_PHONG_SEED: KhoaPhong[] = [
  { khoa_phong_id: 1, ma_khoa: 'BGD', ten_khoa: 'Ban Giám đốc', loai_khoa: 'QUAN_TRI', parent_id: null, is_active: true },
  { khoa_phong_id: 2, ma_khoa: 'KHOA_NOI', ten_khoa: 'Khoa Nội tổng hợp', loai_khoa: 'KHOA_LAM_SANG', parent_id: null, is_active: true },
  { khoa_phong_id: 3, ma_khoa: 'KHOA_NGOAI', ten_khoa: 'Khoa Ngoại tổng hợp', loai_khoa: 'KHOA_LAM_SANG', parent_id: null, is_active: true },
  { khoa_phong_id: 4, ma_khoa: 'KHOA_NHI', ten_khoa: 'Khoa Nhi', loai_khoa: 'KHOA_LAM_SANG', parent_id: null, is_active: true },
  { khoa_phong_id: 5, ma_khoa: 'KHOA_XN', ten_khoa: 'Khoa Xét nghiệm', loai_khoa: 'CAN_LAM_SANG', parent_id: null, is_active: true },
  { khoa_phong_id: 6, ma_khoa: 'KHOA_CDHA', ten_khoa: 'Khoa Chẩn đoán hình ảnh', loai_khoa: 'CAN_LAM_SANG', parent_id: null, is_active: true },
  { khoa_phong_id: 7, ma_khoa: 'KHOA_DUOC', ten_khoa: 'Khoa Dược', loai_khoa: 'DUOC', parent_id: null, is_active: true },
  { khoa_phong_id: 8, ma_khoa: 'PHONG_KHAM_NOI', ten_khoa: 'Phòng khám Nội 01', loai_khoa: 'KHOA_LAM_SANG', parent_id: 2, is_active: true },
  { khoa_phong_id: 9, ma_khoa: 'PHONG_KHAM_NHI', ten_khoa: 'Phòng khám Nhi 01', loai_khoa: 'KHOA_LAM_SANG', parent_id: 4, is_active: true },
  { khoa_phong_id: 10, ma_khoa: 'PHONG_LAY_MAU', ten_khoa: 'Phòng lấy mẫu', loai_khoa: 'CAN_LAM_SANG', parent_id: 5, is_active: true },
  { khoa_phong_id: 11, ma_khoa: 'KHOA_HANH_CHINH', ten_khoa: 'Khoa Hành chính', loai_khoa: 'HANH_CHINH', parent_id: null, is_active: true },
];

const ACCOUNTS_SEED: InternalAccount[] = [
  {
    tai_khoan_id: 1,
    nhan_vien_id: 1,
    ma_nhan_vien: 'NV0001',
    ten_dang_nhap: 'admin',
    ho_ten: 'Nguyễn Văn Minh',
    chuc_danh: 'Quản trị viên',
    ma_vai_tro: 'ADMIN',
    ten_vai_tro: 'Quản trị hệ thống',
    db_role_name: 'role_admin',
    ten_khoa: 'Ban Giám đốc',
  },
  {
    tai_khoan_id: 2,
    nhan_vien_id: 2,
    ma_nhan_vien: 'NV0002',
    ten_dang_nhap: 'bacsi.noi',
    ho_ten: 'BS. Trần Thị Lan',
    chuc_danh: 'Bác sĩ Nội',
    ma_vai_tro: 'BAC_SI',
    ten_vai_tro: 'Bác sĩ',
    db_role_name: 'role_doctor',
    ten_khoa: 'Khoa Nội tổng hợp',
  },
  {
    tai_khoan_id: 3,
    nhan_vien_id: 3,
    ma_nhan_vien: 'NV0003',
    ten_dang_nhap: 'bacsi.ngoai',
    ho_ten: 'BS. Lê Quang Huy',
    chuc_danh: 'Bác sĩ Ngoại',
    ma_vai_tro: 'BAC_SI',
    ten_vai_tro: 'Bác sĩ',
    db_role_name: 'role_doctor',
    ten_khoa: 'Khoa Ngoại tổng hợp',
  },
  {
    tai_khoan_id: 4,
    nhan_vien_id: 4,
    ma_nhan_vien: 'NV0004',
    ten_dang_nhap: 'bacsi.nhi',
    ho_ten: 'BS. Phạm Thu Hà',
    chuc_danh: 'Bác sĩ Nhi',
    ma_vai_tro: 'BAC_SI',
    ten_vai_tro: 'Bác sĩ',
    db_role_name: 'role_doctor',
    ten_khoa: 'Khoa Nhi',
  },
  {
    tai_khoan_id: 5,
    nhan_vien_id: 5,
    ma_nhan_vien: 'NV0005',
    ten_dang_nhap: 'duocsi',
    ho_ten: 'DS. Đỗ Văn Kiên',
    chuc_danh: 'Dược sĩ',
    ma_vai_tro: 'DUOC_SI',
    ten_vai_tro: 'Dược sĩ',
    db_role_name: 'role_pharmacist',
    ten_khoa: 'Khoa Dược',
  },
  {
    tai_khoan_id: 6,
    nhan_vien_id: 6,
    ma_nhan_vien: 'NV0006',
    ten_dang_nhap: 'ktv.xetnghiem',
    ho_ten: 'KTV. Vũ Thị Mai',
    chuc_danh: 'Kỹ thuật viên xét nghiệm',
    ma_vai_tro: 'KTV',
    ten_vai_tro: 'Kỹ thuật viên',
    db_role_name: 'role_technician',
    ten_khoa: 'Khoa Xét nghiệm',
  },
  {
    tai_khoan_id: 8,
    nhan_vien_id: 8,
    ma_nhan_vien: 'NV0008',
    ten_dang_nhap: 'tiepdon',
    ho_ten: 'Bùi Ngọc Anh',
    chuc_danh: 'Nhân viên tiếp đón',
    ma_vai_tro: 'HANH_CHINH',
    ten_vai_tro: 'Nhân viên hành chính',
    db_role_name: 'role_receptionist',
    ten_khoa: 'Khoa Hành chính',
  },
];

const THUOC_SEED: InternalThuoc[] = [
  { thuoc_id: 1, ma_thuoc: 'T001', ten_thuoc: 'Paracetamol 500 mg', hoat_chat: 'Paracetamol', don_vi_tinh: 'Viên', gia_ban: 1500, nguong_canh_bao: 20, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 2, ma_thuoc: 'T002', ten_thuoc: 'Amoxicillin 500 mg', hoat_chat: 'Amoxicillin', don_vi_tinh: 'Viên', gia_ban: 2500, nguong_canh_bao: 30, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 3, ma_thuoc: 'T003', ten_thuoc: 'Vitamin C 500 mg', hoat_chat: 'Axit ascorbic', don_vi_tinh: 'Viên', gia_ban: 1200, nguong_canh_bao: 20, thuoc_bhyt: false, is_active: true },
  { thuoc_id: 4, ma_thuoc: 'T004', ten_thuoc: 'Oresol', hoat_chat: 'Glucose và chất điện giải', don_vi_tinh: 'Gói', gia_ban: 5000, nguong_canh_bao: 15, thuoc_bhyt: false, is_active: true },
  { thuoc_id: 5, ma_thuoc: 'T005', ten_thuoc: 'Loratadin 10 mg', hoat_chat: 'Loratadin', don_vi_tinh: 'Viên', gia_ban: 1800, nguong_canh_bao: 20, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 6, ma_thuoc: 'T006', ten_thuoc: 'Omeprazol 20 mg', hoat_chat: 'Omeprazol', don_vi_tinh: 'Viên', gia_ban: 2200, nguong_canh_bao: 20, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 7, ma_thuoc: 'T007', ten_thuoc: 'Metformin 500 mg', hoat_chat: 'Metformin', don_vi_tinh: 'Viên', gia_ban: 1300, nguong_canh_bao: 25, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 8, ma_thuoc: 'T008', ten_thuoc: 'Natri clorid 0,9%', hoat_chat: 'Natri clorid', don_vi_tinh: 'Chai', gia_ban: 9000, nguong_canh_bao: 10, thuoc_bhyt: true, is_active: true },
  { thuoc_id: 9, ma_thuoc: 'T009', ten_thuoc: 'Men vi sinh', hoat_chat: 'Lợi khuẩn có ích', don_vi_tinh: 'Gói', gia_ban: 6500, nguong_canh_bao: 15, thuoc_bhyt: false, is_active: true },
  { thuoc_id: 10, ma_thuoc: 'T010', ten_thuoc: 'Siro ho thảo dược', hoat_chat: 'Cao thảo dược', don_vi_tinh: 'Chai', gia_ban: 32000, nguong_canh_bao: 10, thuoc_bhyt: false, is_active: true },
  { thuoc_id: 11, ma_thuoc: 'T011', ten_thuoc: 'Dung dịch sát khuẩn', hoat_chat: 'Povidone iodine', don_vi_tinh: 'Chai', gia_ban: 18000, nguong_canh_bao: 10, thuoc_bhyt: false, is_active: true },
  { thuoc_id: 12, ma_thuoc: 'T012', ten_thuoc: 'Kem bôi ngoài da', hoat_chat: 'Hoạt chất bôi da', don_vi_tinh: 'Tuýp', gia_ban: 27000, nguong_canh_bao: 10, thuoc_bhyt: false, is_active: true },
];

const MONTHLY_BASE_DATA: Array<{ thang: string; label: string; so_hoa_don: number; doanh_thu: number; bhyt_chi_tra: number }> = [
  { thang: '2026-01', label: 'Th 01', so_hoa_don: 742, doanh_thu: 412500000, bhyt_chi_tra: 198400000 },
  { thang: '2026-02', label: 'Th 02', so_hoa_don: 688, doanh_thu: 389200000, bhyt_chi_tra: 184600000 },
  { thang: '2026-03', label: 'Th 03', so_hoa_don: 815, doanh_thu: 458900000, bhyt_chi_tra: 221800000 },
  { thang: '2026-04', label: 'Th 04', so_hoa_don: 846, doanh_thu: 486300000, bhyt_chi_tra: 236500000 },
  { thang: '2026-05', label: 'Th 05', so_hoa_don: 902, doanh_thu: 524700000, bhyt_chi_tra: 251200000 },
  { thang: '2026-06', label: 'Th 06', so_hoa_don: 874, doanh_thu: 508400000, bhyt_chi_tra: 244100000 },
  { thang: '2026-07', label: 'Th 07', so_hoa_don: 938, doanh_thu: 559800000, bhyt_chi_tra: 269700000 },
  { thang: '2026-08', label: 'Th 08', so_hoa_don: 964, doanh_thu: 582400000, bhyt_chi_tra: 281500000 },
  { thang: '2026-09', label: 'Th 09', so_hoa_don: 918, doanh_thu: 547600000, bhyt_chi_tra: 264200000 },
  { thang: '2026-10', label: 'Th 10', so_hoa_don: 1012, doanh_thu: 621900000, bhyt_chi_tra: 304800000 },
  { thang: '2026-11', label: 'Th 11', so_hoa_don: 1068, doanh_thu: 664500000, bhyt_chi_tra: 326100000 },
  { thang: '2026-12', label: 'Th 12', so_hoa_don: 1124, doanh_thu: 718200000, bhyt_chi_tra: 352900000 },
];

const DEPARTMENT_REVENUE_SEED: DepartmentRevenuePoint[] = [
  { ma_khoa: 'KHOA_NOI', ten_khoa: 'Khoa Nội tổng hợp', so_ca_kham: 3420, so_hoa_don: 3290, doanh_thu: 2145600000, bhyt_chi_tra: 1094200000 },
  { ma_khoa: 'KHOA_NGOAI', ten_khoa: 'Khoa Ngoại tổng hợp', so_ca_kham: 2180, so_hoa_don: 2095, doanh_thu: 1628400000, bhyt_chi_tra: 765300000 },
  { ma_khoa: 'KHOA_NHI', ten_khoa: 'Khoa Nhi', so_ca_kham: 2640, so_hoa_don: 2580, doanh_thu: 1218900000, bhyt_chi_tra: 646000000 },
  { ma_khoa: 'KHOA_CDHA', ten_khoa: 'Khoa Chẩn đoán hình ảnh', so_ca_kham: 1510, so_hoa_don: 1478, doanh_thu: 892500000, bhyt_chi_tra: 382400000 },
  { ma_khoa: 'KHOA_XN', ten_khoa: 'Khoa Xét nghiệm', so_ca_kham: 1490, so_hoa_don: 1448, doanh_thu: 589000000, bhyt_chi_tra: 247900000 },
];

const DOCTOR_CANCEL_RATES_SEED: DoctorCancelRatePoint[] = [
  { ma_nhan_vien: 'NV0002', ten_bac_si: 'BS. Trần Thị Lan', ten_khoa: 'Khoa Nội tổng hợp', tong_lich_hen: 486, so_lich_huy: 24, ty_le_huy_pct: 4.94 },
  { ma_nhan_vien: 'NV0003', ten_bac_si: 'BS. Lê Quang Huy', ten_khoa: 'Khoa Ngoại tổng hợp', tong_lich_hen: 372, so_lich_huy: 34, ty_le_huy_pct: 9.14 },
  { ma_nhan_vien: 'NV0004', ten_bac_si: 'BS. Phạm Thu Hà', ten_khoa: 'Khoa Nhi', tong_lich_hen: 418, so_lich_huy: 29, ty_le_huy_pct: 6.94 },
  { ma_nhan_vien: 'NV0010', ten_bac_si: 'BS. Ngô Tuấn Anh', ten_khoa: 'Phòng khám Nội 01', tong_lich_hen: 310, so_lich_huy: 38, ty_le_huy_pct: 12.26 },
  { ma_nhan_vien: 'NV0011', ten_bac_si: 'BS. Mai Phương Thảo', ten_khoa: 'Phòng khám Nhi 01', tong_lich_hen: 295, so_lich_huy: 18, ty_le_huy_pct: 6.10 },
];

export const SQL_QUERY_CATALOG: SqlQueryCatalogItem[] = [
  {
    code: 'Q18',
    title: 'Doanh thu hóa đơn đã thanh toán theo tháng & khoa (ROLLUP)',
    author: 'TV5 – Đinh Tuấn Cường',
    technique: 'GROUP BY ROLLUP',
    tables: ['hoa_don', 'ca_kham', 'khoa_phong'],
    sql: `SELECT
  CASE WHEN GROUPING(TO_CHAR(COALESCE(
      hd.ngay_thanh_toan, hd.ngay_lap), 'YYYY-MM')) = 1
    THEN 'TỔNG CỘNG'
    ELSE TO_CHAR(COALESCE(
      hd.ngay_thanh_toan, hd.ngay_lap), 'YYYY-MM')
  END AS thang,
  CASE WHEN GROUPING(kp.ten_khoa) = 1
    THEN 'Tổng trong tháng'
    ELSE kp.ten_khoa
  END AS ten_khoa,
  COUNT(hd.hoa_don_id) AS so_hoa_don,
  SUM(hd.tong_tien) AS tong_doanh_thu
FROM hoa_don hd
JOIN ca_kham ck ON ck.ca_kham_id = hd.ca_kham_id
JOIN khoa_phong kp ON kp.khoa_phong_id = ck.khoa_phong_id
WHERE hd.trang_thai = 'DA_THANH_TOAN'
GROUP BY ROLLUP (
  TO_CHAR(COALESCE(hd.ngay_thanh_toan, hd.ngay_lap), 'YYYY-MM'),
  kp.ten_khoa
);`,
  },
  {
    code: 'Q19',
    title: 'So sánh tăng trưởng doanh thu tháng với tháng liền trước (MoM)',
    author: 'TV5 – Đinh Tuấn Cường',
    technique: 'CTE + Window (LAG)',
    tables: ['hoa_don'],
    sql: `WITH doanh_thu_thang AS (
    SELECT TO_CHAR(COALESCE(ngay_thanh_toan, ngay_lap), 'YYYY-MM') AS thang,
           COUNT(hoa_don_id) AS so_hoa_don,
           SUM(tong_tien) AS doanh_thu
    FROM hoa_don WHERE trang_thai = 'DA_THANH_TOAN'
    GROUP BY 1
)
SELECT thang, so_hoa_don, doanh_thu,
       LAG(doanh_thu) OVER (ORDER BY thang) AS thang_truoc,
       ROUND(100.0 * (doanh_thu - LAG(doanh_thu) OVER (ORDER BY thang))
             / NULLIF(LAG(doanh_thu) OVER (ORDER BY thang), 0), 2) AS tang_truong_pct
FROM doanh_thu_thang ORDER BY thang;`,
  },
  {
    code: 'Q13',
    title: 'Thuốc có tổng tồn khả dụng các lô còn hạn dưới ngưỡng cảnh báo',
    author: 'TV4 – Phùng Thị Minh Ánh',
    technique: 'GROUP BY + HAVING',
    tables: ['thuoc', 'lo_thuoc'],
    sql: `SELECT t.thuoc_id, t.ma_thuoc, t.ten_thuoc, t.nguong_canh_bao,
       COALESCE(SUM(lt.so_luong_ton), 0) AS tong_ton_con_han
FROM thuoc t
LEFT JOIN lo_thuoc lt
  ON lt.thuoc_id = t.thuoc_id
 AND lt.han_su_dung >= CURRENT_DATE
 AND lt.so_luong_ton > 0
GROUP BY t.thuoc_id, t.ma_thuoc, t.ten_thuoc, t.nguong_canh_bao
HAVING COALESCE(SUM(lt.so_luong_ton), 0) < t.nguong_canh_bao;`,
  },
  {
    code: 'Q14',
    title: 'Lô thuốc hết hạn trong 30 ngày tới sắp theo FEFO',
    author: 'TV4 – Phùng Thị Minh Ánh',
    technique: 'JOIN ≥ 3 bảng (FEFO)',
    tables: ['lo_thuoc', 'thuoc', 'chi_tiet_phieu_nhap', 'phieu_nhap_kho', 'nha_cung_cap'],
    sql: `SELECT lt.so_lo, lt.han_su_dung, lt.so_luong_ton,
       t.ma_thuoc, t.ten_thuoc, ncc.ten_ncc
FROM lo_thuoc lt
JOIN thuoc t ON t.thuoc_id = lt.thuoc_id
JOIN chi_tiet_phieu_nhap ctpn ON ctpn.lo_thuoc_id = lt.lo_thuoc_id
JOIN phieu_nhap_kho pn ON pn.phieu_nhap_id = ctpn.phieu_nhap_id
JOIN nha_cung_cap ncc ON ncc.nha_cung_cap_id = pn.nha_cung_cap_id
WHERE lt.han_su_dung >= CURRENT_DATE
  AND lt.han_su_dung <= CURRENT_DATE + INTERVAL '30 days'
  AND lt.so_luong_ton > 0
ORDER BY lt.han_su_dung ASC;`,
  },
  {
    code: 'Q12',
    title: 'Đơn thuốc bị sửa số lượng trong tuần (truy xuất JSONB audit_log)',
    author: 'TV3 – Lương Tiến Dũng',
    technique: 'JSONB Path Extraction',
    tables: ['audit_log', 'don_thuoc', 'thuoc', 'tai_khoan', 'nhan_vien'],
    sql: `SELECT a.thoi_diem, d.ma_don_thuoc, th.ten_thuoc,
       COALESCE(nv.ho_ten || ' (' || tk.ten_dang_nhap || ')', 'Không xác định') AS nguoi_sua,
       (a.data_changes -> 'changed' -> 'so_luong' ->> 'old')::INT AS so_luong_cu,
       (a.data_changes -> 'changed' -> 'so_luong' ->> 'new')::INT AS so_luong_moi
FROM audit_log a
JOIN don_thuoc d ON d.don_thuoc_id = (a.data_changes -> 'old' ->> 'don_thuoc_id')::BIGINT
JOIN thuoc th ON th.thuoc_id = (a.data_changes -> 'old' ->> 'thuoc_id')::BIGINT
LEFT JOIN tai_khoan tk ON tk.tai_khoan_id = a.nguoi_thuc_hien
LEFT JOIN nhan_vien nv ON nv.nhan_vien_id = tk.nhan_vien_id
WHERE a.ten_bang = 'chi_tiet_don_thuoc'
  AND a.hanh_dong = 'UPDATE'
  AND a.data_changes -> 'changed' -> 'so_luong' IS NOT NULL
ORDER BY a.thoi_diem DESC;`,
  },
  {
    code: 'Q06',
    title: 'Cây phân cấp khoa – phòng trực thuộc kèm cấp độ',
    author: 'TV2 – Nguyễn Thị Thùy Dung',
    technique: 'WITH RECURSIVE (CTE đệ quy)',
    tables: ['khoa_phong'],
    sql: `WITH RECURSIVE cay_khoa AS (
    SELECT khoa_phong_id, ma_khoa, ten_khoa, loai_khoa, parent_id, 1 AS cap_do
    FROM khoa_phong WHERE parent_id IS NULL
    UNION ALL
    SELECT k.khoa_phong_id, k.ma_khoa, k.ten_khoa, k.loai_khoa, k.parent_id, c.cap_do + 1
    FROM khoa_phong k
    JOIN cay_khoa c ON c.khoa_phong_id = k.parent_id
)
SELECT ma_khoa, ten_khoa, loai_khoa, cap_do FROM cay_khoa ORDER BY cap_do, ma_khoa;`,
  },
  {
    code: 'Q20',
    title: 'Tỷ lệ lịch hẹn bị hủy theo từng bác sĩ',
    author: 'TV5 – Đinh Tuấn Cường',
    technique: 'GROUP BY + Aggregate FILTER',
    tables: ['lich_hen', 'nhan_vien', 'khoa_phong'],
    sql: `SELECT bs.ma_nhan_vien, bs.ho_ten AS ten_bac_si, kp.ten_khoa,
       COUNT(lh.lich_hen_id) AS tong_lich_hen,
       COUNT(lh.lich_hen_id) FILTER (WHERE lh.trang_thai = 'DA_HUY') AS so_lich_huy,
       ROUND(100.0 * COUNT(lh.lich_hen_id) FILTER (WHERE lh.trang_thai = 'DA_HUY')
             / NULLIF(COUNT(lh.lich_hen_id), 0), 2) AS ty_le_huy_pct
FROM lich_hen lh
JOIN nhan_vien bs ON bs.nhan_vien_id = lh.bac_si_id
JOIN khoa_phong kp ON kp.khoa_phong_id = bs.khoa_phong_id
GROUP BY bs.ma_nhan_vien, bs.ho_ten, kp.ten_khoa
ORDER BY ty_le_huy_pct DESC;`,
  },
];

export class HospitalBackendEngine {
  private readonly referenceDate: Date;
  private batches: LoThuoc[] = [];
  private encounters: CaKhamItem[] = [];
  private prescriptions: DonThuocRecord[] = [];
  private auditLogs: AuditLogRecord[] = [];
  private nextPrescriptionId = 1001;
  private nextDetailId = 5001;
  private nextBatchId = 200;
  private nextAuditId = 9001;

  constructor(referenceDate: Date = new Date()) {
    this.referenceDate = new Date(referenceDate);
    this.reset();
  }

  public getTodayStr(): string {
    return this.referenceDate.toISOString().slice(0, 10);
  }

  public reset(): void {
    const today = this.referenceDate;
    this.nextPrescriptionId = 1005;
    this.nextDetailId = 5010;
    this.nextBatchId = 220;
    this.nextAuditId = 9004;

    // Faithful to 01_danh_muc.sql special review lots + healthy lots for other medicines
    this.batches = [
      // T001: special low-stock lot = 5 (nguong_canh_bao = 20)
      { lo_thuoc_id: 1, thuoc_id: 1, so_lo: 'PARA-LOW-01', ngay_san_xuat: addDays(today, -30), han_su_dung: addDays(today, 365), so_luong_ton: 5, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2026-001' },
      // T002: special low-stock lot = 3 (nguong_canh_bao = 30)
      { lo_thuoc_id: 2, thuoc_id: 2, so_lo: 'AMOX-LOW-01', ngay_san_xuat: addDays(today, -30), han_su_dung: addDays(today, 400), so_luong_ton: 3, nha_cung_cap: 'Công ty Dược Minh Châu', ma_phieu_nhap: 'PN2026-002' },
      // T003: Vitamin C — 2 batches (1 expiring in 18 days for Q14 FEFO demo)
      { lo_thuoc_id: 3, thuoc_id: 3, so_lo: 'VITC-26A', ngay_san_xuat: addDays(today, -340), han_su_dung: addDays(today, 18), so_luong_ton: 28, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2026-003' },
      { lo_thuoc_id: 4, thuoc_id: 3, so_lo: 'VITC-26B', ngay_san_xuat: addDays(today, -60), han_su_dung: addDays(today, 300), so_luong_ton: 65, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2026-011' },
      // T004: Oresol
      { lo_thuoc_id: 5, thuoc_id: 4, so_lo: 'ORES-2601', ngay_san_xuat: addDays(today, -90), han_su_dung: addDays(today, 275), so_luong_ton: 54, nha_cung_cap: 'Nhà phân phối Dược Phương Nam', ma_phieu_nhap: 'PN2026-004' },
      // T005: Loratadin — expiring in 24 days
      { lo_thuoc_id: 6, thuoc_id: 5, so_lo: 'LORA-FEFO-01', ngay_san_xuat: addDays(today, -330), han_su_dung: addDays(today, 24), so_luong_ton: 14, nha_cung_cap: 'Công ty Dược Minh Châu', ma_phieu_nhap: 'PN2026-005' },
      { lo_thuoc_id: 7, thuoc_id: 5, so_lo: 'LORA-2609', ngay_san_xuat: addDays(today, -45), han_su_dung: addDays(today, 320), so_luong_ton: 42, nha_cung_cap: 'Công ty Dược Minh Châu', ma_phieu_nhap: 'PN2026-014' },
      // T006: Omeprazol
      { lo_thuoc_id: 8, thuoc_id: 6, so_lo: 'OMEP-2603', ngay_san_xuat: addDays(today, -80), han_su_dung: addDays(today, 290), so_luong_ton: 48, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2026-006' },
      // T007: Metformin — below threshold (16 vs 25)
      { lo_thuoc_id: 9, thuoc_id: 7, so_lo: 'METF-2602', ngay_san_xuat: addDays(today, -120), han_su_dung: addDays(today, 220), so_luong_ton: 16, nha_cung_cap: 'Nhà phân phối Dược Phương Nam', ma_phieu_nhap: 'PN2026-007' },
      // T008: Natri clorid 0.9% — expiring in 12 days
      { lo_thuoc_id: 10, thuoc_id: 8, so_lo: 'NACL-FEFO-09', ngay_san_xuat: addDays(today, -350), han_su_dung: addDays(today, 12), so_luong_ton: 19, nha_cung_cap: 'Công ty Thiết bị Y tế Hòa Bình', ma_phieu_nhap: 'PN2026-008' },
      // T009: Men vi sinh
      { lo_thuoc_id: 11, thuoc_id: 9, so_lo: 'MENV-2607', ngay_san_xuat: addDays(today, -50), han_su_dung: addDays(today, 310), so_luong_ton: 38, nha_cung_cap: 'Công ty Dược Minh Châu', ma_phieu_nhap: 'PN2026-009' },
      // T010: special expired-only lot = 40 (available must be 0!)
      { lo_thuoc_id: 12, thuoc_id: 10, so_lo: 'SIRO-EXPIRED-01', ngay_san_xuat: addDays(today, -730), han_su_dung: addDays(today, -365), so_luong_ton: 40, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2025-019' },
      // T011: special expired-only lot = 25 (available must be 0!)
      { lo_thuoc_id: 13, thuoc_id: 11, so_lo: 'SATKHUAN-EXPIRED-01', ngay_san_xuat: addDays(today, -700), han_su_dung: addDays(today, -335), so_luong_ton: 25, nha_cung_cap: 'Công ty Vật tư Y tế Thành Đạt', ma_phieu_nhap: 'PN2025-024' },
      // T012: Kem bôi ngoài da
      { lo_thuoc_id: 14, thuoc_id: 12, so_lo: 'KEMB-2610', ngay_san_xuat: addDays(today, -40), han_su_dung: addDays(today, 330), so_luong_ton: 24, nha_cung_cap: 'Công ty Dược Việt An', ma_phieu_nhap: 'PN2026-015' },
    ];

    this.encounters = [
      {
        ca_kham_id: 301,
        ma_ca_kham: 'CK20261219-001',
        benh_nhan_id: 101,
        ma_benh_nhan: 'BN000101',
        ten_benh_nhan: 'Nguyễn Thị Thảo',
        bac_si_id: 2,
        ten_bac_si: 'BS. Trần Thị Lan',
        khoa_phong_id: 2,
        ten_khoa: 'Khoa Nội tổng hợp',
        chan_doan: 'Viêm họng cấp, sốt nhẹ',
        trang_thai: 'DANG_KHAM',
        thoi_gian_kham: `${addDays(today, 0)}T08:15:00+07:00`,
        has_active_prescription: false,
      },
      {
        ca_kham_id: 302,
        ma_ca_kham: 'CK20261219-002',
        benh_nhan_id: 102,
        ma_benh_nhan: 'BN000102',
        ten_benh_nhan: 'Trần Văn Bình',
        bac_si_id: 2,
        ten_bac_si: 'BS. Trần Thị Lan',
        khoa_phong_id: 2,
        ten_khoa: 'Khoa Nội tổng hợp',
        chan_doan: 'Trào ngược dạ dày thực quản (GERD)',
        trang_thai: 'DANG_KHAM',
        thoi_gian_kham: `${addDays(today, 0)}T08:30:00+07:00`,
        has_active_prescription: false,
      },
      {
        ca_kham_id: 303,
        ma_ca_kham: 'CK20261219-003',
        benh_nhan_id: 103,
        ma_benh_nhan: 'BN000103',
        ten_benh_nhan: 'Lê Quang Minh',
        bac_si_id: 3,
        ten_bac_si: 'BS. Lê Quang Huy',
        khoa_phong_id: 3,
        ten_khoa: 'Khoa Ngoại tổng hợp',
        chan_doan: 'Chấn thương phần mềm cổ chân phải',
        trang_thai: 'DANG_KHAM',
        thoi_gian_kham: `${addDays(today, 0)}T08:45:00+07:00`,
        has_active_prescription: false,
      },
      {
        ca_kham_id: 304,
        ma_ca_kham: 'CK20261219-004',
        benh_nhan_id: 104,
        ma_benh_nhan: 'BN000104',
        ten_benh_nhan: 'Phạm Ngọc Linh',
        bac_si_id: 4,
        ten_bac_si: 'BS. Phạm Thu Hà',
        khoa_phong_id: 4,
        ten_khoa: 'Khoa Nhi',
        chan_doan: 'Viêm mũi dị ứng theo mùa',
        trang_thai: 'DANG_KHAM',
        thoi_gian_kham: `${addDays(today, 0)}T09:00:00+07:00`,
        has_active_prescription: true,
      },
      {
        ca_kham_id: 305,
        ma_ca_kham: 'CK20261218-088',
        benh_nhan_id: 105,
        ma_benh_nhan: 'BN000105',
        ten_benh_nhan: 'Hoàng Minh Quân',
        bac_si_id: 2,
        ten_bac_si: 'BS. Trần Thị Lan',
        khoa_phong_id: 2,
        ten_khoa: 'Khoa Nội tổng hợp',
        chan_doan: 'Đái tháo đường type 2 tái khám định kỳ',
        trang_thai: 'HOAN_THANH',
        thoi_gian_kham: `${addDays(today, -1)}T14:20:00+07:00`,
        has_active_prescription: true,
      },
      {
        ca_kham_id: 306,
        ma_ca_kham: 'CK20261218-092',
        benh_nhan_id: 106,
        ma_benh_nhan: 'BN000106',
        ten_benh_nhan: 'Nguyễn Văn Dũng',
        bac_si_id: 4,
        ten_bac_si: 'BS. Phạm Thu Hà',
        khoa_phong_id: 4,
        ten_khoa: 'Khoa Nhi',
        chan_doan: 'Rối loạn tiêu hóa cấp, mất nước nhẹ',
        trang_thai: 'DANG_KHAM',
        thoi_gian_kham: `${addDays(today, 0)}T09:15:00+07:00`,
        has_active_prescription: true,
      },
    ];

    this.prescriptions = [
      {
        don_thuoc_id: 1001,
        ma_don_thuoc: 'DT20261219-000001',
        ca_kham_id: 304,
        ma_ca_kham: 'CK20261219-004',
        ma_benh_nhan: 'BN000104',
        ten_benh_nhan: 'Phạm Ngọc Linh',
        bac_si_id: 4,
        ten_bac_si: 'BS. Phạm Thu Hà',
        duoc_si_xuat_id: null,
        ten_duoc_si: null,
        ten_khoa: 'Khoa Nhi',
        ngay_ke: `${addDays(today, 0)}T09:10:00+07:00`,
        thoi_gian_xuat: null,
        loi_dan: 'Uống nhiều nước, tránh gió lạnh, tái khám sau 5 ngày nếu không giảm.',
        trang_thai: 'CHO_XUAT',
        tong_tien_thuoc: 27600,
        items: [
          {
            chi_tiet_dt_id: 5001,
            don_thuoc_id: 1001,
            thuoc_id: 5,
            ma_thuoc: 'T005',
            ten_thuoc: 'Loratadin 10 mg',
            don_vi_tinh: 'Viên',
            so_luong: 10,
            don_gia: 1800,
            lieu_dung: '1 viên/ngày buổi tối',
            so_ngay_dung: 10,
            cach_dung: 'Uống sau ăn tối',
          },
          {
            chi_tiet_dt_id: 5002,
            don_thuoc_id: 1001,
            thuoc_id: 3,
            ma_thuoc: 'T003',
            ten_thuoc: 'Vitamin C 500 mg',
            don_vi_tinh: 'Viên',
            so_luong: 8,
            don_gia: 1200,
            lieu_dung: '1 viên x 1 lần/ngày',
            so_ngay_dung: 8,
            cach_dung: 'Uống sau ăn sáng',
          },
        ],
        fefo_allocations: [],
      },
      {
        don_thuoc_id: 1002,
        ma_don_thuoc: 'DT20261218-000088',
        ca_kham_id: 305,
        ma_ca_kham: 'CK20261218-088',
        ma_benh_nhan: 'BN000105',
        ten_benh_nhan: 'Hoàng Minh Quân',
        bac_si_id: 2,
        ten_bac_si: 'BS. Trần Thị Lan',
        duoc_si_xuat_id: 5,
        ten_duoc_si: 'DS. Đỗ Văn Kiên',
        ten_khoa: 'Khoa Nội tổng hợp',
        ngay_ke: `${addDays(today, -1)}T14:35:00+07:00`,
        thoi_gian_xuat: `${addDays(today, -1)}T14:52:00+07:00`,
        loi_dan: 'Duy trì chế độ ăn giảm đường bột, đo đường huyết lúc đói mỗi tuần.',
        trang_thai: 'DA_XUAT',
        tong_tien_thuoc: 69000,
        items: [
          {
            chi_tiet_dt_id: 5003,
            don_thuoc_id: 1002,
            thuoc_id: 7,
            ma_thuoc: 'T007',
            ten_thuoc: 'Metformin 500 mg',
            don_vi_tinh: 'Viên',
            so_luong: 30,
            don_gia: 1300,
            lieu_dung: '1 viên x 2 lần/ngày',
            so_ngay_dung: 15,
            cach_dung: 'Uống ngay trong bữa ăn',
          },
          {
            chi_tiet_dt_id: 5004,
            don_thuoc_id: 1002,
            thuoc_id: 6,
            ma_thuoc: 'T006',
            ten_thuoc: 'Omeprazol 20 mg',
            don_vi_tinh: 'Viên',
            so_luong: 14,
            don_gia: 2200,
            lieu_dung: '1 viên/ngày',
            so_ngay_dung: 14,
            cach_dung: 'Uống trước ăn sáng 30 phút',
          },
        ],
        fefo_allocations: [
          { chi_tiet_dt_id: 5003, lo_thuoc_id: 9, so_lo: 'METF-2602', han_su_dung: addDays(today, 220), so_luong_xuat: 30 },
          { chi_tiet_dt_id: 5004, lo_thuoc_id: 8, so_lo: 'OMEP-2603', han_su_dung: addDays(today, 290), so_luong_xuat: 14 },
        ],
      },
      {
        don_thuoc_id: 1003,
        ma_don_thuoc: 'DT20261219-000002',
        ca_kham_id: 306,
        ma_ca_kham: 'CK20261218-092',
        ma_benh_nhan: 'BN000106',
        ten_benh_nhan: 'Nguyễn Văn Dũng',
        bac_si_id: 4,
        ten_bac_si: 'BS. Phạm Thu Hà',
        duoc_si_xuat_id: null,
        ten_duoc_si: null,
        ten_khoa: 'Khoa Nhi',
        ngay_ke: `${addDays(today, 0)}T09:28:00+07:00`,
        thoi_gian_xuat: null,
        loi_dan: 'Pha 1 gói Oresol đúng 200ml nước đun sôi để nguội, uống từng ngụm nhỏ.',
        trang_thai: 'CHO_XUAT',
        tong_tien_thuoc: 69000,
        items: [
          {
            chi_tiet_dt_id: 5005,
            don_thuoc_id: 1003,
            thuoc_id: 4,
            ma_thuoc: 'T004',
            ten_thuoc: 'Oresol',
            don_vi_tinh: 'Gói',
            so_luong: 6,
            don_gia: 5000,
            lieu_dung: '2 gói/ngày chia nhiều lần',
            so_ngay_dung: 3,
            cach_dung: 'Pha nước uống bù điện giải',
          },
          {
            chi_tiet_dt_id: 5006,
            don_thuoc_id: 1003,
            thuoc_id: 9,
            ma_thuoc: 'T009',
            ten_thuoc: 'Men vi sinh',
            don_vi_tinh: 'Gói',
            so_luong: 6,
            don_gia: 6500,
            lieu_dung: '1 gói x 2 lần/ngày',
            so_ngay_dung: 3,
            cach_dung: 'Uống sau ăn 30 phút',
          },
        ],
        fefo_allocations: [],
      },
    ];

    this.auditLogs = [
      {
        audit_log_id: 9001,
        ten_bang: 'chi_tiet_don_thuoc',
        ban_ghi_id: '5001',
        ma_don_thuoc: 'DT20261219-000001',
        hanh_dong: 'UPDATE',
        nguoi_thuc_hien: 4,
        ten_nguoi_thuc_hien: 'BS. Phạm Thu Hà',
        ten_dang_nhap: 'bacsi.nhi',
        thoi_diem: `${addDays(today, 0)}T09:16:14+07:00`,
        data_changes: {
          old: { chi_tiet_dt_id: 5001, don_thuoc_id: 1001, thuoc_id: 5, ten_thuoc: 'Loratadin 10 mg', so_luong: 7, lieu_dung: '1 viên/ngày', so_ngay_dung: 7 },
          new: { chi_tiet_dt_id: 5001, don_thuoc_id: 1001, thuoc_id: 5, ten_thuoc: 'Loratadin 10 mg', so_luong: 10, lieu_dung: '1 viên/ngày buổi tối', so_ngay_dung: 10 },
          changed: {
            so_luong: { old: 7, new: 10 },
            lieu_dung: { old: '1 viên/ngày', new: '1 viên/ngày buổi tối' },
            so_ngay_dung: { old: 7, new: 10 },
          },
        },
      },
      {
        audit_log_id: 9002,
        ten_bang: 'don_thuoc',
        ban_ghi_id: '1002',
        ma_don_thuoc: 'DT20261218-000088',
        hanh_dong: 'UPDATE',
        nguoi_thuc_hien: 5,
        ten_nguoi_thuc_hien: 'DS. Đỗ Văn Kiên',
        ten_dang_nhap: 'duocsi',
        thoi_diem: `${addDays(today, -1)}T14:52:00+07:00`,
        data_changes: {
          old: { don_thuoc_id: 1002, ma_don_thuoc: 'DT20261218-000088', trang_thai: 'CHO_XUAT', duoc_si_xuat_id: null },
          new: { don_thuoc_id: 1002, ma_don_thuoc: 'DT20261218-000088', trang_thai: 'DA_XUAT', duoc_si_xuat_id: 5 },
          changed: {
            trang_thai: { old: 'CHO_XUAT', new: 'DA_XUAT' },
            duoc_si_xuat_id: { old: null, new: 5 },
          },
        },
      },
      {
        audit_log_id: 9003,
        ten_bang: 'chi_tiet_don_thuoc',
        ban_ghi_id: '5005',
        ma_don_thuoc: 'DT20261219-000002',
        hanh_dong: 'UPDATE',
        nguoi_thuc_hien: 4,
        ten_nguoi_thuc_hien: 'BS. Phạm Thu Hà',
        ten_dang_nhap: 'bacsi.nhi',
        thoi_diem: `${addDays(today, 0)}T09:33:41+07:00`,
        data_changes: {
          old: { chi_tiet_dt_id: 5005, don_thuoc_id: 1003, thuoc_id: 4, ten_thuoc: 'Oresol', so_luong: 4, so_ngay_dung: 2 },
          new: { chi_tiet_dt_id: 5005, don_thuoc_id: 1003, thuoc_id: 4, ten_thuoc: 'Oresol', so_luong: 6, so_ngay_dung: 3 },
          changed: {
            so_luong: { old: 4, new: 6 },
            so_ngay_dung: { old: 2, new: 3 },
          },
        },
      },
    ];
  }

  public getAccounts(): AuthUser[] {
    return ACCOUNTS_SEED.map((a) => ({
      ...a,
      token: `dt01.jwt.${a.ten_dang_nhap}.${a.db_role_name}`,
    }));
  }

  public getAccountById(taiKhoanId: number): AuthUser {
    const found = ACCOUNTS_SEED.find((a) => a.tai_khoan_id === taiKhoanId) ?? ACCOUNTS_SEED[0];
    return {
      ...found,
      token: `dt01.jwt.${found.ten_dang_nhap}.${found.db_role_name}`,
    };
  }

  public login(username: string, password: string): AuthUser {
    const cleanUser = username.trim().toLowerCase();
    const account = ACCOUNTS_SEED.find((a) => a.ten_dang_nhap === cleanUser);
    if (!account || password !== 'BenhVien@123') {
      throw new BusinessRuleError(
        401,
        'AUTH_INVALID',
        'Tên đăng nhập hoặc mật khẩu không chính xác (mật khẩu mẫu DT01: BenhVien@123).',
        'AuthService.login'
      );
    }
    return {
      ...account,
      token: `dt01.jwt.${account.ten_dang_nhap}.${account.db_role_name}`,
    };
  }

  /**
   * Faithful implementation of PostgreSQL fn_ton_kha_dung(p_thuoc_id BIGINT)
   * Valid batches (han_su_dung >= CURRENT_DATE AND so_luong_ton > 0) minus CHO_XUAT reserved quantities.
   */
  public fnTonKhaDung(thuocId: number): number {
    const todayStr = this.getTodayStr();
    const physicalValid = this.batches
      .filter((b) => b.thuoc_id === thuocId && b.han_su_dung >= todayStr && b.so_luong_ton > 0)
      .reduce((sum, b) => sum + b.so_luong_ton, 0);

    const reserved = this.prescriptions
      .filter((p) => p.trang_thai === 'CHO_XUAT')
      .flatMap((p) => p.items)
      .filter((it) => it.thuoc_id === thuocId)
      .reduce((sum, it) => sum + it.so_luong, 0);

    return Math.max(0, physicalValid - reserved);
  }

  public getStockSummaries(): ThuocStockSummary[] {
    const todayStr = this.getTodayStr();
    const soonStr = addDays(this.referenceDate, 30);

    return THUOC_SEED.map((drug) => {
      const drugBatches = this.batches
        .filter((b) => b.thuoc_id === drug.thuoc_id)
        .sort((a, b) => a.han_su_dung.localeCompare(b.han_su_dung));

      const tonVatLyConHan = drugBatches
        .filter((b) => b.han_su_dung >= todayStr && b.so_luong_ton > 0)
        .reduce((sum, b) => sum + b.so_luong_ton, 0);

      const tonHetHan = drugBatches
        .filter((b) => b.han_su_dung < todayStr && b.so_luong_ton > 0)
        .reduce((sum, b) => sum + b.so_luong_ton, 0);

      const dangGiu = this.prescriptions
        .filter((p) => p.trang_thai === 'CHO_XUAT')
        .flatMap((p) => p.items)
        .filter((it) => it.thuoc_id === drug.thuoc_id)
        .reduce((sum, it) => sum + it.so_luong, 0);

      const tonKhaDung = Math.max(0, tonVatLyConHan - dangGiu);
      const sapHetHan = drugBatches.some(
        (b) => b.han_su_dung >= todayStr && b.han_su_dung <= soonStr && b.so_luong_ton > 0
      );

      return {
        ...drug,
        ton_vat_ly_con_han: tonVatLyConHan,
        ton_het_han: tonHetHan,
        dang_giu_cho_xuat: dangGiu,
        ton_kha_dung: tonKhaDung,
        sap_het_han_30_ngay: sapHetHan,
        duoi_nguong_canh_bao: tonKhaDung < drug.nguong_canh_bao,
        batches: drugBatches,
      };
    });
  }

  public getEncounters(): CaKhamItem[] {
    return this.encounters.map((enc) => ({
      ...enc,
      has_active_prescription: this.prescriptions.some(
        (p) => p.ca_kham_id === enc.ca_kham_id && p.trang_thai !== 'DA_HUY'
      ),
    }));
  }

  public getPrescriptions(): DonThuocRecord[] {
    return [...this.prescriptions].sort((a, b) => b.don_thuoc_id - a.don_thuoc_id);
  }

  public getAuditLogs(actor: AuthUser): AuditLogRecord[] {
    if (actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền SELECT trên bảng audit_log. Vui lòng chuyển sang tài khoản Quản trị viên (role_admin).`,
        'R__phan_quyen.sql'
      );
    }
    return [...this.auditLogs].sort((a, b) => b.audit_log_id - a.audit_log_id);
  }

  public getRecentAuditsUnrestricted(limit = 5): AuditLogRecord[] {
    return [...this.auditLogs].sort((a, b) => b.audit_log_id - a.audit_log_id).slice(0, limit);
  }

  /**
   * Faithful implementation of PostgreSQL sp_ke_don + trg_chan_ke_vuot_ton (BR02, BR03, BR12, V2)
   */
  public spKeDon(input: CreatePrescriptionInput, actor: AuthUser): DonThuocRecord {
    if (actor.ma_vai_tro !== 'BAC_SI' && actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền EXECUTE PROCEDURE sp_ke_don (chỉ role_doctor / role_admin).`,
        'sp_ke_don'
      );
    }

    if (!Array.isArray(input.ds_thuoc) || input.ds_thuoc.length === 0) {
      throw new BusinessRuleError(400, 'VALIDATION', 'sp_ke_don: danh sách thuốc không được rỗng', 'sp_ke_don');
    }

    const encounter = this.encounters.find((e) => e.ca_kham_id === input.ca_kham_id);
    if (!encounter) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `sp_ke_don: không tìm thấy ca khám ${input.ca_kham_id}`, 'sp_ke_don');
    }

    // BR02: Only DANG_KHAM encounters can receive prescriptions
    if (encounter.trang_thai !== 'DANG_KHAM') {
      throw new BusinessRuleError(
        409,
        'BR02',
        `BR02: Ca khám ${encounter.ma_ca_kham} đang ở trạng thái ${encounter.trang_thai}, chỉ kê đơn khi ca khám DANG_KHAM`,
        'sp_ke_don'
      );
    }

    const bacSiId = input.bac_si_id ?? (actor.ma_vai_tro === 'BAC_SI' ? actor.nhan_vien_id : encounter.bac_si_id);
    if (actor.ma_vai_tro === 'BAC_SI' && encounter.bac_si_id !== bacSiId) {
      throw new BusinessRuleError(
        409,
        'BR12',
        `BR12: Bác sĩ ${actor.ho_ten} không phụ trách ca khám ${encounter.ma_ca_kham} (phụ trách bởi ${encounter.ten_bac_si})`,
        'sp_ke_don'
      );
    }

    // V2: Unique active prescription per encounter
    const hasActive = this.prescriptions.some(
      (p) => p.ca_kham_id === input.ca_kham_id && p.trang_thai !== 'DA_HUY'
    );
    if (hasActive) {
      throw new BusinessRuleError(
        409,
        'V2_UNIQUE',
        `sp_ke_don: Ca khám ${encounter.ma_ca_kham} đã có đơn thuốc chưa hủy, hãy sửa đơn đó thay vì kê đơn mới`,
        'uq_don_thuoc_ca_kham_hieu_luc'
      );
    }

    // Check duplicate thuoc_id in single prescription
    const uniqueDrugIds = new Set(input.ds_thuoc.map((d) => d.thuoc_id));
    if (uniqueDrugIds.size !== input.ds_thuoc.length) {
      throw new BusinessRuleError(
        400,
        'UNIQUE_DRUG',
        'sp_ke_don: Một thuốc chỉ được xuất hiện một lần trong đơn',
        'sp_ke_don'
      );
    }

    // Atomic validation & BR03 trigger check (ordered by thuoc_id just like V3__ke_don_ton_kho.sql)
    const sortedItems = [...input.ds_thuoc].sort((a, b) => a.thuoc_id - b.thuoc_id);
    const preparedItems: ChiTietDonThuocItem[] = [];
    const newDonId = this.nextPrescriptionId;

    for (const row of sortedItems) {
      if (!row.so_luong || row.so_luong <= 0 || !row.so_ngay_dung || row.so_ngay_dung <= 0 || !row.lieu_dung.trim() || !row.cach_dung.trim()) {
        throw new BusinessRuleError(
          400,
          'BR15',
          'sp_ke_don: Thiếu hoặc sai thông tin dòng thuốc (so_luong > 0, so_ngay_dung > 0, lieu_dung, cach_dung)',
          'sp_ke_don'
        );
      }
      const drug = THUOC_SEED.find((t) => t.thuoc_id === row.thuoc_id);
      if (!drug) {
        throw new BusinessRuleError(404, 'NOT_FOUND', `sp_ke_don: Không tìm thấy thuốc #${row.thuoc_id}`, 'sp_ke_don');
      }
      if (!drug.is_active) {
        throw new BusinessRuleError(409, 'INACTIVE', `sp_ke_don: Thuốc ${drug.ten_thuoc} đã ngừng sử dụng`, 'sp_ke_don');
      }

      // Trigger trg_chan_ke_vuot_ton (BR03)
      const available = this.fnTonKhaDung(drug.thuoc_id);
      if (row.so_luong > available) {
        throw new BusinessRuleError(
          409,
          'BR03',
          `BR03: Thuốc ${drug.ten_thuoc} chỉ còn ${available} đơn vị khả dụng, không đủ kê ${row.so_luong}`,
          'trg_chan_ke_vuot_ton'
        );
      }

      preparedItems.push({
        chi_tiet_dt_id: this.nextDetailId++,
        don_thuoc_id: newDonId,
        thuoc_id: drug.thuoc_id,
        ma_thuoc: drug.ma_thuoc,
        ten_thuoc: drug.ten_thuoc,
        don_vi_tinh: drug.don_vi_tinh,
        so_luong: row.so_luong,
        don_gia: drug.gia_ban,
        lieu_dung: row.lieu_dung.trim(),
        so_ngay_dung: row.so_ngay_dung,
        cach_dung: row.cach_dung.trim(),
      });
    }

    // Commit transaction
    this.nextPrescriptionId++;
    const dateToken = this.getTodayStr().replace(/-/g, '');
    const maDon = `DT${dateToken}-${String(newDonId).padStart(6, '0')}`;
    const total = preparedItems.reduce((sum, i) => sum + i.so_luong * i.don_gia, 0);

    const created: DonThuocRecord = {
      don_thuoc_id: newDonId,
      ma_don_thuoc: maDon,
      ca_kham_id: encounter.ca_kham_id,
      ma_ca_kham: encounter.ma_ca_kham,
      ma_benh_nhan: encounter.ma_benh_nhan,
      ten_benh_nhan: encounter.ten_benh_nhan,
      bac_si_id: encounter.bac_si_id,
      ten_bac_si: encounter.ten_bac_si,
      duoc_si_xuat_id: null,
      ten_duoc_si: null,
      ten_khoa: encounter.ten_khoa,
      ngay_ke: new Date().toISOString(),
      thoi_gian_xuat: null,
      loi_dan: input.loi_dan.trim() || 'Tuân thủ đúng liều dùng bác sĩ đã kê.',
      trang_thai: 'CHO_XUAT',
      tong_tien_thuoc: total,
      items: preparedItems,
      fefo_allocations: [],
    };

    this.prescriptions.push(created);
    return created;
  }

  /**
   * Updates a prescription line item -> enforces BR05 (cannot modify DA_XUAT),
   * BR03 (stock check adding back old quantity), and BR06 (fn_ghi_audit JSONB diff).
   */
  public updatePrescriptionItem(
    donThuocId: number,
    chiTietDtId: number,
    patch: UpdatePrescriptionItemInput,
    actor: AuthUser
  ): { prescription: DonThuocRecord; auditLog: AuditLogRecord | null } {
    if (actor.ma_vai_tro !== 'BAC_SI' && actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền sửa chi tiết đơn thuốc.`,
        'trg_br05_chi_tiet_don_thuoc'
      );
    }

    const prescription = this.prescriptions.find((p) => p.don_thuoc_id === donThuocId);
    if (!prescription) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `Không tìm thấy đơn thuốc #${donThuocId}`, 'updatePrescriptionItem');
    }

    // Trigger BR05: Block edit of DA_XUAT prescriptions
    if (prescription.trang_thai === 'DA_XUAT') {
      throw new BusinessRuleError(
        409,
        'BR05',
        `BR05: Đơn ${prescription.ma_don_thuoc} đã xuất thuốc, không được thêm, sửa hoặc xóa thuốc trong đơn`,
        'trg_br05_chi_tiet_don_thuoc'
      );
    }

    const item = prescription.items.find((i) => i.chi_tiet_dt_id === chiTietDtId);
    if (!item) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `Không tìm thấy dòng thuốc #${chiTietDtId}`, 'updatePrescriptionItem');
    }

    const newQty = patch.so_luong ?? item.so_luong;
    if (newQty <= 0) {
      throw new BusinessRuleError(400, 'BR15', 'BR15: Số lượng thuốc phải lớn hơn 0', 'chi_tiet_don_thuoc_so_luong_check');
    }

    // BR03 on UPDATE: available stock + old reserved quantity
    if (prescription.trang_thai === 'CHO_XUAT' && newQty !== item.so_luong) {
      const availableWithOld = this.fnTonKhaDung(item.thuoc_id) + item.so_luong;
      if (newQty > availableWithOld) {
        throw new BusinessRuleError(
          409,
          'BR03',
          `BR03: Thuốc ${item.ten_thuoc} chỉ còn ${availableWithOld} đơn vị khả dụng, không đủ kê ${newQty}`,
          'trg_chan_ke_vuot_ton'
        );
      }
    }

    const oldSnapshot: Record<string, unknown> = {
      chi_tiet_dt_id: item.chi_tiet_dt_id,
      don_thuoc_id: item.don_thuoc_id,
      thuoc_id: item.thuoc_id,
      ten_thuoc: item.ten_thuoc,
      so_luong: item.so_luong,
      lieu_dung: item.lieu_dung,
      so_ngay_dung: item.so_ngay_dung,
      cach_dung: item.cach_dung,
    };

    const nextLieuDung = patch.lieu_dung !== undefined ? patch.lieu_dung.trim() : item.lieu_dung;
    const nextSoNgay = patch.so_ngay_dung !== undefined ? patch.so_ngay_dung : item.so_ngay_dung;
    const nextCachDung = patch.cach_dung !== undefined ? patch.cach_dung.trim() : item.cach_dung;

    if (!nextLieuDung || !nextCachDung || nextSoNgay <= 0) {
      throw new BusinessRuleError(400, 'BR15', 'BR15: Liều dùng, cách dùng và số ngày dùng phải hợp lệ', 'updatePrescriptionItem');
    }

    item.so_luong = newQty;
    item.lieu_dung = nextLieuDung;
    item.so_ngay_dung = nextSoNgay;
    item.cach_dung = nextCachDung;

    prescription.tong_tien_thuoc = prescription.items.reduce((s, i) => s + i.so_luong * i.don_gia, 0);

    const newSnapshot: Record<string, unknown> = {
      chi_tiet_dt_id: item.chi_tiet_dt_id,
      don_thuoc_id: item.don_thuoc_id,
      thuoc_id: item.thuoc_id,
      ten_thuoc: item.ten_thuoc,
      so_luong: item.so_luong,
      lieu_dung: item.lieu_dung,
      so_ngay_dung: item.so_ngay_dung,
      cach_dung: item.cach_dung,
    };

    const changed: Record<string, AuditFieldDiff> = {};
    for (const key of ['so_luong', 'lieu_dung', 'so_ngay_dung', 'cach_dung']) {
      if (oldSnapshot[key] !== newSnapshot[key]) {
        changed[key] = { old: oldSnapshot[key], new: newSnapshot[key] };
      }
    }

    // Trigger fn_ghi_audit (BR06): skip if nothing changed
    if (Object.keys(changed).length === 0) {
      return { prescription, auditLog: null };
    }

    const auditEntry: AuditLogRecord = {
      audit_log_id: this.nextAuditId++,
      ten_bang: 'chi_tiet_don_thuoc',
      ban_ghi_id: String(item.chi_tiet_dt_id),
      ma_don_thuoc: prescription.ma_don_thuoc,
      hanh_dong: 'UPDATE',
      nguoi_thuc_hien: actor.tai_khoan_id,
      ten_nguoi_thuc_hien: actor.ho_ten,
      ten_dang_nhap: actor.ten_dang_nhap,
      thoi_diem: new Date().toISOString(),
      data_changes: {
        old: oldSnapshot,
        new: newSnapshot,
        changed,
      },
    };
    this.auditLogs.push(auditEntry);

    return { prescription, auditLog: auditEntry };
  }

  /**
   * Faithful implementation of sp_xuat_kho_fefo: deducts earliest-expiry valid batches first,
   * marks prescription DA_XUAT, and writes BR06 audit entry.
   */
  public spXuatKhoFefo(donThuocId: number, actor: AuthUser): DonThuocRecord {
    if (actor.ma_vai_tro !== 'DUOC_SI' && actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền xuất kho FEFO (chỉ role_pharmacist / role_admin).`,
        'sp_xuat_kho_fefo'
      );
    }

    const prescription = this.prescriptions.find((p) => p.don_thuoc_id === donThuocId);
    if (!prescription) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `Không tìm thấy đơn thuốc #${donThuocId}`, 'sp_xuat_kho_fefo');
    }

    if (prescription.trang_thai === 'DA_XUAT') {
      throw new BusinessRuleError(
        409,
        'BR05',
        `BR05: Đơn ${prescription.ma_don_thuoc} đã xuất thuốc trước đó`,
        'sp_xuat_kho_fefo'
      );
    }
    if (prescription.trang_thai === 'DA_HUY') {
      throw new BusinessRuleError(409, 'INVALID_STATE', `Đơn ${prescription.ma_don_thuoc} đã hủy, không thể xuất kho`, 'sp_xuat_kho_fefo');
    }

    const todayStr = this.getTodayStr();
    const plannedDeductions: Array<{ batch: LoThuoc; qty: number; chi_tiet_dt_id: number }> = [];

    for (const item of prescription.items) {
      let remaining = item.so_luong;
      const candidateBatches = this.batches
        .filter((b) => b.thuoc_id === item.thuoc_id && b.han_su_dung >= todayStr && b.so_luong_ton > 0)
        .sort((a, b) => a.han_su_dung.localeCompare(b.han_su_dung) || a.lo_thuoc_id - b.lo_thuoc_id);

      for (const batch of candidateBatches) {
        if (remaining <= 0) break;
        const take = Math.min(batch.so_luong_ton, remaining);
        plannedDeductions.push({ batch, qty: take, chi_tiet_dt_id: item.chi_tiet_dt_id });
        remaining -= take;
      }

      if (remaining > 0) {
        throw new BusinessRuleError(
          409,
          'BR11',
          `BR11: Không đủ tồn vật lý còn hạn để xuất kho FEFO cho thuốc ${item.ten_thuoc} (thiếu ${remaining} ${item.don_vi_tinh})`,
          'sp_xuat_kho_fefo'
        );
      }
    }

    // Apply atomically
    const allocations: XuatLoRecord[] = [];
    for (const d of plannedDeductions) {
      d.batch.so_luong_ton -= d.qty;
      allocations.push({
        chi_tiet_dt_id: d.chi_tiet_dt_id,
        lo_thuoc_id: d.batch.lo_thuoc_id,
        so_lo: d.batch.so_lo,
        han_su_dung: d.batch.han_su_dung,
        so_luong_xuat: d.qty,
      });
    }

    const oldState = {
      don_thuoc_id: prescription.don_thuoc_id,
      ma_don_thuoc: prescription.ma_don_thuoc,
      trang_thai: prescription.trang_thai,
      duoc_si_xuat_id: prescription.duoc_si_xuat_id,
    };

    prescription.trang_thai = 'DA_XUAT';
    prescription.duoc_si_xuat_id = actor.nhan_vien_id;
    prescription.ten_duoc_si = actor.ho_ten;
    prescription.thoi_gian_xuat = new Date().toISOString();
    prescription.fefo_allocations = allocations;

    const newState = {
      don_thuoc_id: prescription.don_thuoc_id,
      ma_don_thuoc: prescription.ma_don_thuoc,
      trang_thai: prescription.trang_thai,
      duoc_si_xuat_id: prescription.duoc_si_xuat_id,
    };

    this.auditLogs.push({
      audit_log_id: this.nextAuditId++,
      ten_bang: 'don_thuoc',
      ban_ghi_id: String(prescription.don_thuoc_id),
      ma_don_thuoc: prescription.ma_don_thuoc,
      hanh_dong: 'UPDATE',
      nguoi_thuc_hien: actor.tai_khoan_id,
      ten_nguoi_thuc_hien: actor.ho_ten,
      ten_dang_nhap: actor.ten_dang_nhap,
      thoi_diem: new Date().toISOString(),
      data_changes: {
        old: oldState,
        new: newState,
        changed: {
          trang_thai: { old: 'CHO_XUAT', new: 'DA_XUAT' },
          duoc_si_xuat_id: { old: null, new: actor.nhan_vien_id },
        },
      },
    });

    return prescription;
  }

  public deletePrescription(donThuocId: number, actor: AuthUser): { deletedId: number; ma_don_thuoc: string } {
    if (actor.ma_vai_tro !== 'BAC_SI' && actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền xóa đơn thuốc.`,
        'trg_br05_don_thuoc'
      );
    }

    const idx = this.prescriptions.findIndex((p) => p.don_thuoc_id === donThuocId);
    if (idx === -1) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `Không tìm thấy đơn thuốc #${donThuocId}`, 'deletePrescription');
    }

    const target = this.prescriptions[idx];
    if (target.trang_thai === 'DA_XUAT') {
      throw new BusinessRuleError(
        409,
        'BR05',
        `BR05: Đơn ${target.ma_don_thuoc} đã xuất thuốc, không được sửa hoặc xóa`,
        'trg_br05_don_thuoc'
      );
    }

    this.prescriptions.splice(idx, 1);

    this.auditLogs.push({
      audit_log_id: this.nextAuditId++,
      ten_bang: 'don_thuoc',
      ban_ghi_id: String(target.don_thuoc_id),
      ma_don_thuoc: target.ma_don_thuoc,
      hanh_dong: 'DELETE',
      nguoi_thuc_hien: actor.tai_khoan_id,
      ten_nguoi_thuc_hien: actor.ho_ten,
      ten_dang_nhap: actor.ten_dang_nhap,
      thoi_diem: new Date().toISOString(),
      data_changes: {
        old: {
          don_thuoc_id: target.don_thuoc_id,
          ma_don_thuoc: target.ma_don_thuoc,
          trang_thai: target.trang_thai,
          so_dong_thuoc: target.items.length,
          tong_tien_thuoc: target.tong_tien_thuoc,
        },
        new: null,
        changed: {},
      },
    });

    return { deletedId: target.don_thuoc_id, ma_don_thuoc: target.ma_don_thuoc };
  }

  public importBatch(input: ImportBatchInput, actor: AuthUser): LoThuoc {
    if (actor.ma_vai_tro !== 'DUOC_SI' && actor.ma_vai_tro !== 'ADMIN') {
      throw new BusinessRuleError(
        403,
        'BR13',
        `BR13: Vai trò ${actor.db_role_name} không có quyền nhập kho thuốc (chỉ role_pharmacist / role_admin).`,
        'phieu_nhap_kho'
      );
    }

    const drug = THUOC_SEED.find((t) => t.thuoc_id === input.thuoc_id);
    if (!drug) {
      throw new BusinessRuleError(404, 'NOT_FOUND', `Không tìm thấy thuốc #${input.thuoc_id}`, 'phieu_nhap_kho');
    }
    if (!input.so_lo.trim() || input.so_luong_nhap <= 0) {
      throw new BusinessRuleError(400, 'BR15', 'BR15: Số lô không được rỗng và số lượng nhập phải > 0', 'lo_thuoc');
    }
    if (input.han_su_dung <= input.ngay_san_xuat) {
      throw new BusinessRuleError(400, 'BR15', 'BR15: Hạn sử dụng phải lớn hơn ngày sản xuất (CHECK han_su_dung > ngay_san_xuat)', 'lo_thuoc');
    }
    const duplicate = this.batches.some((b) => b.thuoc_id === input.thuoc_id && b.so_lo.toLowerCase() === input.so_lo.trim().toLowerCase());
    if (duplicate) {
      throw new BusinessRuleError(409, 'UNIQUE_LOT', `Số lô ${input.so_lo} đã tồn tại cho thuốc ${drug.ten_thuoc}`, 'lo_thuoc');
    }

    const created: LoThuoc = {
      lo_thuoc_id: this.nextBatchId++,
      thuoc_id: input.thuoc_id,
      so_lo: input.so_lo.trim().toUpperCase(),
      ngay_san_xuat: input.ngay_san_xuat,
      han_su_dung: input.han_su_dung,
      so_luong_ton: input.so_luong_nhap,
      nha_cung_cap: input.nha_cung_cap.trim() || 'Công ty Dược Việt An',
      ma_phieu_nhap: `PN2026-${String(this.nextBatchId).padStart(3, '0')}`,
    };
    this.batches.push(created);
    return created;
  }

  public getDashboardOverview(): DashboardOverview {
    const stock = this.getStockSummaries();
    const monthlyRevenue: MonthlyRevenuePoint[] = MONTHLY_BASE_DATA.map((m, idx) => {
      const prev = idx > 0 ? MONTHLY_BASE_DATA[idx - 1].doanh_thu : null;
      const growth = prev ? Number((((m.doanh_thu - prev) / prev) * 100).toFixed(2)) : null;
      return {
        ...m,
        benh_nhan_tra: m.doanh_thu - m.bhyt_chi_tra,
        doanh_thu_thang_truoc: prev,
        ty_le_tang_truong_pct: growth,
      };
    });

    const totalRevenue = monthlyRevenue.reduce((sum, m) => sum + m.doanh_thu, 0);
    const totalBhyt = monthlyRevenue.reduce((sum, m) => sum + m.bhyt_chi_tra, 0);
    const lastGrowth = monthlyRevenue[monthlyRevenue.length - 1].ty_le_tang_truong_pct ?? 0;

    const donChoXuat = this.prescriptions.filter((p) => p.trang_thai === 'CHO_XUAT').length;
    const donDaXuat = this.prescriptions.filter((p) => p.trang_thai === 'DA_XUAT').length;
    const thuocDuoiNguong = stock.filter((s) => s.duoi_nguong_canh_bao).length;
    const loSapHetHan = stock.reduce(
      (count, s) =>
        count +
        s.batches.filter(
          (b) => b.han_su_dung >= this.getTodayStr() && b.han_su_dung <= addDays(this.referenceDate, 30) && b.so_luong_ton > 0
        ).length,
      0
    );

    return {
      kpis: {
        tong_doanh_thu: totalRevenue,
        tang_truong_thang_pct: lastGrowth,
        tong_bhyt_chi_tra: totalBhyt,
        ty_le_bhyt_pct: Number(((totalBhyt / totalRevenue) * 100).toFixed(1)),
        tong_ca_kham: 11240,
        ca_kham_hoan_thanh: 10891,
        don_cho_xuat: donChoXuat,
        don_da_xuat: donDaXuat,
        thuoc_duoi_nguong: thuocDuoiNguong,
        lo_sap_het_han: loSapHetHan,
        so_audit_events: this.auditLogs.length,
      },
      monthly_revenue: monthlyRevenue,
      department_revenue: DEPARTMENT_REVENUE_SEED,
      doctor_cancel_rates: DOCTOR_CANCEL_RATES_SEED,
      stock_alerts: stock,
      recent_audits: this.getRecentAuditsUnrestricted(5),
    };
  }

  public executeBusinessQuery(code: string): SqlQueryExecutionResult {
    const started = performance.now();
    const query = SQL_QUERY_CATALOG.find((q) => q.code === code.toUpperCase());
    if (!query) {
      throw new BusinessRuleError(404, 'QUERY_NOT_FOUND', `Không tìm thấy truy vấn ${code}`, 'queries.sql');
    }

    let rows: Record<string, string | number | boolean | null>[] = [];
    const overview = this.getDashboardOverview();

    switch (query.code) {
      case 'Q18': {
        const deptRows = overview.department_revenue.map((d) => ({
          thang: '2026-12',
          ten_khoa: d.ten_khoa,
          so_hoa_don: Math.round(d.so_hoa_don / 10),
          tong_doanh_thu: Math.round(d.doanh_thu / 9),
        }));
        const sumInvoices = deptRows.reduce((s, r) => s + r.so_hoa_don, 0);
        const sumRev = deptRows.reduce((s, r) => s + r.tong_doanh_thu, 0);
        rows = [
          ...deptRows,
          { thang: '2026-12', ten_khoa: 'Tổng trong tháng', so_hoa_don: sumInvoices, tong_doanh_thu: sumRev },
          { thang: 'TỔNG CỘNG', ten_khoa: 'Tất cả khoa (Cả năm)', so_hoa_don: 10891, tong_doanh_thu: overview.kpis.tong_doanh_thu },
        ];
        break;
      }
      case 'Q19': {
        rows = overview.monthly_revenue.map((m) => ({
          thang: m.thang,
          so_hoa_don: m.so_hoa_don,
          doanh_thu: m.doanh_thu,
          thang_truoc: m.doanh_thu_thang_truoc,
          tang_truong_pct: m.ty_le_tang_truong_pct,
        }));
        break;
      }
      case 'Q13': {
        rows = overview.stock_alerts
          .filter((s) => s.duoi_nguong_canh_bao)
          .map((s) => ({
            ma_thuoc: s.ma_thuoc,
            ten_thuoc: s.ten_thuoc,
            ton_kha_dung: s.ton_kha_dung,
            nguong_canh_bao: s.nguong_canh_bao,
            ton_het_han: s.ton_het_han,
            trang_thai: s.ton_kha_dung === 0 ? 'HẾT KHẢ DỤNG' : 'DƯỚI NGƯỠNG',
          }));
        break;
      }
      case 'Q14': {
        const todayStr = this.getTodayStr();
        const soonStr = addDays(this.referenceDate, 30);
        rows = overview.stock_alerts
          .flatMap((s) =>
            s.batches
              .filter((b) => b.han_su_dung >= todayStr && b.han_su_dung <= soonStr && b.so_luong_ton > 0)
              .map((b) => ({
                so_lo: b.so_lo,
                ma_thuoc: s.ma_thuoc,
                ten_thuoc: s.ten_thuoc,
                han_su_dung: b.han_su_dung,
                so_luong_ton: b.so_luong_ton,
                ten_ncc: b.nha_cung_cap,
              }))
          )
          .sort((a, b) => String(a.han_su_dung).localeCompare(String(b.han_su_dung)));
        break;
      }
      case 'Q12': {
        rows = this.auditLogs
          .filter((a) => a.ten_bang === 'chi_tiet_don_thuoc' && a.hanh_dong === 'UPDATE' && a.data_changes.changed.so_luong)
          .map((a) => ({
            thoi_diem: a.thoi_diem,
            ma_don_thuoc: a.ma_don_thuoc,
            ten_thuoc: String(a.data_changes.old.ten_thuoc ?? ''),
            nguoi_sua: `${a.ten_nguoi_thuc_hien} (${a.ten_dang_nhap})`,
            so_luong_cu: Number(a.data_changes.changed.so_luong.old),
            so_luong_moi: Number(a.data_changes.changed.so_luong.new),
          }));
        break;
      }
      case 'Q06': {
        const getLevel = (id: number, depth = 1): number => {
          const node = KHOA_PHONG_SEED.find((k) => k.khoa_phong_id === id);
          if (!node || node.parent_id === null) return depth;
          return getLevel(node.parent_id, depth + 1);
        };
        rows = KHOA_PHONG_SEED.map((k) => ({
          ma_khoa: k.ma_khoa,
          ten_khoa: k.ten_khoa,
          loai_khoa: k.loai_khoa,
          khoa_cha: KHOA_PHONG_SEED.find((p) => p.khoa_phong_id === k.parent_id)?.ten_khoa ?? 'Cấp gốc',
          cap_do: getLevel(k.khoa_phong_id),
        })).sort((a, b) => Number(a.cap_do) - Number(b.cap_do));
        break;
      }
      case 'Q20': {
        rows = overview.doctor_cancel_rates.map((d) => ({
          ma_nhan_vien: d.ma_nhan_vien,
          ten_bac_si: d.ten_bac_si,
          ten_khoa: d.ten_khoa,
          tong_lich_hen: d.tong_lich_hen,
          so_lich_huy: d.so_lich_huy,
          ty_le_huy_pct: d.ty_le_huy_pct,
        }));
        break;
      }
    }

    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
    const elapsed = Number((performance.now() - started + 1.2).toFixed(2));
    return {
      query,
      execution_ms: elapsed,
      row_count: rows.length,
      columns,
      rows,
    };
  }
}
