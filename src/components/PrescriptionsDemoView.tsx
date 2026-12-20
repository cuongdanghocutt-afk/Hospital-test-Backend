import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  PackageCheck,
  Pencil,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  CaKhamItem,
  ChiTietDonThuocItem,
  DonThuocRecord,
  ThuocStockSummary,
} from '../shared/types';
import { formatDateTimeVi, formatVnd } from '../utils/format';

interface PrescriptionsDemoViewProps {
  currentUser: AuthUser;
  encounters: CaKhamItem[];
  stock: ThuocStockSummary[];
  prescriptions: DonThuocRecord[];
  onCreatePrescription: (payload: {
    ca_kham_id: number;
    loi_dan: string;
    ds_thuoc: Array<{
      thuoc_id: number;
      so_luong: number;
      lieu_dung: string;
      so_ngay_dung: number;
      cach_dung: string;
    }>;
  }) => Promise<{ ok: boolean; status: number; message: string; ruleCode?: string; procedure?: string }>;
  onUpdateItem: (
    donThuocId: number,
    itemId: number,
    patch: { so_luong: number; lieu_dung: string; so_ngay_dung: number; cach_dung: string }
  ) => Promise<{ ok: boolean; status: number; message: string; ruleCode?: string; procedure?: string }>;
  onDispense: (donThuocId: number) => Promise<{ ok: boolean; status: number; message: string; ruleCode?: string; procedure?: string }>;
  onDelete: (donThuocId: number) => Promise<{ ok: boolean; status: number; message: string; ruleCode?: string; procedure?: string }>;
  onSwitchRole: (username: string) => Promise<void>;
}

interface FeedbackBanner {
  ok: boolean;
  status: number;
  message: string;
  ruleCode?: string;
  procedure?: string;
}

export function PrescriptionsDemoView({
  currentUser,
  encounters,
  stock,
  prescriptions,
  onCreatePrescription,
  onUpdateItem,
  onDispense,
  onDelete,
  onSwitchRole,
}: PrescriptionsDemoViewProps) {
  const openEncounters = useMemo(
    () => encounters.filter((e) => e.trang_thai === 'DANG_KHAM' && !e.has_active_prescription),
    [encounters]
  );

  const [selectedEncounterId, setSelectedEncounterId] = useState<number>(
    openEncounters[0]?.ca_kham_id ?? encounters[0]?.ca_kham_id ?? 301
  );
  const [selectedDrugId, setSelectedDrugId] = useState<number>(1);
  const [quantity, setQuantity] = useState<string>('2');
  const [dosage, setDosage] = useState<string>('1 viên x 2 lần/ngày');
  const [days, setDays] = useState<string>('3');
  const [usage, setUsage] = useState<string>('Uống sau ăn');
  const [note, setNote] = useState<string>('Uống đủ nước, tái khám khi có dấu hiệu bất thường.');
  const [submitting, setSubmitting] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CHO_XUAT' | 'DA_XUAT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  // Edit line item modal state
  const [editingTarget, setEditingTarget] = useState<{
    prescription: DonThuocRecord;
    item: ChiTietDonThuocItem;
  } | null>(null);
  const [editQty, setEditQty] = useState<string>('');
  const [editDosage, setEditDosage] = useState<string>('');
  const [editDays, setEditDays] = useState<string>('');
  const [editUsage, setEditUsage] = useState<string>('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  const selectedDrug = stock.find((s) => s.thuoc_id === selectedDrugId);

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter((p) => {
      if (statusFilter !== 'ALL' && p.trang_thai !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.ma_don_thuoc.toLowerCase().includes(q) ||
          p.ten_benh_nhan.toLowerCase().includes(q) ||
          p.ten_bac_si.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [prescriptions, statusFilter, searchQuery]);

  async function handleSubmitPrescription(e: React.FormEvent) {
    e.preventDefault();
    const parsedQty = Number(quantity);
    const parsedDays = Number(days);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setFeedback({
        ok: false,
        status: 400,
        ruleCode: 'BR15',
        message: 'Số lượng thuốc kê phải là số nguyên lớn hơn 0.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await onCreatePrescription({
        ca_kham_id: selectedEncounterId,
        loi_dan: note,
        ds_thuoc: [
          {
            thuoc_id: selectedDrugId,
            so_luong: parsedQty,
            lieu_dung: dosage,
            so_ngay_dung: parsedDays > 0 ? parsedDays : 1,
            cach_dung: usage,
          },
        ],
      });
      setFeedback(res);
    } finally {
      setSubmitting(false);
    }
  }

  function applyPreset(mode: 'valid' | 'br03_over' | 'br03_expired') {
    const firstAvailableEncounter = openEncounters[0]?.ca_kham_id ?? 301;
    setSelectedEncounterId(firstAvailableEncounter);
    if (mode === 'valid') {
      setSelectedDrugId(1);
      setQuantity('2');
      setDosage('1 viên x 2 lần/ngày');
      setDays('1');
      setUsage('Uống sau ăn');
    } else if (mode === 'br03_over') {
      setSelectedDrugId(1); // Paracetamol 500mg (available: 5)
      setQuantity('12'); // Exceeds 5 -> triggers BR03!
      setDosage('1 viên x 3 lần/ngày');
      setDays('4');
      setUsage('Uống khi sốt > 38.5°C');
    } else {
      setSelectedDrugId(10); // Siro ho thảo dược (40 expired -> 0 available)
      setQuantity('1');
      setDosage('10ml x 2 lần/ngày');
      setDays('5');
      setUsage('Uống sau ăn');
    }
  }

  function openEditModal(prescription: DonThuocRecord, item: ChiTietDonThuocItem) {
    setEditingTarget({ prescription, item });
    setEditQty(String(item.so_luong));
    setEditDosage(item.lieu_dung);
    setEditDays(String(item.so_ngay_dung));
    setEditUsage(item.cach_dung);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTarget) return;
    setEditSubmitting(true);
    try {
      const res = await onUpdateItem(
        editingTarget.prescription.don_thuoc_id,
        editingTarget.item.chi_tiet_dt_id,
        {
          so_luong: Number(editQty),
          lieu_dung: editDosage,
          so_ngay_dung: Number(editDays),
          cach_dung: editUsage,
        }
      );
      setFeedback(res);
      if (res.ok) {
        setEditingTarget(null);
      }
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDispenseClick(donThuocId: number) {
    const res = await onDispense(donThuocId);
    setFeedback(res);
  }

  async function handleDeleteClick(donThuocId: number) {
    const res = await onDelete(donThuocId);
    setFeedback(res);
  }

  return (
    <div className="space-y-6">
      {/* Live Backend Rule Feedback Banner */}
      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.status}-${feedback.message}`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            role="status"
            className={`rounded-xl border px-4 py-3.5 flex items-start justify-between gap-4 ${
              feedback.ok
                ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-950 dark:text-blue-100'
                : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/80 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              {feedback.ok ? (
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="font-semibold">HTTP {feedback.status}</span>
                  {feedback.ruleCode && (
                    <>
                      <span>·</span>
                      <span className="font-semibold">{feedback.ruleCode}</span>
                    </>
                  )}
                  {feedback.procedure && (
                    <>
                      <span>·</span>
                      <span className="opacity-80">{feedback.procedure}</span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-sm font-medium leading-snug">{feedback.message}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => setFeedback(null)}
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive sp_ke_don Form (BR03 Testbench) */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
              Kê đơn điện tử (CALL sp_ke_don)
            </h2>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
              Trigger trg_chan_ke_vuot_ton kiểm tra fn_ton_kha_dung() và tự động hoàn tác giao dịch nếu vượt tồn.
            </p>
          </div>

          {/* Role guidance if current user is not doctor/admin */}
          {currentUser.ma_vai_tro !== 'BAC_SI' && currentUser.ma_vai_tro !== 'ADMIN' && (
            <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-center justify-between gap-3 text-[14px]">
              <span className="text-amber-900 dark:text-amber-200">
                Vai trò hiện tại (<strong>{currentUser.db_role_name}</strong>) sẽ bị chặn khi kê đơn.
              </span>
              <button
                type="button"
                onClick={() => onSwitchRole('bacsi.noi')}
                className="font-bold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đổi sang Bác sĩ
              </button>
            </div>
          )}

          {/* 1-Click Demo Presets */}
          <div className="mt-4">
            <p className="text-[14px] font-bold text-slate-700 dark:text-slate-300 mb-2">
              Kịch bản thử nhanh cho buổi demo:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset('valid')}
                className="px-3 py-1.5 text-[14px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                Kê hợp lệ (2 viên)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('br03_over')}
                className="px-3 py-1.5 text-[14px] font-bold rounded-lg border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
              >
                Thử kê vượt tồn
              </button>
              <button
                type="button"
                onClick={() => applyPreset('br03_expired')}
                className="px-3 py-1.5 text-[14px] font-bold rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
              >
                Thử lô hết hạn (T010)
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmitPrescription} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="select-encounter"
                className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Ca khám (ca_kham_id)
              </label>
              <select
                id="select-encounter"
                value={selectedEncounterId}
                onChange={(e) => setSelectedEncounterId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                {encounters.map((enc) => (
                  <option key={enc.ca_kham_id} value={enc.ca_kham_id}>
                    {enc.ma_ca_kham} — {enc.ten_benh_nhan} ({enc.trang_thai}
                    {enc.has_active_prescription ? ' · Đã có đơn' : ''})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-drug"
                className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Thuốc kê đơn (thuoc_id)
              </label>
              <select
                id="select-drug"
                value={selectedDrugId}
                onChange={(e) => setSelectedDrugId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                {stock.map((s) => (
                  <option key={s.thuoc_id} value={s.thuoc_id}>
                    {s.ma_thuoc} · {s.ten_thuoc} (Khả dụng: {s.ton_kha_dung} {s.don_vi_tinh})
                  </option>
                ))}
              </select>

              {selectedDrug && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] tabular-nums text-slate-600 dark:text-slate-400">
                  <span>
                    Tồn khả dụng:{' '}
                    <strong
                      className={
                        selectedDrug.ton_kha_dung === 0 || selectedDrug.duoi_nguong_canh_bao
                          ? 'font-bold text-rose-600 dark:text-rose-400'
                          : 'font-bold text-blue-600 dark:text-blue-400'
                      }
                    >
                      {selectedDrug.ton_kha_dung} {selectedDrug.don_vi_tinh}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>Đang giữ: <strong className="font-bold text-slate-800 dark:text-slate-200">{selectedDrug.dang_giu_cho_xuat}</strong></span>
                  {selectedDrug.ton_het_han > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        Lô hết hạn: {selectedDrug.ton_het_han} (không tính)
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="input-qty"
                  className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Số lượng
                </label>
                <input
                  id="input-qty"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label
                  htmlFor="input-days"
                  className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Số ngày dùng
                </label>
                <input
                  id="input-days"
                  type="number"
                  min={1}
                  required
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="input-dosage"
                  className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Liều dùng
                </label>
                <input
                  id="input-dosage"
                  type="text"
                  required
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label
                  htmlFor="input-usage"
                  className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Cách dùng
                </label>
                <input
                  id="input-usage"
                  type="text"
                  required
                  value={usage}
                  onChange={(e) => setUsage(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="input-note"
                className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Lời dặn bác sĩ
              </label>
              <textarea
                id="input-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2.5 text-[15px] font-bold text-white transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Đang gửi lệnh kê đơn...' : 'Gửi lệnh kê đơn (sp_ke_don)'}
            </button>
          </form>
        </section>

        {/* Right: Active Prescriptions List */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                Danh sách Đơn thuốc
              </h2>
              <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                Sửa đơn đang chờ để ghi lịch sử thay đổi · Đơn đã xuất sẽ bị khóa sửa và xóa
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
              {(['ALL', 'CHO_XUAT', 'DA_XUAT'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 text-[14px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === status
                      ? 'bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'font-normal text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {status === 'ALL' ? 'Tất cả' : status === 'CHO_XUAT' ? 'Chờ xuất' : 'Đã xuất'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="search-prescriptions" className="sr-only">
              Tìm mã đơn, bệnh nhân hoặc bác sĩ
            </label>
            <input
              id="search-prescriptions"
              type="search"
              placeholder="Tìm mã đơn, tên bệnh nhân hoặc bác sĩ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3.5 py-2 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredPrescriptions.length === 0 ? (
              <div className="py-12 text-center text-[15px] text-slate-500 dark:text-slate-400">
                Không tìm thấy đơn thuốc phù hợp bộ lọc hiện tại.
              </div>
            ) : (
              filteredPrescriptions.map((p) => {
                const isDispensed = p.trang_thai === 'DA_XUAT';
                return (
                  <article key={p.don_thuoc_id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[14px]">
                          <span className="font-bold text-slate-950 dark:text-slate-50">
                            {p.ma_don_thuoc}
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span
                            className={`font-bold ${
                              isDispensed
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isDispensed ? 'Đã xuất thuốc' : 'Chờ xuất (Đang giữ tồn)'}
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatDateTimeVi(p.ngay_ke)}
                          </span>
                        </div>
                        <p className="mt-1 text-[15px] text-slate-900 dark:text-slate-100">
                          <strong className="font-bold">{p.ten_benh_nhan}</strong>{' '}
                          <span className="text-[14px] text-slate-600 dark:text-slate-400">
                            ({p.ma_benh_nhan}) · {p.ten_bac_si} · {p.ten_khoa}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isDispensed && (
                          <button
                            type="button"
                            onClick={() => handleDispenseClick(p.don_thuoc_id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3 py-1.5 text-[14px] font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <PackageCheck className="w-4 h-4" />
                            Xuất thuốc
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(p.don_thuoc_id)}
                          aria-label={`Xóa đơn ${p.ma_don_thuoc}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[14px] font-bold text-slate-700 dark:text-slate-300 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {isDispensed ? 'Thử xóa' : 'Xóa'}
                        </button>
                      </div>
                    </div>

                    {/* Line items table */}
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-[14px]">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                            <th className="py-1.5 pr-3 font-bold whitespace-nowrap">Thuốc</th>
                            <th className="py-1.5 px-2 font-bold text-right whitespace-nowrap">SL</th>
                            <th className="py-1.5 px-2 font-bold whitespace-nowrap">Liều & Cách dùng</th>
                            <th className="py-1.5 px-2 font-bold text-right whitespace-nowrap">Thành tiền</th>
                            <th className="py-1.5 pl-2 font-bold text-right whitespace-nowrap">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/80 dark:divide-slate-800/60">
                          {p.items.map((it) => (
                            <tr key={it.chi_tiet_dt_id}>
                              <td className="py-2 pr-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                <span className="font-normal text-slate-500 mr-1.5">{it.ma_thuoc}</span>
                                {it.ten_thuoc}
                              </td>
                              <td className="py-2 px-2 text-right tabular-nums font-bold text-slate-950 dark:text-slate-50 whitespace-nowrap">
                                {it.so_luong} {it.don_vi_tinh}
                              </td>
                              <td className="py-2 px-2 text-slate-600 dark:text-slate-400">
                                {it.lieu_dung} · {it.so_ngay_dung} ngày
                              </td>
                              <td className="py-2 px-2 text-right tabular-nums font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {formatVnd(it.so_luong * it.don_gia)}
                              </td>
                              <td className="py-2 pl-2 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(p, it)}
                                  className="inline-flex items-center gap-1 text-[14px] font-bold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  {isDispensed ? 'Thử sửa' : 'Sửa'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {p.fefo_allocations.length > 0 && (
                      <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">
                        <strong className="font-bold text-slate-700 dark:text-slate-300">Lô đã xuất:</strong>{' '}
                        {p.fefo_allocations
                          .map((a) => `${a.so_lo} (-${a.so_luong_xuat}, HSD ${a.han_su_dung})`)
                          .join(' · ')}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Edit Line Item Modal (Triggers BR06 Audit or BR05 Guard) */}
      <AnimatePresence>
        {editingTarget && (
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
              aria-labelledby="edit-item-title"
              className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3
                    id="edit-item-title"
                    className="text-lg font-display font-bold text-slate-950 dark:text-slate-50"
                  >
                    Sửa dòng thuốc — {editingTarget.prescription.ma_don_thuoc}
                  </h3>
                  <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                    <strong className="font-bold text-slate-800 dark:text-slate-200">{editingTarget.item.ma_thuoc}</strong> · {editingTarget.item.ten_thuoc}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng hộp thoại sửa"
                  onClick={() => setEditingTarget(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {editingTarget.prescription.trang_thai === 'DA_XUAT' && (
                <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-[14px] text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Đơn này đang ở trạng thái <strong className="font-bold">DA_XUAT</strong>. Khi bấm Lưu, trigger{' '}
                    <code className="font-mono text-[13px]">trg_br05_chi_tiet_don_thuoc</code> sẽ từ chối (HTTP 409).
                  </span>
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-qty" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Số lượng mới
                    </label>
                    <input
                      id="edit-qty"
                      type="number"
                      min={1}
                      required
                      value={editQty}
                      onChange={(e) => setEditQty(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-days" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                      Số ngày dùng
                    </label>
                    <input
                      id="edit-days"
                      type="number"
                      min={1}
                      required
                      value={editDays}
                      onChange={(e) => setEditDays(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-dosage" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Liều dùng
                  </label>
                  <input
                    id="edit-dosage"
                    type="text"
                    required
                    value={editDosage}
                    onChange={(e) => setEditDosage(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="edit-usage" className="block text-[14px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Cách dùng
                  </label>
                  <input
                    id="edit-usage"
                    type="text"
                    required
                    value={editUsage}
                    onChange={(e) => setEditUsage(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingTarget(null)}
                    className="px-4 py-2 text-[14px] font-bold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-4 py-2 text-[14px] font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 cursor-pointer"
                  >
                    {editSubmitting ? 'Đang lưu...' : 'Lưu thay đổi (UPDATE)'}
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
