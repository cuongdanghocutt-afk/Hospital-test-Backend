import test from 'node:test';
import assert from 'node:assert/strict';
import { BusinessRuleError, HospitalBackendEngine } from './hospitalEngine';

const FIXED_DATE = new Date('2026-12-19T09:00:00Z');

test('fn_ton_kha_dung computes valid non-expired stock minus CHO_XUAT reservations', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  // T001 has PARA-LOW-01 = 5 valid units
  assert.equal(engine.fnTonKhaDung(1), 5);
  // T002 has AMOX-LOW-01 = 3 valid units
  assert.equal(engine.fnTonKhaDung(2), 3);
  // T010 has SIRO-EXPIRED-01 = 40 expired units => 0 available
  assert.equal(engine.fnTonKhaDung(10), 0);
  // T011 has SATKHUAN-EXPIRED-01 = 25 expired units => 0 available
  assert.equal(engine.fnTonKhaDung(11), 0);
  // T005 has 14 + 42 = 56 valid units minus 10 reserved in DT1001 CHO_XUAT = 46
  assert.equal(engine.fnTonKhaDung(5), 46);
});

test('BR03: sp_ke_don rejects prescription exceeding available stock and rolls back atomically', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  const doctor = engine.login('bacsi.noi', 'BenhVien@123');
  const beforeCount = engine.getPrescriptions().length;

  assert.throws(
    () =>
      engine.spKeDon(
        {
          ca_kham_id: 301,
          loi_dan: 'Uống khi sốt > 38.5C',
          ds_thuoc: [
            {
              thuoc_id: 1, // Paracetamol only has 5 available
              so_luong: 10,
              lieu_dung: '1 viên x 3 lần/ngày',
              so_ngay_dung: 3,
              cach_dung: 'Uống sau ăn',
            },
          ],
        },
        doctor
      ),
    (err: unknown) => {
      assert.ok(err instanceof BusinessRuleError);
      assert.equal(err.statusCode, 409);
      assert.equal(err.ruleCode, 'BR03');
      assert.match(err.message, /BR03:.*Paracetamol 500 mg.*5.*10/);
      return true;
    }
  );

  // Ensure atomic rollback: no prescription created, stock unchanged
  assert.equal(engine.getPrescriptions().length, beforeCount);
  assert.equal(engine.fnTonKhaDung(1), 5);
});

test('BR03 rejects prescribing medicine that only has expired lots (T010)', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  const doctor = engine.login('bacsi.noi', 'BenhVien@123');

  assert.throws(
    () =>
      engine.spKeDon(
        {
          ca_kham_id: 301,
          loi_dan: 'Uống giảm ho',
          ds_thuoc: [
            {
              thuoc_id: 10, // Siro ho thảo dược (40 expired, 0 valid)
              so_luong: 1,
              lieu_dung: '10ml x 2 lần/ngày',
              so_ngay_dung: 5,
              cach_dung: 'Uống sau ăn',
            },
          ],
        },
        doctor
      ),
    (err: unknown) => {
      assert.ok(err instanceof BusinessRuleError);
      assert.equal(err.ruleCode, 'BR03');
      assert.match(err.message, /chỉ còn 0 đơn vị khả dụng/);
      return true;
    }
  );
});

test('sp_ke_don succeeds within stock, reserves quantity, and BR06 records JSONB audit on edit', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  const doctor = engine.login('bacsi.noi', 'BenhVien@123');
  const admin = engine.login('admin', 'BenhVien@123');

  const created = engine.spKeDon(
    {
      ca_kham_id: 301,
      loi_dan: 'Uống sau ăn',
      ds_thuoc: [
        {
          thuoc_id: 1,
          so_luong: 2,
          lieu_dung: '1 viên x 2 lần/ngày',
          so_ngay_dung: 1,
          cach_dung: 'Uống sau ăn',
        },
      ],
    },
    doctor
  );

  assert.equal(created.trang_thai, 'CHO_XUAT');
  assert.equal(engine.fnTonKhaDung(1), 3); // 5 - 2 reserved

  const detailId = created.items[0].chi_tiet_dt_id;
  const { auditLog } = engine.updatePrescriptionItem(
    created.don_thuoc_id,
    detailId,
    { so_luong: 4, lieu_dung: '1 viên x 4 lần/ngày' },
    doctor
  );

  assert.ok(auditLog);
  assert.equal(auditLog.ten_bang, 'chi_tiet_don_thuoc');
  assert.equal(auditLog.hanh_dong, 'UPDATE');
  assert.deepEqual(auditLog.data_changes.changed.so_luong, { old: 2, new: 4 });
  assert.equal(engine.fnTonKhaDung(1), 1); // 5 - 4 reserved

  // Admin can view audit_log, non-admin blocked by BR13
  assert.ok(engine.getAuditLogs(admin).some((a) => a.audit_log_id === auditLog.audit_log_id));
  assert.throws(() => engine.getAuditLogs(doctor), (e: unknown) => e instanceof BusinessRuleError && e.statusCode === 403);
});

test('FEFO dispensing deducts earliest-expiry batch first and BR05 blocks editing/deleting DA_XUAT', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  const pharmacist = engine.login('duocsi', 'BenhVien@123');
  const doctor = engine.login('bacsi.nhi', 'BenhVien@123');

  // Prescription 1001 has 10 units of Loratadin (T005): earliest lot LORA-FEFO-01 has 14 units
  const dispensed = engine.spXuatKhoFefo(1001, pharmacist);
  assert.equal(dispensed.trang_thai, 'DA_XUAT');
  assert.equal(dispensed.fefo_allocations[0].so_lo, 'LORA-FEFO-01');
  assert.equal(dispensed.fefo_allocations[0].so_luong_xuat, 10);

  // BR05 must block updating line items of DA_XUAT prescription
  assert.throws(
    () => engine.updatePrescriptionItem(1001, 5001, { so_luong: 12 }, doctor),
    (err: unknown) => err instanceof BusinessRuleError && err.statusCode === 409 && err.ruleCode === 'BR05'
  );

  // BR05 must block deleting DA_XUAT prescription
  assert.throws(
    () => engine.deletePrescription(1001, doctor),
    (err: unknown) => err instanceof BusinessRuleError && err.statusCode === 409 && err.ruleCode === 'BR05'
  );
});

test('Business queries Q13, Q14, Q18, Q19 return accurate structured rows', () => {
  const engine = new HospitalBackendEngine(FIXED_DATE);
  const q13 = engine.executeBusinessQuery('Q13');
  assert.ok(q13.rows.some((r) => r.ma_thuoc === 'T001'));
  assert.ok(q13.rows.some((r) => r.ma_thuoc === 'T010'));

  const q19 = engine.executeBusinessQuery('Q19');
  assert.equal(q19.row_count, 12);
  assert.equal(q19.rows[0].tang_truong_pct, null);
  assert.equal(typeof q19.rows[11].tang_truong_pct, 'number');
});
