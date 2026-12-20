import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ArrowUpRight, AlertTriangle } from 'lucide-react';
import type { DashboardOverview } from '../shared/types';
import { formatDateTimeVi, formatNumber, formatVnd, formatVndCompact } from '../utils/format';

interface OverviewChartsViewProps {
  overview: DashboardOverview | null;
  loading: boolean;
  isDark: boolean;
  onNavigate: (tab: 'overview' | 'prescriptions' | 'inventory' | 'audit' | 'backend') => void;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export function OverviewChartsView({
  overview,
  loading,
  isDark,
  onNavigate,
}: OverviewChartsViewProps) {
  const [revenueMode, setRevenueMode] = useState<'monthly' | 'department'>('monthly');
  const [stockFilter, setStockFilter] = useState<'alerts' | 'all'>('alerts');

  if (loading || !overview) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 h-[420px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
          <div className="xl:col-span-4 h-[420px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
        </div>
      </div>
    );
  }

  const { kpis, monthly_revenue, department_revenue, doctor_cancel_rates, stock_alerts, recent_audits } = overview;

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisTextColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#CBD5E1';

  const stockChartData = (
    stockFilter === 'alerts'
      ? stock_alerts.filter((s) => s.duoi_nguong_canh_bao || s.sap_het_han_30_ngay || s.ton_het_han > 0)
      : stock_alerts
  ).map((s) => ({
    code: s.ma_thuoc,
    name: s.ten_thuoc,
    shortName: s.ten_thuoc.length > 16 ? `${s.ten_thuoc.slice(0, 15)}…` : s.ten_thuoc,
    tonKhaDung: s.ton_kha_dung,
    nguong: s.nguong_canh_bao,
    tonHetHan: s.ton_het_han,
    isLow: s.duoi_nguong_canh_bao,
  }));

  const kpiCards = [
    {
      label: 'Tổng doanh thu năm 2026',
      value: formatVndCompact(kpis.tong_doanh_thu),
      detail: `+${kpis.tang_truong_thang_pct}% so với tháng trước · BHYT ${kpis.ty_le_bhyt_pct}%`,
      accent: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Ca khám hoàn thành',
      value: formatNumber(kpis.ca_kham_hoan_thanh),
      detail: `Trên ${formatNumber(kpis.tong_ca_kham)} tổng ca khám · 96,9% hoàn tất`,
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Đơn thuốc điện tử',
      value: `${kpis.don_cho_xuat} chờ xuất`,
      detail: `${kpis.don_da_xuat} đơn đã xuất FEFO · Khóa sửa theo BR05`,
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Cảnh báo kho & hạn dùng',
      value: `${kpis.thuoc_duoi_nguong} dưới ngưỡng`,
      detail: `${kpis.lo_sap_het_han} lô hết hạn ≤30 ngày · ${kpis.so_audit_events} log JSONB`,
      accent: 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Strip — Clean Single-Elevation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, index) => (
          <motion.section
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: index * 0.04, ease: EASE_OUT_EXPO }}
            className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 transition-colors"
          >
            <p className="text-[15px] font-bold text-slate-700 dark:text-slate-200">
              {card.label}
            </p>
            <p className={`mt-2 text-3xl font-display font-bold tracking-tight tabular-nums ${card.accent}`}>
              {card.value}
            </p>
            <p className="mt-2 text-[14px] text-slate-600 dark:text-slate-400 tabular-nums">
              {card.detail}
            </p>
          </motion.section>
        ))}
      </div>

      {/* Main Charts Row: Focal Revenue Analytics + Stock Guard Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Chart 1: Focal Revenue & Growth Chart (Q18 ROLLUP / Q19 LAG) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, delay: 0.12, ease: EASE_OUT_EXPO }}
          className="xl:col-span-8 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                {revenueMode === 'monthly'
                  ? 'Biểu đồ Doanh thu, BHYT & Tăng trưởng theo tháng'
                  : 'Phân bổ Doanh thu theo Khoa phòng (GROUP BY ROLLUP)'}
              </h2>
              <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                {revenueMode === 'monthly'
                  ? 'Nguồn truy vấn Q19 (CTE + Window LAG) · Đơn vị triệu VND và % tăng trưởng MoM'
                  : 'Nguồn truy vấn Q18 (hoa_don JOIN ca_kham JOIN khoa_phong) · Hóa đơn đã thanh toán'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Chế độ xem biểu đồ doanh thu"
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={revenueMode === 'monthly'}
                onClick={() => setRevenueMode('monthly')}
                className={`px-3.5 py-1.5 text-[14px] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  revenueMode === 'monthly'
                    ? 'bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'font-normal text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Theo tháng (Q19)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={revenueMode === 'department'}
                onClick={() => setRevenueMode('department')}
                className={`px-3.5 py-1.5 text-[14px] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  revenueMode === 'department'
                    ? 'bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'font-normal text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Theo khoa (Q18)
              </button>
            </div>
          </div>

          {/* Clean Inline Chart Legend (No Pills) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3 text-[14px] font-bold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-blue-600 inline-block" />
              Tổng doanh thu
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-sky-400 inline-block" />
              BHYT chi trả
            </span>
            {revenueMode === 'monthly' && (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-0.5 bg-amber-500 inline-block" />
                Tăng trưởng MoM (%)
              </span>
            )}
          </div>

          <div className="w-full h-[325px] mt-1">
            {revenueMode === 'monthly' ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthly_revenue}
                  margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="bhytAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTextColor, fontSize: 13 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}tr`}
                    tick={{ fill: axisTextColor, fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#D97706', fontSize: 13, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    domain={[-15, 25]}
                  />
                  <ReferenceLine yAxisId="right" y={0} stroke={gridColor} strokeDasharray="2 2" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontFamily: '"Times New Roman", "Tinos", Times, serif',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    }}
                    formatter={(value, name) => {
                      const num = Number(value ?? 0);
                      if (name === 'ty_le_tang_truong_pct') {
                        return [`${num > 0 ? '+' : ''}${num}%`, 'Tăng trưởng MoM'];
                      }
                      if (name === 'doanh_thu') return [formatVnd(num), 'Tổng doanh thu'];
                      if (name === 'bhyt_chi_tra') return [formatVnd(num), 'BHYT chi trả'];
                      return [String(value), String(name)];
                    }}
                    labelFormatter={(label) => `Kỳ báo cáo: ${label}/2026`}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="doanh_thu"
                    fill="#2563EB"
                    radius={[5, 5, 0, 0]}
                    barSize={22}
                    animationDuration={550}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="bhyt_chi_tra"
                    stroke="#0284C7"
                    strokeWidth={2}
                    fill="url(#bhytAreaFill)"
                    animationDuration={650}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="ty_le_tang_truong_pct"
                    stroke="#D97706"
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: '#D97706', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: '#F59E0B' }}
                    connectNulls
                    animationDuration={700}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={department_revenue}
                  margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="ten_khoa"
                    tick={{ fill: axisTextColor, fontSize: 13, fontWeight: 700 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                    interval={0}
                    tickFormatter={(v: string) => v.replace('Khoa ', '')}
                  />
                  <YAxis
                    tickFormatter={(v) => `${(Number(v) / 1_000_000_000).toFixed(1)}tỷ`}
                    tick={{ fill: axisTextColor, fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontFamily: '"Times New Roman", "Tinos", Times, serif',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    }}
                    formatter={(value, name) => {
                      const num = Number(value ?? 0);
                      if (name === 'doanh_thu') return [formatVnd(num), 'Tổng doanh thu'];
                      if (name === 'bhyt_chi_tra') return [formatVnd(num), 'BHYT chi trả'];
                      return [String(value), String(name)];
                    }}
                  />
                  <Bar
                    dataKey="doanh_thu"
                    fill="#2563EB"
                    radius={[5, 5, 0, 0]}
                    barSize={30}
                    animationDuration={500}
                  />
                  <Bar
                    dataKey="bhyt_chi_tra"
                    fill="#38BDF8"
                    radius={[5, 5, 0, 0]}
                    barSize={30}
                    animationDuration={550}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.section>

        {/* Chart 2: Stock vs Alert Threshold (Q10 + Q13) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, delay: 0.18, ease: EASE_OUT_EXPO }}
          className="xl:col-span-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col"
        >
          <div className="flex flex-col gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                Tồn kho (Q13)
              </h2>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setStockFilter('alerts')}
                  className={`px-2.5 py-1 text-[13px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    stockFilter === 'alerts'
                      ? 'bg-white dark:bg-slate-900 font-bold text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'font-normal text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Cảnh báo
                </button>
                <button
                  type="button"
                  onClick={() => setStockFilter('all')}
                  className={`px-2.5 py-1 text-[13px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    stockFilter === 'all'
                      ? 'bg-white dark:bg-slate-900 font-bold text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'font-normal text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tất cả
                </button>
              </div>
            </div>
            <p className="text-[14px] text-slate-600 dark:text-slate-400">
              Tính theo fn_ton_kha_dung() · Loại trừ lô hết hạn
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3 text-[13px] font-bold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block shrink-0" />
              Dưới ngưỡng
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block shrink-0" />
              An toàn
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 dark:bg-slate-600 inline-block shrink-0" />
              Ngưỡng
            </span>
          </div>

          <div className="w-full flex-1 min-h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stockChartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                <XAxis
                  type="number"
                  tick={{ fill: axisTextColor, fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="code"
                  tick={{ fill: axisTextColor, fontSize: 13, fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontFamily: '"Times New Roman", "Tinos", Times, serif',
                  }}
                  formatter={(value, name) => {
                    if (name === 'tonKhaDung') return [`${value} đơn vị`, 'Tồn khả dụng'];
                    if (name === 'nguong') return [`${value} đơn vị`, 'Ngưỡng cảnh báo'];
                    return [String(value), String(name)];
                  }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload;
                    if (!row) return '';
                    return `${row.code} — ${row.name}${row.tonHetHan > 0 ? ` (Hết hạn: ${row.tonHetHan})` : ''}`;
                  }}
                />
                <Bar dataKey="nguong" fill={isDark ? '#334155' : '#CBD5E1'} radius={[0, 3, 3, 0]} barSize={8} />
                <Bar dataKey="tonKhaDung" radius={[0, 4, 4, 0]} barSize={12}>
                  {stockChartData.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={entry.isLow ? '#E11D48' : '#2563EB'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[13px]">
            <span className="text-slate-600 dark:text-slate-400">
              <strong className="font-bold text-slate-900 dark:text-slate-100">T001</strong> (5),{' '}
              <strong className="font-bold text-slate-900 dark:text-slate-100">T002</strong> (3),{' '}
              <strong className="font-bold text-slate-900 dark:text-slate-100">T010–T011</strong> (0)
            </span>
            <button
              type="button"
              onClick={() => onNavigate('prescriptions')}
              className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              Kiểm tra
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.section>
      </div>

      {/* Lower Analytics Row: Doctor Cancellation Rates (Q20) + Recent Audit Events (BR06) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Doctor Cancellation Rates (Q20) */}
        <section className="xl:col-span-6 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                Tỷ lệ hủy lịch hẹn theo Bác sĩ (Q20)
              </h2>
              <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                GROUP BY + Aggregate FILTER · Đánh giá phân bổ nguồn lực phòng khám
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('backend')}
              className="text-[14px] font-bold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Xem SQL Q20
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {doctor_cancel_rates.map((doc) => {
              const isHigh = doc.ty_le_huy_pct >= 9;
              return (
                <div key={doc.ma_nhan_vien} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-[15px]">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-950 dark:text-slate-50">
                        {doc.ten_bac_si}
                      </span>
                      <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-[14px] text-slate-600 dark:text-slate-400">
                        {doc.ten_khoa}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums text-[14px]">
                      <span className="text-slate-500 dark:text-slate-400">
                        {doc.so_lich_huy}/{doc.tong_lich_hen}
                      </span>
                      <span
                        className={`font-bold ${
                          isHigh
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        {doc.ty_le_huy_pct.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                      style={{
                        width: `${Math.min(100, doc.ty_le_huy_pct * 5.5)}%`,
                        transformOrigin: 'left',
                      }}
                      className={`h-full rounded-full ${
                        isHigh ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent JSONB Audit Log Preview (BR06) */}
        <section className="xl:col-span-6 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h2 className="text-lg font-display font-bold text-slate-950 dark:text-slate-50">
                Biến động Kiểm toán gần đây
              </h2>
              <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400">
                Trigger fn_ghi_audit tự động lưu cũ/mới trên don_thuoc & chi_tiet_don_thuoc
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="inline-flex items-center gap-1 text-[14px] font-bold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mở toàn bộ
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80 flex-1">
            {recent_audits.length === 0 ? (
              <div className="py-10 text-center text-[15px] text-slate-500 dark:text-slate-400">
                Chưa có bản ghi kiểm toán nào.
              </div>
            ) : (
              recent_audits.map((log) => {
                const changedEntries = Object.entries(log.data_changes.changed);
                return (
                  <div key={log.audit_log_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[14px]">
                        <span
                          className={`font-bold ${
                            log.hanh_dong === 'DELETE'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {log.hanh_dong}
                        </span>
                        <span className="text-slate-400">/</span>
                        <span className="text-slate-700 dark:text-slate-300">{log.ten_bang}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-bold text-slate-950 dark:text-slate-50">
                          {log.ma_don_thuoc}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-400 truncate">
                        <strong className="font-bold text-slate-800 dark:text-slate-200">{log.ten_nguoi_thuc_hien}</strong> ({log.ten_dang_nhap})
                        {changedEntries.length > 0 && (
                          <>
                            {' · '}
                            {changedEntries
                              .slice(0, 2)
                              .map(([k, v]) => `${k}: ${String(v.old)} → ${String(v.new)}`)
                              .join(', ')}
                          </>
                        )}
                      </p>
                    </div>
                    <span className="text-[13px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatDateTimeVi(log.thoi_diem)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Demo Callout Strip — Clean hairline, no border-l-4 */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-[14px]">
            <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              Sửa đơn đang chờ sẽ tự ghi lịch sử; đơn đã xuất sẽ bị khóa sửa.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('prescriptions')}
              className="font-bold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Thử ngay
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
