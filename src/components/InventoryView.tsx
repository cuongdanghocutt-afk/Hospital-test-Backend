import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { AuthUser, ThuocStockSummary } from '../shared/types';
import { formatDateVi, formatVnd } from '../utils/format';

interface InventoryViewProps {
  currentUser: AuthUser;
  stock: ThuocStockSummary[];
  onImportBatch: (payload: {
    thuoc_id: number;
    so_lo: string;
    ngay_san_xuat: string;
    han_su_dung: string;
    so_luong_nhap: number;
    nha_cung_cap: string;
  }) => Promise<{ ok: boolean; status: number; message: string; ruleCode?: string }>;
  onSwitchRole: (username: string) => Promise<void>;
}

export function InventoryView({
  currentUser,
  stock,
  onImportBatch,
  onSwitchRole,
}: InventoryViewProps) {
  const [filterMode, setFilterMode] = useState<'ALL' | 'LOW' | 'EXPIRING' | 'EXPIRED'>('ALL');
  const [search, setSearch] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);

  const [drugId, setDrugId] = useState<number>(1);
  const [lotNumber, setLotNumber] = useState('PARA-NEW-26');
  const [mfgDate, setMfgDate] = useState('2026-11-01');
  const [expDate, setExpDate] = useState('2028-11-01');
  const [qty, setQty] = useState('50');
  const [supplier, setSupplier] = useState('Công ty Dược Việt An');
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const filteredStock = useMemo(() => {
    return stock.filter((item) => {
      if (filterMode === 'LOW' && !item.duoi_nguong_canh_bao) return false;
      if (filterMode === 'EXPIRING' && !item.sap_het_han_30_ngay) return false;
      if (filterMode === 'EXPIRED' && item.ton_het_han === 0) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          item.ma_thuoc.toLowerCase().includes(q) ||
          item.ten_thuoc.toLowerCase().includes(q) ||
          item.hoat_chat.toLowerCase().includes(q) ||
          item.batches.some((b) => b.so_lo.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [stock, filterMode, search]);

  async function handleImportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    try {
      const res = await onImportBatch({
        thuoc_id: drugId,
        so_lo: lotNumber,
        ngay_san_xuat: mfgDate,
        han_su_dung: expDate,
        so_luong_nhap: Number(qty),
        nha_cung_cap: supplier,
      });
      setFeedback({ ok: res.ok, message: res.message });
      if (res.ok) {
        setShowImportModal(false);
        setLotNumber(`LOT-${Math.floor(1000 + Math.random() * 9000)}`);
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm ${
            feedback.ok
              ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100'
              : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            aria-label="Đóng thông báo kho"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
              Kho thuốc & Quản lý Lô hàng
            </h2>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
              Đối chiếu tồn vật lý còn hạn, số lượng đang giữ và tồn khả dụng từ fn_ton_kha_dung()
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              {(
                [
                  ['ALL', 'Tất cả'],
                  ['LOW', 'Dưới ngưỡng'],
                  ['EXPIRING', 'Hết hạn ≤30 ngày'],
                  ['EXPIRED', 'Đã hết hạn'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterMode(key)}
                  className={`px-3 py-1.5 text-[14px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === key
                      ? 'bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'font-normal text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-[14px] font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nhập lô mới
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="search-inventory" className="sr-only">
            Tìm thuốc theo mã, tên, hoạt chất hoặc số lô
          </label>
          <input
            id="search-inventory"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã thuốc, tên thuốc, hoạt chất hoặc số lô..."
            className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-[15px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[14px] text-slate-700 dark:text-slate-300">
                <th className="py-2.5 pr-4 font-bold">Mã & Tên thuốc</th>
                <th className="py-2.5 px-3 font-bold">Các lô hiện có</th>
                <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">Giá bán</th>
                <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">Vật lý</th>
                <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">Đang giữ</th>
                <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">Khả dụng</th>
                <th className="py-2.5 pl-3 font-bold text-right whitespace-nowrap">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredStock.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[15px] text-slate-500 dark:text-slate-400">
                    Không có thuốc nào khớp tiêu chí lọc.
                  </td>
                </tr>
              ) : (
                filteredStock.map((item) => (
                  <tr
                    key={item.thuoc_id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 pr-4 align-top">
                      <div className="font-bold text-slate-950 dark:text-slate-50">
                        <span className="font-bold text-slate-500 mr-1.5">{item.ma_thuoc}</span>
                        {item.ten_thuoc}
                      </div>
                      <p className="mt-0.5 text-[13px] text-slate-600 dark:text-slate-400">
                        {item.hoat_chat} · {item.thuoc_bhyt ? 'Thuốc BHYT' : 'Ngoài BHYT'} · Ngưỡng {item.nguong_canh_bao}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <div className="space-y-1 text-[14px]">
                        {item.batches.map((b) => {
                          const isExpired = b.han_su_dung < new Date().toISOString().slice(0, 10);
                          return (
                            <div key={b.lo_thuoc_id} className="flex items-center gap-2 tabular-nums whitespace-nowrap">
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {b.so_lo}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">/</span>
                              <span
                                className={
                                  isExpired
                                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                                    : 'text-slate-600 dark:text-slate-400'
                                }
                              >
                                HSD {formatDateVi(b.han_su_dung)}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">/</span>
                              <span className="text-slate-950 dark:text-slate-50 font-bold">
                                {b.so_luong_ton}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top text-right tabular-nums text-[14px] text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {formatVnd(item.gia_ban)}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right tabular-nums text-[14px] text-slate-800 dark:text-slate-200">
                      {item.ton_vat_ly_con_han}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right tabular-nums text-[14px] font-bold text-amber-600 dark:text-amber-400">
                      {item.dang_giu_cho_xuat}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right tabular-nums text-[16px] font-bold text-slate-950 dark:text-slate-50">
                      {item.ton_kha_dung}
                    </td>
                    <td className="py-3.5 pl-3 align-top text-right text-[14px] font-bold whitespace-nowrap">
                      {item.ton_kha_dung === 0 ? (
                        <span className="text-rose-600 dark:text-rose-400">Hết khả dụng (0)</span>
                      ) : item.duoi_nguong_canh_bao ? (
                        <span className="text-rose-600 dark:text-rose-400">Dưới ngưỡng</span>
                      ) : item.sap_het_han_30_ngay ? (
                        <span className="text-amber-600 dark:text-amber-400">Sắp hết hạn</span>
                      ) : (
                        <span className="text-blue-600 dark:text-blue-400">Đủ tồn an toàn</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Import Batch Modal */}
      <AnimatePresence>
        {showImportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="import-lot-title"
              className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 id="import-lot-title" className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                    Nhập lô thuốc mới (lo_thuoc)
                  </h3>
                  <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                    Bổ sung tồn kho còn hạn để kiểm chứng fn_ton_kha_dung() tăng ngay lập tức
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng hộp thoại nhập kho"
                  onClick={() => setShowImportModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {currentUser.ma_vai_tro !== 'DUOC_SI' && currentUser.ma_vai_tro !== 'ADMIN' && (
                <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-center justify-between gap-3 text-[14px]">
                  <span className="text-amber-900 dark:text-amber-200">
                    Cần quyền <strong className="font-bold">Dược sĩ</strong> hoặc <strong className="font-bold">Admin</strong> để nhập kho.
                  </span>
                  <button
                    type="button"
                    onClick={() => onSwitchRole('duocsi')}
                    className="font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Đổi sang Dược sĩ
                  </button>
                </div>
              )}

              <form onSubmit={handleImportSubmit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="import-drug" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Chọn thuốc
                  </label>
                  <select
                    id="import-drug"
                    value={drugId}
                    onChange={(e) => setDrugId(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100"
                  >
                    {stock.map((s) => (
                      <option key={s.thuoc_id} value={s.thuoc_id}>
                        {s.ma_thuoc} · {s.ten_thuoc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="import-lot" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Số lô (so_lo)
                    </label>
                    <input
                      id="import-lot"
                      type="text"
                      required
                      value={lotNumber}
                      onChange={(e) => setLotNumber(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="import-qty" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Số lượng nhập
                    </label>
                    <input
                      id="import-qty"
                      type="number"
                      min={1}
                      required
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="import-mfg" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Ngày sản xuất
                    </label>
                    <input
                      id="import-mfg"
                      type="date"
                      required
                      value={mfgDate}
                      onChange={(e) => setMfgDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="import-exp" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Hạn sử dụng
                    </label>
                    <input
                      id="import-exp"
                      type="date"
                      required
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="import-supplier" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Nhà cung cấp
                  </label>
                  <input
                    id="import-supplier"
                    type="text"
                    required
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 text-[14px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={importing}
                    className="px-4 py-2 text-[14px] font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
                  >
                    {importing ? 'Đang nhập...' : 'Xác nhận nhập lô'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
