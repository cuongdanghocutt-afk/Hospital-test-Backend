import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ClipboardList,
  Database,
  FileClock,
  Menu,
  Moon,
  Package,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import type {
  ApiTraceLog,
  AuditLogRecord,
  AuthUser,
  CaKhamItem,
  DashboardOverview,
  DonThuocRecord,
  SqlQueryCatalogItem,
  SqlQueryExecutionResult,
  ThuocStockSummary,
} from './shared/types';
import { apiRequest } from './utils/format';
import { OverviewChartsView } from './components/OverviewChartsView';
import { PrescriptionsDemoView } from './components/PrescriptionsDemoView';
import { InventoryView } from './components/InventoryView';
import { AuditLogView } from './components/AuditLogView';
import { BackendSqlView } from './components/BackendSqlView';

type NavTab = 'overview' | 'prescriptions' | 'inventory' | 'audit' | 'backend';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Tổng quan & Biểu đồ', icon: BarChart3 },
  { id: 'prescriptions', label: 'Quản lý đơn thuốc', icon: ClipboardList },
  { id: 'inventory', label: 'Kho thuốc', icon: Package },
  { id: 'audit', label: 'Nhật ký thay đổi', icon: FileClock },
  { id: 'backend', label: 'Truy vấn & Phân quyền', icon: Database },
];

const FALLBACK_ADMIN: AuthUser = {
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
  token: 'dt01.jwt.admin.role_admin',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [accounts, setAccounts] = useState<AuthUser[]>([FALLBACK_ADMIN]);
  const [currentUser, setCurrentUser] = useState<AuthUser>(FALLBACK_ADMIN);

  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [encounters, setEncounters] = useState<CaKhamItem[]>([]);
  const [stock, setStock] = useState<ThuocStockSummary[]>([]);
  const [prescriptions, setPrescriptions] = useState<DonThuocRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [auditForbiddenMsg, setAuditForbiddenMsg] = useState<string | null>(null);
  const [queries, setQueries] = useState<SqlQueryCatalogItem[]>([]);
  const [traces, setTraces] = useState<ApiTraceLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [resetting, setResetting] = useState<boolean>(false);

  const pushTrace = useCallback((trace: ApiTraceLog) => {
    setTraces((prev) => [trace, ...prev].slice(0, 35));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const loadAuditLogs = useCallback(
    async (userId: number, recordTrace = false) => {
      const res = await apiRequest<AuditLogRecord[] | null>('GET', '/api/audit-logs', { userId });
      if (recordTrace) pushTrace(res.trace);
      if (res.status === 200 && res.body.data) {
        setAuditLogs(res.body.data);
        setAuditForbiddenMsg(null);
      } else {
        setAuditLogs([]);
        setAuditForbiddenMsg(res.body.message);
      }
    },
    [pushTrace]
  );

  const refreshCoreData = useCallback(
    async (userId: number) => {
      const [ovRes, encRes, stockRes, presRes] = await Promise.all([
        apiRequest<DashboardOverview>('GET', '/api/dashboard/overview', { userId }),
        apiRequest<CaKhamItem[]>('GET', '/api/encounters', { userId }),
        apiRequest<ThuocStockSummary[]>('GET', '/api/inventory/stock', { userId }),
        apiRequest<DonThuocRecord[]>('GET', '/api/prescriptions', { userId }),
      ]);

      if (ovRes.body.data) setOverview(ovRes.body.data);
      if (encRes.body.data) setEncounters(encRes.body.data);
      if (stockRes.body.data) setStock(stockRes.body.data);
      if (presRes.body.data) setPrescriptions(presRes.body.data);

      await loadAuditLogs(userId, false);
    },
    [loadAuditLogs]
  );

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      setLoading(true);
      try {
        const [accRes, qRes, healthRes] = await Promise.all([
          apiRequest<AuthUser[]>('GET', '/api/auth/accounts'),
          apiRequest<SqlQueryCatalogItem[]>('GET', '/api/queries'),
          apiRequest<Record<string, string>>('GET', '/api/health'),
        ]);
        if (!active) return;
        pushTrace(healthRes.trace);
        if (accRes.body.data && accRes.body.data.length > 0) {
          setAccounts(accRes.body.data);
        }
        if (qRes.body.data) {
          setQueries(qRes.body.data);
        }
        await refreshCoreData(FALLBACK_ADMIN.tai_khoan_id);
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [pushTrace, refreshCoreData]);

  const handleSwitchRole = useCallback(
    async (username: string) => {
      const res = await apiRequest<AuthUser | null>('POST', '/api/auth/login', {
        body: { username, password: 'BenhVien@123' },
      });
      pushTrace(res.trace);
      if (res.status === 200 && res.body.data) {
        setCurrentUser(res.body.data);
        await loadAuditLogs(res.body.data.tai_khoan_id, true);
      }
    },
    [loadAuditLogs, pushTrace]
  );

  const handleCreatePrescription = useCallback(
    async (payload: {
      ca_kham_id: number;
      loi_dan: string;
      ds_thuoc: Array<{
        thuoc_id: number;
        so_luong: number;
        lieu_dung: string;
        so_ngay_dung: number;
        cach_dung: string;
      }>;
    }) => {
      const res = await apiRequest<DonThuocRecord | null>('POST', '/api/prescriptions', {
        userId: currentUser.tai_khoan_id,
        body: payload,
      });
      pushTrace(res.trace);
      if (res.status === 201) {
        await refreshCoreData(currentUser.tai_khoan_id);
      }
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        message: res.body.message,
        ruleCode: res.body.ruleCode,
        procedure: res.body.procedure,
      };
    },
    [currentUser.tai_khoan_id, pushTrace, refreshCoreData]
  );

  const handleUpdatePrescriptionItem = useCallback(
    async (
      donThuocId: number,
      itemId: number,
      patch: { so_luong: number; lieu_dung: string; so_ngay_dung: number; cach_dung: string }
    ) => {
      const res = await apiRequest<unknown>(
        'PATCH',
        `/api/prescriptions/${donThuocId}/items/${itemId}`,
        {
          userId: currentUser.tai_khoan_id,
          body: patch,
        }
      );
      pushTrace(res.trace);
      if (res.status === 200) {
        await refreshCoreData(currentUser.tai_khoan_id);
      }
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        message: res.body.message,
        ruleCode: res.body.ruleCode,
        procedure: res.body.procedure,
      };
    },
    [currentUser.tai_khoan_id, pushTrace, refreshCoreData]
  );

  const handleDispense = useCallback(
    async (donThuocId: number) => {
      const res = await apiRequest<DonThuocRecord | null>(
        'POST',
        `/api/prescriptions/${donThuocId}/dispense`,
        { userId: currentUser.tai_khoan_id }
      );
      pushTrace(res.trace);
      if (res.status === 200) {
        await refreshCoreData(currentUser.tai_khoan_id);
      }
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        message: res.body.message,
        ruleCode: res.body.ruleCode,
        procedure: res.body.procedure,
      };
    },
    [currentUser.tai_khoan_id, pushTrace, refreshCoreData]
  );

  const handleDeletePrescription = useCallback(
    async (donThuocId: number) => {
      const res = await apiRequest<unknown>('DELETE', `/api/prescriptions/${donThuocId}`, {
        userId: currentUser.tai_khoan_id,
      });
      pushTrace(res.trace);
      if (res.status === 200) {
        await refreshCoreData(currentUser.tai_khoan_id);
      }
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        message: res.body.message,
        ruleCode: res.body.ruleCode,
        procedure: res.body.procedure,
      };
    },
    [currentUser.tai_khoan_id, pushTrace, refreshCoreData]
  );

  const handleImportBatch = useCallback(
    async (payload: {
      thuoc_id: number;
      so_lo: string;
      ngay_san_xuat: string;
      han_su_dung: string;
      so_luong_nhap: number;
      nha_cung_cap: string;
    }) => {
      const res = await apiRequest<unknown>('POST', '/api/inventory/import', {
        userId: currentUser.tai_khoan_id,
        body: payload,
      });
      pushTrace(res.trace);
      if (res.status === 201) {
        await refreshCoreData(currentUser.tai_khoan_id);
      }
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        message: res.body.message,
        ruleCode: res.body.ruleCode,
      };
    },
    [currentUser.tai_khoan_id, pushTrace, refreshCoreData]
  );

  const handleRunQuery = useCallback(
    async (code: string): Promise<SqlQueryExecutionResult | null> => {
      const res = await apiRequest<SqlQueryExecutionResult | null>('GET', `/api/queries/${code}`, {
        userId: currentUser.tai_khoan_id,
      });
      pushTrace(res.trace);
      return res.body.data ?? null;
    },
    [currentUser.tai_khoan_id, pushTrace]
  );

  const handleResetDemo = useCallback(async () => {
    setResetting(true);
    try {
      const res = await apiRequest<unknown>('POST', '/api/demo/reset', {
        userId: currentUser.tai_khoan_id,
      });
      pushTrace(res.trace);
      await refreshCoreData(currentUser.tai_khoan_id);
    } finally {
      setResetting(false);
    }
  }, [currentUser.tai_khoan_id, pushTrace, refreshCoreData]);

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-4.5 h-4.5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
            Bệnh viện DT01
          </span>
        </div>
        <button
          type="button"
          aria-label="Đóng thanh điều hướng"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Điều hướng chính" className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[16px] transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'font-bold text-blue-700 dark:text-blue-400'
                  : 'font-normal text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-slate-50 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-900/70"
                />
              )}
              <Icon className="w-4.5 h-4.5 relative z-10 shrink-0" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Role Context & Utility Footer */}
      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
        <div>
          <label
            htmlFor="sidebar-role-select"
            className="block text-[13px] font-bold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Vai trò phiên PostgreSQL
          </label>
          <select
            id="sidebar-role-select"
            value={currentUser.ten_dang_nhap}
            onChange={(e) => handleSwitchRole(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-[14px] font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
          >
            {accounts.map((acc) => (
              <option key={acc.tai_khoan_id} value={acc.ten_dang_nhap}>
                {acc.ho_ten} · {acc.db_role_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-[14px] font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
            {isDark ? 'Nền sáng' : 'Nền tối'}
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            aria-label="Khôi phục dữ liệu mẫu"
            title="Khôi phục dữ liệu mẫu DT01"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-[14px] font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className={`w-4 h-4 ${resetting ? 'animate-spin' : ''}`} />
            Reset
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] dark:bg-[#090E1A] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 border-r border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[272px] max-w-[85vw] bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 h-full"
            >
              {renderSidebarContent()}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean SaaS Top Bar */}
        <header className="h-16 sticky top-0 z-30 border-b border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở thanh điều hướng"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[16px] min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                Hệ thống Bệnh viện DT01
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-lg text-slate-950 dark:text-slate-50 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-[14px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
              <strong className="font-bold text-slate-900 dark:text-slate-100">{currentUser.ho_ten}</strong> · {currentUser.db_role_name}
            </span>
            {activeTab !== 'prescriptions' ? (
              <button
                type="button"
                onClick={() => setActiveTab('prescriptions')}
                className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-[14px] font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kê đơn thuốc
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-[14px] font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Xem nhật ký
              </button>
            )}
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewChartsView
                  overview={overview}
                  loading={loading}
                  isDark={isDark}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'prescriptions' && (
                <PrescriptionsDemoView
                  currentUser={currentUser}
                  encounters={encounters}
                  stock={stock}
                  prescriptions={prescriptions}
                  onCreatePrescription={handleCreatePrescription}
                  onUpdateItem={handleUpdatePrescriptionItem}
                  onDispense={handleDispense}
                  onDelete={handleDeletePrescription}
                  onSwitchRole={handleSwitchRole}
                />
              )}

              {activeTab === 'inventory' && (
                <InventoryView
                  currentUser={currentUser}
                  stock={stock}
                  onImportBatch={handleImportBatch}
                  onSwitchRole={handleSwitchRole}
                />
              )}

              {activeTab === 'audit' && (
                <AuditLogView
                  currentUser={currentUser}
                  auditLogs={auditLogs}
                  forbiddenMessage={auditForbiddenMsg}
                  onSwitchToAdmin={() => handleSwitchRole('admin')}
                />
              )}

              {activeTab === 'backend' && (
                <BackendSqlView
                  accounts={accounts}
                  currentUser={currentUser}
                  queries={queries}
                  traces={traces}
                  onSwitchRole={handleSwitchRole}
                  onRunQuery={handleRunQuery}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
