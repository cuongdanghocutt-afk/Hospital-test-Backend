import { useEffect, useState } from 'react';
import { Play, Shield, Terminal, UserCheck } from 'lucide-react';
import type {
  ApiTraceLog,
  AuthUser,
  SqlQueryCatalogItem,
  SqlQueryExecutionResult,
} from '../shared/types';
import { formatDateTimeVi, formatNumber } from '../utils/format';

interface BackendSqlViewProps {
  accounts: AuthUser[];
  currentUser: AuthUser;
  queries: SqlQueryCatalogItem[];
  traces: ApiTraceLog[];
  onSwitchRole: (username: string) => Promise<void>;
  onRunQuery: (code: string) => Promise<SqlQueryExecutionResult | null>;
}

export function BackendSqlView({
  accounts,
  currentUser,
  queries,
  traces,
  onSwitchRole,
  onRunQuery,
}: BackendSqlViewProps) {
  const [selectedCode, setSelectedCode] = useState<string>(queries[0]?.code ?? 'Q18');
  const [result, setResult] = useState<SqlQueryExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

  const selectedQuery = queries.find((q) => q.code === selectedCode) ?? queries[0];

  useEffect(() => {
    if (selectedCode) {
      handleExecute(selectedCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleExecute(code: string) {
    setSelectedCode(code);
    setRunning(true);
    try {
      const res = await onRunQuery(code);
      setResult(res);
    } finally {
      setRunning(false);
    }
  }

  const activeTrace = traces.find((t) => t.id === selectedTraceId) ?? traces[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Section 1: RBAC 5-Role Switcher (POST /api/auth/login) */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
              Mô phỏng Đăng nhập & Phân quyền 5 Vai trò (POST /api/auth/login)
            </h2>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
              Mật khẩu mẫu từ 01_danh_muc.sql: <code className="font-mono text-[13px] font-bold text-slate-800 dark:text-slate-200">BenhVien@123</code> · Đổi vai trò để kiểm thử BR13 & app.current_user_id
            </p>
          </div>
          <div className="text-[14px] font-bold text-blue-700 dark:text-blue-400 shrink-0">
            Phiên hiện tại: {currentUser.db_role_name} (ID {currentUser.tai_khoan_id})
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {accounts.map((acc) => {
            const isActive = acc.tai_khoan_id === currentUser.tai_khoan_id;
            return (
              <button
                key={acc.tai_khoan_id}
                type="button"
                onClick={() => onSwitchRole(acc.ten_dang_nhap)}
                className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[15px] font-bold text-slate-950 dark:text-slate-50 truncate">
                    {acc.ten_dang_nhap}
                  </span>
                  {isActive && <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
                </div>
                <p className="mt-1 text-[14px] font-bold text-slate-700 dark:text-slate-300 truncate">
                  {acc.ho_ten}
                </p>
                <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400 truncate">
                  {acc.db_role_name}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: 20 Business SQL Queries Live Runner */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
              Trình chạy Truy vấn Nghiệp vụ PostgreSQL (database/queries.sql)
            </h2>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
              Chọn câu truy vấn tiêu biểu để xem mã SQL và chạy trực tiếp trên dữ liệu hiện tại của Backend
            </p>
          </div>
          {selectedQuery && (
            <button
              type="button"
              onClick={() => handleExecute(selectedQuery.code)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-[14px] font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Đang thực thi...' : `Chạy ${selectedQuery.code}`}
            </button>
          )}
        </div>

        {/* Query selector strip */}
        <div className="mt-4 flex flex-wrap gap-2">
          {queries.map((q) => {
            const active = q.code === selectedCode;
            return (
              <button
                key={q.code}
                type="button"
                onClick={() => handleExecute(q.code)}
                className={`px-3.5 py-1.5 rounded-lg text-[14px] border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-600 font-bold text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-normal text-slate-700 dark:text-slate-300 hover:border-blue-400'
                }`}
              >
                <span className="font-bold mr-1.5">{q.code}</span>
                {q.technique}
              </button>
            );
          })}
        </div>

        {selectedQuery && (
          <div className="mt-5 grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* SQL Preview */}
            <div className="xl:col-span-6 space-y-3">
              <div>
                <h3 className="text-[16px] font-bold text-slate-950 dark:text-slate-50">
                  {selectedQuery.code}. {selectedQuery.title}
                </h3>
                <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                  <strong className="font-bold text-slate-800 dark:text-slate-200">{selectedQuery.author}</strong> · Bảng: {selectedQuery.tables.join(', ')}
                </p>
              </div>
              <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-sky-100 p-4 text-[13px] font-mono overflow-x-auto leading-relaxed">
                {selectedQuery.sql}
              </pre>
            </div>

            {/* Result Table */}
            <div className="xl:col-span-6 flex flex-col">
              <div className="flex items-center justify-between text-[14px] text-slate-600 dark:text-slate-400 mb-2">
                <span>
                  Kết quả thực thi:{' '}
                  <strong className="font-bold text-slate-950 dark:text-slate-50 tabular-nums">
                    {result?.row_count ?? 0} dòng
                  </strong>
                </span>
                {result && <span className="tabular-nums font-bold text-slate-700 dark:text-slate-300">{result.execution_ms} ms</span>}
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto flex-1">
                {!result || result.rows.length === 0 ? (
                  <div className="p-8 text-center text-[15px] text-slate-500 dark:text-slate-400">
                    Chưa có dòng kết quả nào.
                  </div>
                ) : (
                  <table className="w-full text-left text-[14px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                        {result.columns.map((col) => (
                          <th key={col} className="py-2.5 px-3 font-bold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 tabular-nums">
                      {result.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          {result.columns.map((col, colIdx) => {
                            const val = row[col];
                            const formatted =
                              val === null
                                ? 'NULL'
                                : typeof val === 'number'
                                ? formatNumber(val)
                                : String(val);
                            return (
                              <td
                                key={col}
                                className={`py-2 px-3 whitespace-nowrap ${
                                  colIdx === 0
                                    ? 'font-bold text-slate-950 dark:text-slate-50'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {formatted}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Live HTTP API Request / Response Trace Inspector */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                Nhật ký gọi API trực tiếp (ApiResponse&lt;T&gt;)
              </h2>
              <p className="text-[14px] text-slate-600 dark:text-slate-400">
                Theo dõi mọi HTTP request/response thực tế phát sinh trong phiên demo backend
              </p>
            </div>
          </div>
          <span className="text-[14px] font-bold text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
            {traces.length} yêu cầu
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {traces.length === 0 ? (
              <p className="text-[14px] text-slate-500 dark:text-slate-400 py-6 text-center">
                Chưa ghi nhận yêu cầu API nào.
              </p>
            ) : (
              traces.map((t) => {
                const isErr = t.status >= 400;
                const selected = activeTrace?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTraceId(t.id)}
                    className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-[14px] transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-slate-950 dark:text-slate-50">
                        <span className="text-blue-600 dark:text-blue-400 mr-1.5">{t.method}</span>
                        {t.endpoint}
                      </span>
                      <span
                        className={`font-bold tabular-nums shrink-0 ${
                          isErr
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[13px] text-slate-500 dark:text-slate-400">
                      <span className="truncate">{t.ruleCode ?? t.procedure ?? 'REST API'}</span>
                      <span className="shrink-0 tabular-nums">{t.durationMs} ms</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="xl:col-span-7">
            {activeTrace ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 overflow-x-auto max-h-[320px]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800 text-[13px] text-slate-300">
                  <span className="font-bold">
                    {activeTrace.method} {activeTrace.endpoint} · HTTP {activeTrace.status}
                  </span>
                  <span className="tabular-nums text-slate-400">{formatDateTimeVi(activeTrace.timestamp)}</span>
                </div>
                <pre className="text-[13px] font-mono leading-relaxed text-sky-100">
                  {JSON.stringify(activeTrace.responseBody, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-8 text-center text-[14px] text-slate-500">
                <Shield className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                Chọn một request bên trái để kiểm tra JSON payload.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
