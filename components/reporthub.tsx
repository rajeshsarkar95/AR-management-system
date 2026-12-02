"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FilePen,
  FilePlus2,
  FileText,
  HardDrive,
  Info,
  Minus,
  Pencil,
  Plus,
  Search,
  SearchX,
  Send,
  Trash2,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";

import {reportApi,describeError} from "../app/reporthub/reportapis";


export const REPORT_CATEGORIES = [
  "Academic Reports",
  "Attendance Reports",
  "Financial Reports",
  "Performance Reports",
] as const;

export const REPORT_STATUSES = [
  "Published",
  "Draft",
  "Pending Review",
  "Archived",
  "Rejected",
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface TrafficPoint {
  /** Month key, "YYYY-MM" */
  month: string;
  views: number;
  downloads: number;
}

export interface Report {
  id: string;
  name: string;
  category: ReportCategory;
  author: string;
  createdAt: string;
  updatedAt: string;
  status: ReportStatus;
  views: number;
  downloads: number;
  sizeMb: number;
  description: string;
  traffic: TrafficPoint[];
}

export type ActivityType =
  | "created"
  | "published"
  | "downloaded"
  | "updated"
  | "approved"
  | "deleted";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  user: string;
  reportName: string;
  time: string;
}

export interface ReportHubProps {
  /** Optional pre-loaded reports (skips the initial API fetch). Read once, on mount. */
  initialReports?: Report[];
  /** Optional pre-loaded activity feed. Read once, on mount. */
  initialActivities?: ActivityItem[];
  /** "Today" for all date maths. Defaults to the current date. */
  referenceDate?: string;
  /** Default author for new reports. */
  currentUser?: string;
  storageQuotaGb?: number;
  /** Overrides the skeleton state. When omitted, it follows the API fetch. */
  loading?: boolean;
  className?: string;
}

type RangeKey = "all" | "7d" | "30d" | "90d" | "12m" | "custom";
type Granularity = "daily" | "weekly" | "monthly";
type SortKey =
  | "id"
  | "name"
  | "category"
  | "author"
  | "createdAt"
  | "updatedAt"
  | "status"
  | "views"
  | "downloads";

interface TableFilters {
  category: ReportCategory | "all";
  status: ReportStatus | "all";
  updatedWithin: "all" | "7" | "30" | "90";
}

interface SortState {
  key: SortKey;
  direction: "asc" | "desc";
}

interface Toast {
  id: number;
  tone: "success" | "error" | "info";
  message: string;
}

type DialogState =
  | { type: "none" }
  | { type: "view"; id: string }
  | { type: "create" }
  | { type: "edit"; id: string }
  | { type: "delete"; ids: string[] };

export type ReportDraft = Pick<
  Report,
  "name" | "category" | "author" | "status" | "description"
>;

const DAY_MS = 86_400_000;

const STATUS_STYLES: Record<
  ReportStatus,
  { badge: string; dot: string; color: string }
> = {
  Published: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    color: "#10b981",
  },
  Draft: {
    badge: "bg-slate-100 text-slate-700 ring-slate-500/20",
    dot: "bg-slate-400",
    color: "#94a3b8",
  },
  "Pending Review": {
    badge: "bg-amber-50 text-amber-800 ring-amber-600/20",
    dot: "bg-amber-500",
    color: "#f59e0b",
  },
  Archived: {
    badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
    dot: "bg-violet-500",
    color: "#8b5cf6",
  },
  Rejected: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
    color: "#f43f5e",
  },
};

const CATEGORY_COLORS: Record<ReportCategory, string> = {
  "Academic Reports": "#6366f1",
  "Attendance Reports": "#0ea5e9",
  "Financial Reports": "#10b981",
  "Performance Reports": "#f59e0b",
};

const ACTIVITY_META: Record<
  ActivityType,
  { label: string; icon: LucideIcon; style: string }
> = {
  created: { label: "created", icon: FilePlus2, style: "bg-indigo-50 text-indigo-600" },
  published: { label: "published", icon: Send, style: "bg-emerald-50 text-emerald-600" },
  downloaded: { label: "downloaded", icon: Download, style: "bg-sky-50 text-sky-600" },
  updated: { label: "updated", icon: FilePen, style: "bg-amber-50 text-amber-600" },
  approved: { label: "approved", icon: BadgeCheck, style: "bg-teal-50 text-teal-600" },
  deleted: { label: "deleted", icon: Trash2, style: "bg-rose-50 text-rose-600" },
};

const RANGE_LABELS: Record<RangeKey, string> = {
  all: "All time",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
  custom: "Custom range",
};

const DEFAULT_FILTERS: TableFilters = {
  category: "all",
  status: "all",
  updatedWithin: "all",
};

const CARD = "rounded-2xl border border-slate-200/80 bg-white shadow-sm";
const FOCUS =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1";
const INPUT = `h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 ${FOCUS}`;
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
  fontSize: 12,
};
const AXIS_TICK = { fontSize: 11, fill: "#64748b" };

/* -------------------------------------------------------------------------- */
/*                                    Utils                                   */
/* -------------------------------------------------------------------------- */

const numberFormat = new Intl.NumberFormat("en-US");
const compactFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");
const toMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (iso: string, days: number) => toIso(toMs(iso) + days * DAY_MS);
const formatDate = (iso: string) => dateFormat.format(toMs(iso));
const sum = <T,>(items: T[], pick: (item: T) => number) =>
  items.reduce((total, item) => total + pick(item), 0);

/** Month key ("YYYY-MM") offset from the month of the given date. */
function monthKey(iso: string, offset = 0) {
  const date = new Date(toMs(iso));
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1))
    .toISOString()
    .slice(0, 7);
}

const monthLabel = (key: string) => monthFormat.format(toMs(`${key}-01`));

function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

/* --------------------------------- Export --------------------------------- */

const EXPORT_HEADERS = [
  "Report ID", "Report Name", "Category", "Author", "Created Date",
  "Last Updated", "Status", "Views", "Downloads",
];

const toRow = (r: Report) => [
  r.id, r.name, r.category, r.author, r.createdAt,
  r.updatedAt, r.status, r.views, r.downloads,
];

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; 
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(reports: Report[], filename: string) {
  const lines = [EXPORT_HEADERS, ...reports.map(toRow)].map((row) =>
    row.map(csvCell).join(",")
  );
  saveBlob(
    new Blob([`\uFEFF${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" }),
    filename
  );
}

/**
 * Minimal dependency-free PDF writer (A4, built-in Courier font).
 * Latin text only. Use pdf-lib or a server renderer for full Unicode or branding.
 */
function buildPdf(lines: string[]): Blob {
  const clean = (line: string) =>
    line
      .replace(/[·–—]/g, "-")
      .replace(/[^\x20-\x7E]/g, "?")
      .replace(/([\\()])/g, "\\$1");

  const perPage = 58;
  const pages: string[][] = [];
  for (let i = 0; i < Math.max(lines.length, 1); i += perPage) {
    pages.push(lines.slice(i, i + perPage));
  }

  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>",
  ];
  pages.forEach((page, i) => {
    const stream = `BT /F1 8 Tf 12 TL 36 806 Td ${page.map((l) => `(${clean(l)}) Tj T*`).join(" ")} ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

function exportPdf(reports: Report[], filename: string) {
  const fit = (value: string | number, width: number) =>
    String(value).slice(0, width).padEnd(width);
  const row = (c: Array<string | number>) =>
    [fit(c[0], 9), fit(c[1], 40), fit(c[2], 14), fit(c[6], 14), fit(c[7], 7), fit(c[8], 7)].join(" ");
  const header = row(EXPORT_HEADERS.map((h) => h.replace("Report ID", "ID").replace("Downloads", "Dl")));
  saveBlob(
    buildPdf([
      `ReportHub export - ${reports.length} report(s)`,
      "",
      header,
      "-".repeat(header.length),
      ...reports.map((r) => row(toRow({ ...r, category: r.category.replace(" Reports", "") as ReportCategory }))),
    ]),
    filename
  );
}

function downloadReportFile(r: Report) {
  saveBlob(
    buildPdf([
      r.name, "",
      `ID:           ${r.id}`,
      `Category:     ${r.category}`,
      `Author:       ${r.author}`,
      `Status:       ${r.status}`,
      `Created:      ${formatDate(r.createdAt)}`,
      `Last updated: ${formatDate(r.updatedAt)}`,
      "",
      ...(r.description.match(/.{1,90}(\s|$)|\S+?(\s|$)/g) ?? []),
    ]),
    `${r.id}.pdf`
  );
}

/* -------------------------------------------------------------------------- */
/*                                UI primitives                               */
/* -------------------------------------------------------------------------- */

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500",
  secondary: "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-500",
  ghost: "text-slate-600 hover:bg-slate-100",
};

function Button({
  variant = "secondary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
        BUTTON_VARIANTS[variant],
        FOCUS,
        className
      )}
    />
  );
}

function IconButton({
  label,
  icon: Icon,
  onClick,
  danger,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx(
        "inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition md:h-8 md:w-8",
        danger ? "hover:bg-rose-50 hover:text-rose-600" : "hover:bg-slate-100 hover:text-slate-900",
        FOCUS
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cx("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cx(INPUT, "cursor-pointer appearance-none pr-9")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" aria-hidden />
    </div>
  );
}

function SearchInput({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cx("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden />
      <input
        type="search"
        aria-label="Search reports"
        placeholder="Search reports..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(INPUT, "pl-9")}
      />
    </div>
  );
}

function ExportMenu({
  label,
  disabled,
  onExport,
}: {
  label: string;
  disabled?: boolean;
  onExport: (format: "csv" | "pdf") => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
      } else if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button className="w-full" disabled={disabled} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Download className="h-4 w-4" aria-hidden />
        {label}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden />
      </Button>
      {open && (
        <div className="absolute left-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg sm:left-auto sm:right-0">
          {(["csv", "pdf"] as const).map((format) => (
            <button
              key={format}
              type="button"
              onClick={() => {
                onExport(format);
                setOpen(false);
              }}
              className={cx("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100", FOCUS)}
            >
              <FileText className="h-4 w-4 text-slate-400" aria-hidden />
              Export as {format.toUpperCase()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Native <dialog>: focus trapping, Escape and focus restore come from the browser. */
function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
          <IconButton label="Close dialog" icon={X} onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

function StatusBadge({ status }: { status: ReportStatus }) {
  const style = STATUS_STYLES[status];
  if (!style) {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-500/20">
        {String(status)}
      </span>
    );
  }
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", style.badge)}>
      <span className={cx("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden />
      {status}
    </span>
  );
}

function Panel({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx(CARD, "min-w-0 p-4 sm:p-5", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-[12rem] flex-col items-center justify-center px-4 py-8 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3">
        <SearchX className="h-5 w-5 text-slate-400" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function DashboardSkeleton() {
  const block = "animate-pulse rounded-2xl bg-slate-200/70";
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={cx(block, "h-36")} />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={cx(block, "h-80 lg:col-span-2")} />
        <div className={cx(block, "h-80")} />
      </div>
      <div className={cx(block, "h-96")} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Metrics and charts                            */
/* -------------------------------------------------------------------------- */

interface Metric {
  label: string;
  icon: LucideIcon;
  accent: string;
  color: string;
  value: number;
  current: number;
  previous: number;
  comparison: string;
  series: number[];
}

function MetricCard({ metric }: { metric: Metric }) {
  const change = percentChange(metric.current, metric.previous);
  const Trend = change === null || change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
  const Icon = metric.icon;

  return (
    <article className={cx(CARD, "p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md")}>
      <div className="flex items-center gap-3">
        <span className={cx("rounded-xl p-2", metric.accent)}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <h3 className="text-sm font-medium text-slate-600">{metric.label}</h3>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
          {numberFormat.format(metric.value)}
        </p>
        <div className="h-12 w-28 shrink-0" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={metric.series.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 2, bottom: 4, left: 2 }}>
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Line type="monotone" dataKey="v" stroke={metric.color} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span
          className={cx(
            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold",
            change === null || change > 0 ? "bg-emerald-50 text-emerald-700"
              : change < 0 ? "bg-rose-50 text-rose-700"
              : "bg-slate-100 text-slate-600"
          )}
        >
          <Trend className="h-3 w-3" aria-hidden />
          {change === null ? "New" : `${change > 0 ? "+" : ""}${change.toFixed(1)}%`}
        </span>
        <span className="text-slate-500">{metric.comparison}</span>
      </div>
    </article>
  );
}

function buildActivitySeries(reports: Report[], granularity: Granularity, today: string) {
  const buckets =
    granularity === "monthly"
      ? Array.from({ length: 12 }, (_, i) => {
          const key = monthKey(today, i - 11);
          return { label: monthLabel(key), from: `${key}-01`, to: `${key}-31` };
        })
      : Array.from({ length: granularity === "daily" ? 30 : 12 }, (_, i) => {
          const size = granularity === "daily" ? 1 : 7;
          const count = granularity === "daily" ? 30 : 12;
          const to = addDays(today, -(count - 1 - i) * size);
          const from = addDays(to, 1 - size);
          return { label: shortDateFormat.format(toMs(from)), from, to };
        });

  return buckets.map(({ label, from, to }) => ({
    label,
    Reports: reports.filter((r) => r.createdAt >= from && r.createdAt <= to).length,
  }));
}

function ActivityChart({ reports, today }: { reports: Report[]; today: string }) {
  const [granularity, setGranularity] = useState<Granularity>("weekly");
  const gradientId = `activity-${useId().replace(/:/g, "")}`;
  const data = useMemo(
    () => buildActivitySeries(reports, granularity, today),
    [reports, granularity, today]
  );
  const subtitle = { daily: "Last 30 days", weekly: "Last 12 weeks", monthly: "Last 12 months" }[granularity];

  return (
    <Panel
      title="Reports Activity"
      subtitle={`Reports generated · ${subtitle}`}
      className="lg:col-span-2"
      action={
        <div className="flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Chart interval">
          {(["daily", "weekly", "monthly"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={granularity === option}
              onClick={() => setGranularity(option)}
              className={cx(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition",
                granularity === option ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900",
                FOCUS
              )}
            >
              {option}
            </button>
          ))}
        </div>
      }
    >
      {data.some((d) => d.Reports > 0) ? (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="Reports" stroke="#6366f1" strokeWidth={2.5} fill={`url(#${gradientId})`} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No activity" description="No reports were created in this period." />
      )}
    </Panel>
  );
}

function DistributionChart({
  reports,
  onSelect,
}: {
  reports: Report[];
  onSelect: (status: ReportStatus) => void;
}) {
  const [active, setActive] = useState<ReportStatus | null>(null);
  const total = reports.length;
  const counts = REPORT_STATUSES.map((status) => ({
    name: status,
    value: reports.filter((r) => r.status === status).length,
  }));
  const data = counts.map((c) => ({
    ...c,
    fill: STATUS_STYLES[c.name].color,
    fillOpacity: active && active !== c.name ? 0.3 : 1,
  }));
  const focused = counts.find((c) => c.name === active);
  const share = (value: number) => (total ? ((value / total) * 100).toFixed(1) : "0.0");

  return (
    <Panel title="Reports Distribution" subtitle="By status · select one to filter the table">
      {total === 0 ? (
        <EmptyState title="Nothing to show" description="No reports in this date range." />
      ) : (
        <>
          <div className="relative h-44">
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums">
                {numberFormat.format(focused?.value ?? total)}
              </span>
              <span className="text-xs text-slate-500">
                {focused ? `${share(focused.value)}%` : "Total reports"}
              </span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                  className="cursor-pointer outline-none"
                  onMouseEnter={(_, index) => setActive(counts[index].name)}
                  onMouseLeave={() => setActive(null)}
                  onClick={(_, index) => onSelect(counts[index].name)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-0.5">
            {counts.map((c) => (
              <li key={c.name}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(c.name)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(c.name)}
                  onBlur={() => setActive(null)}
                  onClick={() => onSelect(c.name)}
                  className={cx("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-slate-50", FOCUS)}
                >
                  <span className={cx("h-2 w-2 rounded-full", STATUS_STYLES[c.name].dot)} aria-hidden />
                  <span className="text-slate-600">{c.name}</span>
                  <span className="ml-auto font-medium tabular-nums">{c.value}</span>
                  <span className="w-14 text-right text-xs tabular-nums text-slate-400">{share(c.value)}%</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

function PerformanceChart({ reports, today }: { reports: Report[]; today: string }) {
  const data = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const key = monthKey(today, i - 5);
        const points = reports.flatMap((r) => r.traffic.filter((t) => t.month === key));
        return {
          month: monthLabel(key),
          Views: sum(points, (p) => p.views),
          Downloads: sum(points, (p) => p.downloads),
        };
      }),
    [reports, today]
  );

  return (
    <Panel title="Report Performance" subtitle="Views vs downloads · last 6 months">
      {data.some((d) => d.Views + d.Downloads > 0) ? (
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barGap={4}>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => compactFormat.format(v)} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#f8fafc" }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Views" fill="#6366f1" radius={[5, 5, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Downloads" fill="#38bdf8" radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState title="No traffic yet" description="Views and downloads will appear here." />
      )}
    </Panel>
  );
}

function CategoryChart({
  reports,
  onSelect,
}: {
  reports: Report[];
  onSelect: (category: ReportCategory) => void;
}) {
  const data = REPORT_CATEGORIES.map((category) => ({
    category,
    name: category.replace(" Reports", ""),
    Reports: reports.filter((r) => r.category === category).length,
    fill: CATEGORY_COLORS[category],
  })).sort((a, b) => b.Reports - a.Reports);

  return (
    <Panel title="Category Analytics" subtitle="Reports per category · select a legend item to filter">
      {reports.length === 0 ? (
        <EmptyState title="Nothing to show" description="No reports in this date range." />
      ) : (
        <>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={82} interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#f8fafc" }} />
                <Bar dataKey="Reports" radius={[0, 5, 5, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.map((d) => (
              <button
                key={d.category}
                type="button"
                onClick={() => onSelect(d.category)}
                className={cx("inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition hover:bg-slate-50", FOCUS)}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.fill }} aria-hidden />
                {d.name}
                <span className="font-semibold text-slate-900">{d.Reports}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Reports table                               */
/* -------------------------------------------------------------------------- */

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: "id", label: "Report ID" },
  { key: "name", label: "Report Name" },
  { key: "category", label: "Category" },
  { key: "author", label: "Author" },
  { key: "createdAt", label: "Created Date" },
  { key: "updatedAt", label: "Last Updated" },
  { key: "status", label: "Status" },
  { key: "views", label: "Views", numeric: true },
  { key: "downloads", label: "Downloads", numeric: true },
];

interface RowHandlers {
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDownload: (id: string) => void;
  onDelete: (ids: string[]) => void;
}

function RowActions({ report, onView, onEdit, onDownload, onDelete }: RowHandlers & { report: Report }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconButton label={`View ${report.id}`} icon={Eye} onClick={() => onView(report.id)} />
      <IconButton label={`Edit ${report.id}`} icon={Pencil} onClick={() => onEdit(report.id)} />
      <IconButton label={`Download ${report.id}`} icon={Download} onClick={() => onDownload(report.id)} />
      <IconButton label={`Delete ${report.id}`} icon={Trash2} danger onClick={() => onDelete([report.id])} />
    </div>
  );
}

function ReportsTable({
  rows,
  selected,
  sort,
  onSort,
  onToggle,
  onTogglePage,
  ...handlers
}: RowHandlers & {
  rows: Report[];
  selected: Set<string>;
  sort: SortState;
  onSort: (key: SortKey) => void;
  onToggle: (id: string) => void;
  onTogglePage: () => void;
}) {
  const selectedOnPage = rows.filter((r) => selected.has(r.id)).length;
  const allSelected = rows.length > 0 && selectedOnPage === rows.length;
  const checkbox = "h-4 w-4 cursor-pointer rounded border-slate-300 accent-indigo-600";

  return (
    <>
      {/* Tablet & desktop */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead className="border-y border-slate-200 bg-slate-50/80 text-xs text-slate-500">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all reports on this page"
                  className={checkbox}
                  checked={allSelected}
                  ref={(node) => {
                    if (node) node.indeterminate = selectedOnPage > 0 && !allSelected;
                  }}
                  onChange={onTogglePage}
                />
              </th>
              {COLUMNS.map((column) => {
                const active = sort.key === column.key;
                const SortIcon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={column.key}
                    aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                    className={cx("whitespace-nowrap px-3 py-3 font-medium", column.numeric && "text-right")}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(column.key)}
                      className={cx("inline-flex items-center gap-1 rounded hover:text-slate-900", active && "text-slate-900", FOCUS)}
                    >
                      {column.label}
                      <SortIcon className={cx("h-3 w-3", !active && "opacity-40")} aria-hidden />
                    </button>
                  </th>
                );
              })}
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className={cx("transition-colors", selected.has(r.id) ? "bg-indigo-50/60" : "hover:bg-slate-50")}>
                <td className="px-4 py-3">
                  <input type="checkbox" aria-label={`Select ${r.id}`} className={checkbox} checked={selected.has(r.id)} onChange={() => onToggle(r.id)} />
                </td>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-500">{r.id}</td>
                <td className="max-w-[260px] px-3 py-3">
                  <button type="button" title={r.name} onClick={() => handlers.onView(r.id)} className={cx("block max-w-full truncate rounded font-medium text-slate-900 hover:text-indigo-600", FOCUS)}>
                    {r.name}
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{r.category.replace(" Reports", "")}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{r.author}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDate(r.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatDate(r.updatedAt)}</td>
                <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-3 py-3 text-right tabular-nums">{numberFormat.format(r.views)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{numberFormat.format(r.downloads)}</td>
                <td className="px-4 py-3"><RowActions report={r} {...handlers} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 px-4 pb-4 md:hidden">
        <div className="flex items-center gap-2">
          <label className="flex h-10 items-center gap-2 pr-2 text-sm text-slate-600">
            <input type="checkbox" className={checkbox} checked={allSelected} onChange={onTogglePage} />
            Page
          </label>
          <Select
            label="Sort by"
            className="flex-1"
            value={sort.key}
            options={COLUMNS.map((c) => ({ value: c.key, label: `Sort: ${c.label}` }))}
            onChange={(key) => onSort(key)}
          />
          <Button aria-label="Reverse sort direction" onClick={() => onSort(sort.key)}>
            {sort.direction === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
          </Button>
        </div>
        {rows.map((r) => (
          <article key={r.id} className={cx("rounded-xl border p-3", selected.has(r.id) ? "border-indigo-300 bg-indigo-50/50" : "border-slate-200")}>
            <div className="flex items-start gap-3">
              <input type="checkbox" aria-label={`Select ${r.id}`} className={cx(checkbox, "mt-1")} checked={selected.has(r.id)} onChange={() => onToggle(r.id)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{r.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{r.id} · {r.category}</p>
                <p className="mt-0.5 text-xs text-slate-500">{r.author}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={r.status} />
              <p className="text-xs text-slate-500">
                {numberFormat.format(r.views)} views · {numberFormat.format(r.downloads)} downloads
              </p>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Created {formatDate(r.createdAt)} · Updated {formatDate(r.updatedAt)}
            </p>
            <div className="mt-2 border-t border-slate-100 pt-2">
              <RowActions report={r} {...handlers} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Side widgets                                */
/* -------------------------------------------------------------------------- */

function ReportList({
  title,
  subtitle,
  reports,
  metric,
  onView,
}: {
  title: string;
  subtitle: string;
  reports: Report[];
  metric: (report: Report) => string;
  onView: (id: string) => void;
}) {
  return (
    <Panel title={title} subtitle={subtitle}>
      {reports.length === 0 ? (
        <EmptyState title="Nothing here yet" description="Reports will appear as they are used." />
      ) : (
        <ol className="space-y-1">
          {reports.map((r, i) => (
            <li key={r.id}>
              <button type="button" onClick={() => onView(r.id)} className={cx("flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-slate-50", FOCUS)}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-500">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">{r.name}</span>
                  <span className="block truncate text-xs text-slate-500">{r.author}</span>
                </span>
                <span className="shrink-0 text-xs font-medium tabular-nums text-slate-600">{metric(r)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <Panel title="Recent Activity" subtitle="Latest changes across your workspace">
      {items.length === 0 ? (
        <EmptyState title="No activity yet" description="Actions on reports will show up here." />
      ) : (
        <ul className="max-h-96 space-y-4 overflow-y-auto pr-1">
          {items.slice(0, 20).map((item) => {
            const meta = ACTIVITY_META[item.type];
            const Icon = meta.icon;
            return (
              <li key={item.id} className="flex gap-3">
                <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", meta.style)}>
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 text-sm">
                  <p className="text-slate-600">
                    <span className="font-medium text-slate-900">{item.user}</span> {meta.label}{" "}
                    <span className="font-medium text-slate-800">{item.reportName}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3" aria-hidden />
                    {item.time}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function StorageStats({ reports, quotaGb }: { reports: Report[]; quotaGb: number }) {
  const usedGb = sum(reports, (r) => r.sizeMb) / 1024;
  const percent = quotaGb > 0 ? (usedGb / quotaGb) * 100 : 0;
  const top = REPORT_CATEGORIES.map((category) => ({
    category,
    gb: sum(reports.filter((r) => r.category === category), (r) => r.sizeMb) / 1024,
  }))
    .sort((a, b) => b.gb - a.gb)
    .slice(0, 5);

  return (
    <Panel title="Report Storage" subtitle="All reports, regardless of date range" action={<HardDrive className="h-4 w-4 text-slate-400" aria-hidden />}>
      <p className="text-2xl font-semibold tabular-nums">
        {usedGb.toFixed(2)} GB <span className="text-sm font-normal text-slate-500">of {quotaGb} GB</span>
      </p>
      <div role="progressbar" aria-label="Storage used" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={cx("h-full rounded-full transition-all duration-500", percent > 85 ? "bg-rose-500" : "bg-indigo-500")} style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {percent.toFixed(1)}% used · {reports.length} files · avg {reports.length ? ((usedGb * 1024) / reports.length).toFixed(1) : "0"} MB
      </p>
      <ul className="mt-5 space-y-3">
        {top.map(({ category, gb }) => (
          <li key={category}>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">{category}</span>
              <span className="tabular-nums text-slate-500">{(gb * 1024).toFixed(0)} MB</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${top[0].gb ? (gb / top[0].gb) * 100 : 0}%`, backgroundColor: CATEGORY_COLORS[category] }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Dialogs                                  */
/* -------------------------------------------------------------------------- */

function ReportForm({
  initial,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  initial: ReportDraft;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (draft: ReportDraft) => void | Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const errors = {
    name: draft.name.trim() ? "" : "Enter a report name.",
    author: draft.author.trim() ? "" : "Enter an author.",
  };
  const set = <K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.name || errors.author || busy) return;
    setBusy(true);
    try {
      await onSubmit({ ...draft, name: draft.name.trim(), author: draft.author.trim() });
    } finally {
      setBusy(false);
    }
  };

  const label = "block text-sm font-medium text-slate-700";
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {(["name", "author"] as const).map((field) => (
        <label key={field} className={label}>
          {field === "name" ? "Report name" : "Author"}
          <input
            className={cx(INPUT, "mt-1.5", submitted && errors[field] && "border-rose-400")}
            value={draft[field]}
            maxLength={120}
            aria-invalid={submitted && !!errors[field]}
            onChange={(e) => set(field, e.target.value)}
          />
          {submitted && errors[field] && <span className="mt-1 block text-xs text-rose-600">{errors[field]}</span>}
        </label>
      ))}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={label}>
          Category
          <Select label="Category" className="mt-1.5" value={draft.category} options={REPORT_CATEGORIES.map((c) => ({ value: c, label: c }))} onChange={(v) => set("category", v)} />
        </div>
        <div className={label}>
          Status
          <Select label="Status" className="mt-1.5" value={draft.status} options={REPORT_STATUSES.map((s) => ({ value: s, label: s }))} onChange={(v) => set("status", v)} />
        </div>
      </div>
      <label className={label}>
        Description
        <textarea className={cx(INPUT, "mt-1.5 h-24 py-2")} value={draft.description} maxLength={500} onChange={(e) => set("description", e.target.value)} />
      </label>
      <div className="flex justify-end gap-2 pt-1">
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function Toaster({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  const icons = { success: CheckCircle2, error: XCircle, info: Info };
  const colors = { success: "text-emerald-500", error: "text-rose-500", info: "text-sky-500" };
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {toasts.map((toast) => {
        const Icon = icons[toast.tone];
        return (
          <div key={toast.id} className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
            <Icon className={cx("h-5 w-5 shrink-0", colors[toast.tone])} aria-hidden />
            <p className="flex-1 text-sm text-slate-700">{toast.message}</p>
            <IconButton label="Dismiss notification" icon={X} onClick={() => onDismiss(toast.id)} />
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Main component                               */
/* -------------------------------------------------------------------------- */

export default function ReportHub({
  initialReports,
  initialActivities,
  referenceDate = new Date().toISOString().slice(0, 10),
  currentUser = "Admin",
  storageQuotaGb = 10,
  loading,
  className,
}: ReportHubProps) {
  const [reports, setReports] = useState<Report[]>(initialReports ?? []);
  const [activities, setActivities] = useState<ActivityItem[]>(initialActivities ?? []);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [fetching, setFetching] = useState(!initialReports);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [range, setRange] = useState<RangeKey>("all");
  const [custom, setCustom] = useState({ from: addDays(referenceDate, -59), to: referenceDate });
  const [filters, setFilters] = useState<TableFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState>({ key: "createdAt", direction: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<DialogState>({ type: "none" });
  const [toasts, setToasts] = useState<Toast[]>([]);

  const sequence = useRef(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const tableRef = useRef<HTMLElement>(null);
  const isLoading = loading ?? fetching;

  const load = useCallback(async () => {
    setFetching(true);
    setLoadError(null);
    try {
      const [rows, feed] = await Promise.all([
        reportApi.list(),
        reportApi.activities().catch(() => [] as ActivityItem[]),
      ]);
      setReports(rows);
      setActivities(feed);
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (!initialReports) void load();
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, [load, initialReports]);

  /* ------------------------------ Derived data ---------------------------- */

  const rangeBounds = useMemo(() => {
    if (range === "all") return { from: "", to: "" };
    if (range === "custom") return custom;
    const days = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 }[range];
    return { from: addDays(referenceDate, 1 - days), to: referenceDate };
  }, [range, custom, referenceDate]);

  const scoped = useMemo(
    () =>
      reports.filter(
        (r) =>
          (!rangeBounds.from || r.createdAt >= rangeBounds.from) &&
          (!rangeBounds.to || r.createdAt <= rangeBounds.to)
      ),
    [reports, rangeBounds]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const updatedFrom =
      filters.updatedWithin === "all" ? "" : addDays(referenceDate, 1 - Number(filters.updatedWithin));
    const direction = sort.direction === "asc" ? 1 : -1;

    return scoped
      .filter(
        (r) =>
          (filters.category === "all" || r.category === filters.category) &&
          (filters.status === "all" || r.status === filters.status) &&
          (!updatedFrom || r.updatedAt >= updatedFrom) &&
          (!needle ||
            [r.id, r.name, r.author, r.category, r.status].some((v) => String(v).toLowerCase().includes(needle)))
      )
      .sort((a, b) => {
        const x = a[sort.key];
        const y = b[sort.key];
        const result =
          typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y), "en", { numeric: true });
        return result * direction || b.id.localeCompare(a.id, "en", { numeric: true });
      });
  }, [scoped, query, filters, sort, referenceDate]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  // Bulk actions only touch selected reports that are visible under the active filters.
  const selectedReports = filtered.filter((r) => selected.has(r.id));

  const metrics = useMemo<Metric[]>(() => {
    const thisMonth = monthKey(referenceDate);
    const lastMonth = monthKey(referenceDate, -1);
    const months = Array.from({ length: 8 }, (_, i) => monthKey(referenceDate, i - 7));
    const lastName = monthLabel(lastMonth);

    // Running totals by creation month (uses each report's present status).
    const countMetric = (
      label: string, icon: LucideIcon, accent: string, color: string, status?: ReportStatus
    ): Metric => {
      const match = (r: Report) => !status || r.status === status;
      const series = months.map((m) => reports.filter((r) => match(r) && r.createdAt.slice(0, 7) <= m).length);
      const current = series[series.length - 1];
      const previous = series[series.length - 2];
      return {
        label, icon, accent, color, series, current, previous,
        value: scoped.filter(match).length,
        comparison: `vs ${numberFormat.format(previous)} at end of ${lastName}`,
      };
    };

    const viewsIn = (m: string) =>
      sum(reports, (r) => sum(r.traffic.filter((t) => t.month === m), (t) => t.views));
    const createdIn = (m: string) => reports.filter((r) => r.createdAt.slice(0, 7) === m).length;

    return [
      countMetric("Total Reports", FileText, "bg-indigo-50 text-indigo-600", "#6366f1"),
      countMetric("Published Reports", CheckCircle2, "bg-emerald-50 text-emerald-600", "#10b981", "Published"),
      countMetric("Pending Reports", Clock, "bg-amber-50 text-amber-600", "#f59e0b", "Pending Review"),
      countMetric("Draft Reports", FilePen, "bg-slate-100 text-slate-600", "#64748b", "Draft"),
      {
        label: "Total Views", icon: Eye, accent: "bg-sky-50 text-sky-600", color: "#0ea5e9",
        value: sum(scoped, (r) => r.views),
        current: viewsIn(thisMonth),
        previous: viewsIn(lastMonth),
        comparison: `monthly views: ${compactFormat.format(viewsIn(thisMonth))} vs ${compactFormat.format(viewsIn(lastMonth))} in ${lastName}`,
        series: months.map(viewsIn),
      },
      {
        label: "Generated This Month", icon: CalendarPlus, accent: "bg-violet-50 text-violet-600", color: "#8b5cf6",
        value: createdIn(thisMonth),
        current: createdIn(thisMonth),
        previous: createdIn(lastMonth),
        comparison: `vs ${createdIn(lastMonth)} in ${lastName}`,
        series: months.map(createdIn),
      },
    ];
  }, [reports, scoped, referenceDate]);

  const recentlyViewed = recentIds
    .map((id) => reports.find((r) => r.id === id))
    .filter((r): r is Report => Boolean(r));
  const mostDownloaded = [...scoped].sort((a, b) => b.downloads - a.downloads).slice(0, 5);
  const conversion = (r: Report) => (r.views ? r.downloads / r.views : 0);
  const topPerforming = scoped
    .filter((r) => r.status === "Published" && r.views >= 100)
    .sort((a, b) => conversion(b) - conversion(a))
    .slice(0, 5);

  /* -------------------------------- Actions ------------------------------- */

  const dismissToast = useCallback(
    (id: number) => setToasts((list) => list.filter((t) => t.id !== id)),
    []
  );

  const notify = (message: string, tone: Toast["tone"] = "success") => {
    const id = ++sequence.current;
    setToasts((list) => [...list.slice(-2), { id, tone, message }]);
    timers.current.push(setTimeout(() => dismissToast(id), 4000));
  };

  // The backend records activity, so the feed is refetched after each change.
  const refreshActivities = () =>
    reportApi.activities().then(setActivities).catch(() => undefined);

  /** Optimistic +1 on views or downloads, including this month's history. */
  const track = (id: string, field: "views" | "downloads") => {
    const month = monthKey(referenceDate);
    setReports((list) =>
      list.map((r) => {
        if (r.id !== id) return r;
        const exists = r.traffic.some((t) => t.month === month);
        const traffic = exists ? r.traffic : [...r.traffic, { month, views: 0, downloads: 0 }];
        return {
          ...r,
          [field]: r[field] + 1,
          traffic: traffic.map((t) => (t.month === month ? { ...t, [field]: t[field] + 1 } : t)),
        };
      })
    );
  };

  /** Replaces the optimistic counters with the server's, when it returns them. */
  const syncCounters = (id: string, counters: { views?: number; downloads?: number } | null) => {
    if (counters) setReports((list) => list.map((r) => (r.id === id ? { ...r, ...counters } : r)));
  };

  const viewReport = (id: string) => {
    track(id, "views");
    setRecentIds((ids) => [id, ...ids.filter((x) => x !== id)].slice(0, 5));
    setDialog({ type: "view", id });
    reportApi.view(id).then((c) => syncCounters(id, c)).catch(() => undefined);
  };

  const downloadReport = (id: string) => {
    const report = reports.find((r) => r.id === id);
    if (!report) return;
    try {
      downloadReportFile(report);
    } catch {
      notify("Download failed. Please try again.", "error");
      return;
    }
    track(id, "downloads");
    notify(`${report.id} downloaded.`);
    reportApi
      .download(id)
      .then((c) => syncCounters(id, c))
      .then(refreshActivities)
      .catch(() => undefined);
  };

  const exportReports = (list: Report[], format: "csv" | "pdf") => {
    if (!list.length) return notify("There are no reports to export.", "info");
    try {
      const filename = `reporthub-${referenceDate}.${format}`;
      if (format === "csv") exportCsv(list, filename);
      else exportPdf(list, filename);
      notify(`Exported ${list.length} report(s) as ${format.toUpperCase()}.`);
    } catch {
      notify("Export failed. Please try again.", "error");
    }
  };

  const createReport = async (draft: ReportDraft) => {
    try {
      const report = await reportApi.create(draft);
      setReports((list) => [...list, report]);
      // Reset filters so the new report is visible at the top of the table.
      setQuery("");
      setRange("all");
      setFilters(DEFAULT_FILTERS);
      setSort({ key: "createdAt", direction: "desc" });
      setPage(1);
      setDialog({ type: "none" });
      notify("Report created.");
      void refreshActivities();
    } catch (error) {
      notify(describeError(error), "error");
    }
  };

  const updateReport = async (id: string, draft: ReportDraft) => {
    try {
      const saved = await reportApi.update(id, draft);
      setReports((list) =>
        list.map((r) =>
          r.id === id
            ? { ...r, ...draft, updatedAt: saved.updatedAt, traffic: saved.traffic.length ? saved.traffic : r.traffic }
            : r
        )
      );
      setDialog({ type: "none" });
      notify("Changes saved.");
      void refreshActivities();
    } catch (error) {
      notify(describeError(error), "error");
    }
  };

  const deleteReports = async (ids: string[]) => {
    try {
      if (ids.length === 1) await reportApi.remove(ids[0]);
      else await reportApi.removeMany(ids);
      const doomed = new Set(ids);
      setReports((list) => list.filter((r) => !doomed.has(r.id)));
      setSelected((current) => new Set([...Array.from(current)].filter((id) => !doomed.has(id))));
      setRecentIds((list) => list.filter((id) => !doomed.has(id)));
      setDialog({ type: "none" });
      notify(`Deleted ${ids.length} report(s).`);
      void refreshActivities();
    } catch (error) {
      notify(describeError(error), "error");
    }
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const changeFilters = (patch: Partial<TableFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const drillDown = (patch: Partial<TableFilters>) => {
    changeFilters(patch);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setRange("all");
    changeQuery("");
  };

  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, direction: s.key === key && s.direction === "asc" ? "desc" : "asc" }));
    setPage(1);
  };

  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const togglePage = () =>
    setSelected((current) => {
      const next = new Set(current);
      const all = pageRows.every((r) => next.has(r.id));
      pageRows.forEach((r) => (all ? next.delete(r.id) : next.add(r.id)));
      return next;
    });

  const rowHandlers: RowHandlers = {
    onView: viewReport,
    onEdit: (id) => setDialog({ type: "edit", id }),
    onDownload: downloadReport,
    onDelete: (ids) => setDialog({ type: "delete", ids }),
  };

  const quickFilters: Array<{ label: string; patch: Partial<TableFilters> }> = [
    { label: "All reports", patch: {} },
    { label: "Published", patch: { status: "Published" } },
    { label: "Pending review", patch: { status: "Pending Review" } },
    { label: "Drafts", patch: { status: "Draft" } },
    { label: "Rejected", patch: { status: "Rejected" } },
    { label: "Updated this week", patch: { updatedWithin: "7" } },
  ];

  const activeReport =
    dialog.type === "view" || dialog.type === "edit"
      ? reports.find((r) => r.id === dialog.id)
      : undefined;
  const closeDialog = () => setDialog({ type: "none" });
  const dateInput = cx(INPUT, "min-w-0 flex-1 sm:w-40 sm:flex-none");

  /* --------------------------------- Render ------------------------------- */

  return (
    <AppLayout title={""}>
      <div className={cx("w-full space-y-5 bg-slate-50 p-4 text-slate-900 antialiased sm:p-6", className)}>
        {/* Header */}
        <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 p-3 text-white shadow-sm">
              <BarChart3 className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">ReportHub</h1>
              <p className="text-sm text-slate-500">Manage, analyze, and monitor all your reports in one place.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <SearchInput value={query} onChange={changeQuery} className="col-span-2 sm:w-64" />
            <div className="relative col-span-2 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <Select
                label="Date range (by created date)"
                className="flex-1 sm:w-44"
                value={range}
                options={(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => ({ value: k, label: RANGE_LABELS[k] }))}
                onChange={(v) => {
                  setRange(v);
                  setPage(1);
                }}
              />
            </div>
            <ExportMenu label="Export Reports" disabled={isLoading || !!loadError} onExport={(f) => exportReports(filtered, f)} />
            <Button variant="primary" disabled={isLoading || !!loadError} onClick={() => setDialog({ type: "create" })}>
              <Plus className="h-4 w-4" aria-hidden />
              <span className="sm:hidden">New Report</span>
              <span className="hidden sm:inline">Create New Report</span>
            </Button>
          </div>
        </header>

        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 xl:justify-end">
            <input type="date" aria-label="From date" className={dateInput} value={custom.from} max={custom.to || undefined} onChange={(e) => { setCustom((c) => ({ ...c, from: e.target.value })); setPage(1); }} />
            <span>to</span>
            <input type="date" aria-label="To date" className={dateInput} value={custom.to} min={custom.from || undefined} onChange={(e) => { setCustom((c) => ({ ...c, to: e.target.value })); setPage(1); }} />
          </div>
        )}

        {isLoading ? (
          <DashboardSkeleton />
        ) : loadError ? (
          <div className={CARD}>
            <EmptyState
              title="Couldn't load reports"
              description={loadError}
              action={<Button variant="primary" onClick={() => void load()}>Try again</Button>}
            />
          </div>
        ) : (
          <>
            {/* Overview */}
            <section aria-label="Analytics overview">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Totals follow the date range ({RANGE_LABELS[range].toLowerCase()}); “Generated This Month” and all trends always compare calendar months.
              </p>
            </section>

            {/* Charts */}
            <div className="grid gap-4 lg:grid-cols-3">
              <ActivityChart reports={scoped} today={referenceDate} />
              <DistributionChart reports={scoped} onSelect={(status) => drillDown({ status })} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <PerformanceChart reports={scoped} today={referenceDate} />
              <CategoryChart reports={scoped} onSelect={(category) => drillDown({ category })} />
            </div>

            {/* All reports */}
            <section ref={tableRef} className={cx(CARD, "scroll-mt-4 overflow-hidden")}>
              <div className="space-y-3 p-4 sm:p-5">
                <div>
                  <h2 className="text-base font-semibold">All Reports</h2>
                  <p className="text-xs text-slate-500">{numberFormat.format(filtered.length)} matching report(s)</p>
                </div>
                <div className="flex gap-2 overflow-x-auto p-1" role="group" aria-label="Quick filters">
                  {quickFilters.map(({ label, patch }) => {
                    const target = { ...DEFAULT_FILTERS, ...patch, category: filters.category };
                    const active = filters.status === target.status && filters.updatedWithin === target.updatedWithin;
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => changeFilters(target)}
                        className={cx(
                          "h-9 shrink-0 rounded-full border px-3.5 text-xs font-medium transition",
                          active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                          FOCUS
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(3,12rem)_auto]">
                  <SearchInput value={query} onChange={changeQuery} />
                  <Select
                    label="Filter by category"
                    value={filters.category}
                    options={[{ value: "all" as const, label: "All categories" }, ...REPORT_CATEGORIES.map((c) => ({ value: c, label: c }))]}
                    onChange={(category) => changeFilters({ category })}
                  />
                  <Select
                    label="Filter by status"
                    value={filters.status}
                    options={[{ value: "all" as const, label: "All statuses" }, ...REPORT_STATUSES.map((s) => ({ value: s, label: s }))]}
                    onChange={(status) => changeFilters({ status })}
                  />
                  <Select
                    label="Filter by last updated date"
                    value={filters.updatedWithin}
                    options={[
                      { value: "all", label: "Updated: any time" },
                      { value: "7", label: "Updated: last 7 days" },
                      { value: "30", label: "Updated: last 30 days" },
                      { value: "90", label: "Updated: last 90 days" },
                    ]}
                    onChange={(updatedWithin) => changeFilters({ updatedWithin })}
                  />
                  <Button variant="ghost" onClick={resetFilters}>Reset</Button>
                </div>
                {selectedReports.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 p-2 pl-3">
                    <p className="mr-auto text-sm font-medium text-indigo-900">{selectedReports.length} selected</p>
                    {selectedReports.length < filtered.length && (
                      <Button variant="ghost" onClick={() => setSelected(new Set(filtered.map((r) => r.id)))}>
                        Select all {filtered.length}
                      </Button>
                    )}
                    <Button variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
                    <ExportMenu label="Export" onExport={(f) => exportReports(selectedReports, f)} />
                    <Button variant="danger" onClick={() => setDialog({ type: "delete", ids: selectedReports.map((r) => r.id) })}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Delete
                    </Button>
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  title={reports.length === 0 ? "No reports yet" : "No reports found"}
                  description={
                    reports.length === 0
                      ? "Create your first report to get started."
                      : "Try a different search term or clear your filters."
                  }
                  action={
                    reports.length === 0 ? (
                      <Button variant="primary" onClick={() => setDialog({ type: "create" })}>
                        <Plus className="h-4 w-4" aria-hidden /> Create report
                      </Button>
                    ) : (
                      <Button onClick={resetFilters}>Clear filters</Button>
                    )
                  }
                />
              ) : (
                <>
                  <ReportsTable
                    rows={pageRows}
                    selected={selected}
                    sort={sort}
                    onSort={toggleSort}
                    onToggle={toggleSelected}
                    onTogglePage={togglePage}
                    {...rowHandlers}
                  />
                  <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
                    <p>
                      {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
                    </p>
                    <div className="flex items-center gap-2">
                      <Select
                        label="Rows per page"
                        className="w-32"
                        value={String(pageSize)}
                        options={[10, 25, 50].map((n) => ({ value: String(n), label: `${n} / page` }))}
                        onChange={(v) => {
                          setPageSize(Number(v));
                          setPage(1);
                        }}
                      />
                      <Button aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="whitespace-nowrap tabular-nums">{currentPage} / {pageCount}</span>
                      <Button aria-label="Next page" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </nav>
                </>
              )}
            </section>

            {/* Insights */}
            <div className="grid gap-4 lg:grid-cols-3">
              <ReportList title="Recently Viewed" subtitle="Your latest opened reports" reports={recentlyViewed} metric={(r) => `${compactFormat.format(r.views)} ${r.views === 1 ? "view" : "views"}`} onView={viewReport} />
              <ReportList title="Most Downloaded" subtitle="Highest download counts" reports={mostDownloaded} metric={(r) => compactFormat.format(r.downloads)} onView={viewReport} />
              <ReportList title="Top Performing" subtitle="Download rate · published, 100+ views" reports={topPerforming} metric={(r) => `${(conversion(r) * 100).toFixed(1)}%`} onView={viewReport} />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2">
                <RecentActivity items={activities} />
              </div>
              <StorageStats reports={reports} quotaGb={storageQuotaGb} />
            </div>
            <p className="text-center text-xs text-slate-400">Data as of {formatDate(referenceDate)}</p>
          </>
        )}

        {/* Dialogs */}
        {dialog.type === "view" && activeReport && (
          <Modal title={activeReport.name} onClose={closeDialog}>
            <StatusBadge status={activeReport.status} />
            <p className="mt-3 text-sm text-slate-600">{activeReport.description || "No description."}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
              {[
                ["Report ID", activeReport.id],
                ["Category", activeReport.category],
                ["Author", activeReport.author],
                ["File size", `${activeReport.sizeMb} MB`],
                ["Created", formatDate(activeReport.createdAt)],
                ["Last updated", formatDate(activeReport.updatedAt)],
                ["Views", numberFormat.format(activeReport.views)],
                ["Downloads", numberFormat.format(activeReport.downloads)],
              ].map(([term, detail]) => (
                <div key={term}>
                  <dt className="text-xs text-slate-500">{term}</dt>
                  <dd className="font-medium">{detail}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setDialog({ type: "edit", id: activeReport.id })}>
                <Pencil className="h-4 w-4" aria-hidden /> Edit
              </Button>
              <Button variant="primary" onClick={() => { downloadReport(activeReport.id); closeDialog(); }}>
                <Download className="h-4 w-4" aria-hidden /> Download
              </Button>
            </div>
          </Modal>
        )}

        {dialog.type === "create" && (
          <Modal title="Create New Report" onClose={closeDialog}>
            <ReportForm
              initial={{ name: "", author: currentUser, category: REPORT_CATEGORIES[0], status: "Draft", description: "" }}
              submitLabel="Create report"
              onCancel={closeDialog}
              onSubmit={createReport}
            />
          </Modal>
        )}

        {dialog.type === "edit" && activeReport && (
          <Modal key={activeReport.id} title={`Edit ${activeReport.id}`} onClose={closeDialog}>
            <ReportForm
              initial={{
                name: activeReport.name,
                author: activeReport.author,
                category: activeReport.category,
                status: activeReport.status,
                description: activeReport.description,
              }}
              submitLabel="Save changes"
              onCancel={closeDialog}
              onSubmit={(draft) => updateReport(activeReport.id, draft)}
            />
          </Modal>
        )}

        {dialog.type === "delete" && (
          <Modal title={dialog.ids.length === 1 ? "Delete report?" : `Delete ${dialog.ids.length} reports?`} onClose={closeDialog}>
            <p className="text-sm text-slate-600">
              {dialog.ids.length === 1
                ? `“${reports.find((r) => r.id === dialog.ids[0])?.name}” will be permanently removed.`
                : "The selected reports will be permanently removed."}{" "}
              This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button onClick={closeDialog} autoFocus>Cancel</Button>
              <Button variant="danger" onClick={() => void deleteReports(dialog.ids)}>Delete</Button>
            </div>
          </Modal>
        )}
        <Toaster toasts={toasts} onDismiss={dismissToast} />
      </div>
    </AppLayout>
  );
}