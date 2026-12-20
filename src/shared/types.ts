export type RoleCode = 'ADMIN' | 'HANH_CHINH' | 'BAC_SI' | 'DUOC_SI' | 'KTV';

export type DbRoleName =
  | 'role_admin'
  | 'role_receptionist'
  | 'role_doctor'
  | 'role_pharmacist'
  | 'role_technician';

export type PrescriptionStatus = 'CHO_XUAT' | 'DA_XUAT' | 'DA_HUY';
export type EncounterStatus = 'CHO_KHAM' | 'DANG_KHAM' | 'HOAN_THANH' | 'DA_HUY';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  ruleCode?: string;
  procedure?: string;
  timestamp: string;
}

export interface KhoaPhong {
  khoa_phong_id: number;
  ma_khoa: string;
  ten_khoa: string;
  loai_khoa: 'QUAN_TRI' | 'KHOA_LAM_SANG' | 'CAN_LAM_SANG' | 'DUOC' | 'HANH_CHINH';
  parent_id: number | null;
  is_active: boolean;
}

export interface AuthUser {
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
  token: string;
}

export interface LoThuoc {
  lo_thuoc_id: number;
  thuoc_id: number;
  so_lo: string;
  ngay_san_xuat: string;
  han_su_dung: string;
  so_luong_ton: number;
  nha_cung_cap: string;
  ma_phieu_nhap: string;
}

export interface ThuocStockSummary {
  thuoc_id: number;
  ma_thuoc: string;
  ten_thuoc: string;
  hoat_chat: string;
  don_vi_tinh: string;
  gia_ban: number;
  nguong_canh_bao: number;
  thuoc_bhyt: boolean;
  is_active: boolean;
  ton_vat_ly_con_han: number;
  ton_het_han: number;
  dang_giu_cho_xuat: number;
  ton_kha_dung: number;
  sap_het_han_30_ngay: boolean;
  duoi_nguong_canh_bao: boolean;
  batches: LoThuoc[];
}

export interface CaKhamItem {
  ca_kham_id: number;
  ma_ca_kham: string;
  benh_nhan_id: number;
  ma_benh_nhan: string;
  ten_benh_nhan: string;
  bac_si_id: number;
  ten_bac_si: string;
  khoa_phong_id: number;
  ten_khoa: string;
  chan_doan: string;
  trang_thai: EncounterStatus;
  thoi_gian_kham: string;
  has_active_prescription: boolean;
}

export interface ChiTietDonThuocItem {
  chi_tiet_dt_id: number;
  don_thuoc_id: number;
  thuoc_id: number;
  ma_thuoc: string;
  ten_thuoc: string;
  don_vi_tinh: string;
  so_luong: number;
  don_gia: number;
  lieu_dung: string;
  so_ngay_dung: number;
  cach_dung: string;
}

export interface XuatLoRecord {
  chi_tiet_dt_id: number;
  lo_thuoc_id: number;
  so_lo: string;
  han_su_dung: string;
  so_luong_xuat: number;
}

export interface DonThuocRecord {
  don_thuoc_id: number;
  ma_don_thuoc: string;
  ca_kham_id: number;
  ma_ca_kham: string;
  ma_benh_nhan: string;
  ten_benh_nhan: string;
  bac_si_id: number;
  ten_bac_si: string;
  duoc_si_xuat_id: number | null;
  ten_duoc_si: string | null;
  ten_khoa: string;
  ngay_ke: string;
  thoi_gian_xuat: string | null;
  loi_dan: string;
  trang_thai: PrescriptionStatus;
  tong_tien_thuoc: number;
  items: ChiTietDonThuocItem[];
  fefo_allocations: XuatLoRecord[];
}

export interface AuditFieldDiff {
  old: unknown;
  new: unknown;
}

export interface AuditLogRecord {
  audit_log_id: number;
  ten_bang: 'don_thuoc' | 'chi_tiet_don_thuoc' | 'chi_tiet_chi_dinh';
  ban_ghi_id: string;
  ma_don_thuoc: string;
  hanh_dong: 'UPDATE' | 'DELETE';
  nguoi_thuc_hien: number;
  ten_nguoi_thuc_hien: string;
  ten_dang_nhap: string;
  thoi_diem: string;
  data_changes: {
    old: Record<string, unknown>;
    new: Record<string, unknown> | null;
    changed: Record<string, AuditFieldDiff>;
  };
}

export interface MonthlyRevenuePoint {
  thang: string;
  label: string;
  so_hoa_don: number;
  doanh_thu: number;
  bhyt_chi_tra: number;
  benh_nhan_tra: number;
  doanh_thu_thang_truoc: number | null;
  ty_le_tang_truong_pct: number | null;
}

export interface DepartmentRevenuePoint {
  ma_khoa: string;
  ten_khoa: string;
  so_ca_kham: number;
  so_hoa_don: number;
  doanh_thu: number;
  bhyt_chi_tra: number;
}

export interface DoctorCancelRatePoint {
  ma_nhan_vien: string;
  ten_bac_si: string;
  ten_khoa: string;
  tong_lich_hen: number;
  so_lich_huy: number;
  ty_le_huy_pct: number;
}

export interface DashboardOverview {
  kpis: {
    tong_doanh_thu: number;
    tang_truong_thang_pct: number;
    tong_bhyt_chi_tra: number;
    ty_le_bhyt_pct: number;
    tong_ca_kham: number;
    ca_kham_hoan_thanh: number;
    don_cho_xuat: number;
    don_da_xuat: number;
    thuoc_duoi_nguong: number;
    lo_sap_het_han: number;
    so_audit_events: number;
  };
  monthly_revenue: MonthlyRevenuePoint[];
  department_revenue: DepartmentRevenuePoint[];
  doctor_cancel_rates: DoctorCancelRatePoint[];
  stock_alerts: ThuocStockSummary[];
  recent_audits: AuditLogRecord[];
}

export interface SqlQueryCatalogItem {
  code: string;
  title: string;
  author: string;
  technique: string;
  tables: string[];
  sql: string;
}

export interface SqlQueryExecutionResult {
  query: SqlQueryCatalogItem;
  execution_ms: number;
  row_count: number;
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
}

export interface ApiTraceLog {
  id: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  endpoint: string;
  status: number;
  ruleCode?: string;
  procedure?: string;
  durationMs: number;
  timestamp: string;
  requestBody?: unknown;
  responseBody: unknown;
}
