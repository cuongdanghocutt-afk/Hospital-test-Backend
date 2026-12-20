import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronRight, Lock, ShieldCheck } from 'lucide-react';
import type { AuditLogRecord, AuthUser } from '../shared/types';
import { formatDateTimeVi } from '../utils/format';

interface AuditLogViewProps {
  currentUser: AuthUser;
  auditLogs: AuditLogRecord[];
  forbiddenMessage: string | null;
  onSwitchToAdmin: () => Promise<void>;
}

export function AuditLogView({
  currentUser,
  auditLogs,
  forbiddenMessage,
  onSwitchToAdmin,
}: AuditLogViewProps) {
  const [tableFilter, setTableFilter] = useState<'ALL' | 'don_thuoc' | 'chi_tiet_don_thuoc'>('ALL');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(auditLogs[0]?.audit_log_id ?? null);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (tableFilter !== 'ALL' && log.ten_bang !== tableFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          log.ma_don_thuoc.toLowerCase().includes(q) ||
          log.ten_nguoi_thuc_hien.toLowerCase().includes(q) ||
          log.ten_dang_nhap.toLowerCase().includes(q) ||
          JSON.stringify(log.data_changes.changed).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, tableFilter, search]);

  if (forbiddenMessage) {
    return (
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 max-w-2xl">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <p className="text-[14px] font-bold text-rose-600 dark:text-rose-400">
              HTTP 403 Forbidden · BR13 RBAC Enforcement
            </p>
            <h2 className="mt-1 text-xl font-display font-bold text-slate-950 dark:text-slate-50">
              Truy cập bảng audit_log bị từ chối đối với {currentUser.db_role_name}
            </h2>
            <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {forbiddenMessage}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-[14px] font-bold text-white transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Chuyển sang Quản trị viên (role_admin)
              </button>
              <span className="text-[13px] text-slate-500 dark:text-slate-400">
                R__phan_quyen.sql: GRANT SELECT ON audit_log TO role_admin
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
        <div>
          <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
            Nhật ký Kiểm toán thay đổi (audit_log · fn_lich_su_don)
          </h2>
          <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
            Mỗi thao tác UPDATE/DELETE ghi nhận đồng thời bản ghi cũ, mới và diff từng trường theo app.current_user_id (BR06)
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
          {(
            [
              ['ALL', 'Tất cả bảng'],
              ['chi_tiet_don_thuoc', 'chi_tiet_don_thuoc'],
              ['don_thuoc', 'don_thuoc'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTableFilter(key)}
              className={`px-3 py-1.5 text-[14px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tableFilter === key
                  ? 'bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'font-normal text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="search-audit" className="sr-only">
          Tìm mã đơn hoặc người thực hiện
        </label>
        <input
          id="search-audit"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo mã đơn thuốc, người sửa, hoặc tên trường (so_luong, lieu_dung)..."
          className="w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        />
      </div>

      <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-[15px] text-slate-500 dark:text-slate-400">
            Không có nhật ký kiểm toán nào khớp tìm kiếm.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isOpen = expandedId === log.audit_log_id;
            const changedEntries = Object.entries(log.data_changes.changed);

            return (
              <div key={log.audit_log_id} className="py-4 first:pt-2 last:pb-0">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : log.audit_log_id)}
                  aria-expanded={isOpen}
                  className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[15px]">
                        <span className="text-slate-500 tabular-nums">#{log.audit_log_id}</span>
                        <span
                          className={`font-bold ${
                            log.hanh_dong === 'DELETE'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {log.hanh_dong}
                        </span>
                        <span className="text-slate-400">trên bảng</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {log.ten_bang}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-bold text-slate-950 dark:text-slate-50">
                          {log.ma_don_thuoc}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                        Thực hiện bởi{' '}
                        <strong className="font-bold text-slate-900 dark:text-slate-100">
                          {log.ten_nguoi_thuc_hien}
                        </strong>{' '}
                        ({log.ten_dang_nhap})
                      </p>
                    </div>
                  </div>

                  <span className="text-[14px] tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                    {formatDateTimeVi(log.thoi_diem)}
                  </span>
                </button>

                {/* Inline Field-Level Diff Summary */}
                {changedEntries.length > 0 && (
                  <div className="mt-3 ml-6.5 overflow-x-auto">
                    <table className="w-full max-w-2xl text-left text-[14px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                          <th className="py-1.5 pr-4 font-bold">Trường thay đổi</th>
                          <th className="py-1.5 px-3 font-bold">Giá trị cũ (old)</th>
                          <th className="py-1.5 pl-3 font-bold">Giá trị mới (new)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100/70 dark:divide-slate-800/60">
                        {changedEntries.map(([field, diff]) => (
                          <tr key={field}>
                            <td className="py-2 pr-4 font-bold text-slate-800 dark:text-slate-200">
                              {field}
                            </td>
                            <td className="py-2 px-3 text-rose-600 dark:text-rose-400 line-through decoration-rose-400/70">
                              {diff.old === null ? 'NULL' : String(diff.old)}
                            </td>
                            <td className="py-2 pl-3 font-bold text-blue-600 dark:text-blue-400">
                              {diff.new === null ? 'NULL' : String(diff.new)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="mt-3 ml-6.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-4 overflow-x-auto"
                    >
                      <p className="text-[14px] font-bold text-slate-700 dark:text-slate-300 mb-2">
                        Chi tiết data_changes (PostgreSQL JSONB)
                      </p>
                      <pre className="text-[13px] font-mono text-slate-800 dark:text-slate-200 leading-relaxed">
                        {JSON.stringify(log.data_changes, null, 2)}
                      </pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
