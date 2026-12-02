import { request, requestBlob, unwrap } from "@/lib/reporthub/apis";
import type {
  ActivityItem,
  ActivityType,
  Report,
  ReportCategory,
  ReportDraft,
  ReportStatus,
} from "../../components/reporthub";

export { describeError } from "@/lib/reporthub/apis";

export interface ReportDashboard {
  reports: Report[];
  activities: ActivityItem[];
}

const today = () => new Date().toISOString().slice(0, 10);
const day = (value: unknown, fallback = today()) =>
  typeof value === "string" && value ? value.slice(0, 10) : fallback;

function toTraffic(raw: any): Report["traffic"] {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== "object") return [];
  return Object.entries(raw)
    .map(([month, value]: [string, any]) => ({
      month,
      views: Number(value?.views ?? 0),
      downloads: Number(value?.downloads ?? 0),
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function toReport(raw: any): Report {
  const id = raw?.id ?? raw?.reportId ?? raw?._id;
  if (!id) throw new Error("The server returned an invalid report.");

  return {
    id: String(id),
    name: raw.name ?? "Untitled report",
    category: raw.category as ReportCategory,
    author: raw.author ?? "",
    status: raw.status as ReportStatus,
    description: raw.description ?? "",
    createdAt: day(raw.createdAt),
    updatedAt: day(raw.updatedAt ?? raw.createdAt),
    views: Number(raw.views ?? 0),
    downloads: Number(raw.downloads ?? 0),
    sizeMb: Number(raw.sizeMb ?? raw.size ?? 0),
    traffic: toTraffic(raw.traffic),
  };
}

function relativeTime(iso?: string): string {
  if (!iso) return "";
  const diff = Date.now() - Date.parse(iso);
  if (Number.isNaN(diff)) return iso;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

const ACTIVITY_TYPES: ActivityType[] = [
  "created", "published", "downloaded", "updated", "approved", "deleted",
];

export function toActivity(raw: any, index: number): ActivityItem {
  const type = String(raw.type ?? raw.action ?? "").toLowerCase() as ActivityType;
  return {
    id: String(raw.id ?? raw._id ?? `activity-${index}`),
    type: ACTIVITY_TYPES.includes(type) ? type : "updated",
    user: raw.user?.name ?? raw.userName ?? raw.user ?? raw.author ?? "Someone",
    reportName: raw.reportName ?? raw.report?.name ?? raw.name ?? "a report",
    time: raw.time ?? relativeTime(raw.createdAt ?? raw.timestamp),
  };
}

function counters(body: any): { views?: number; downloads?: number } | null {
  const raw = unwrap(body, "report");
  if (!raw || typeof raw !== "object") return null;
  const out: { views?: number; downloads?: number } = {};
  if (typeof raw.views === "number") out.views = raw.views;
  if (typeof raw.downloads === "number") out.downloads = raw.downloads;
  return out;
}

function toList(body: any, key: string): any[] {
  const rows = unwrap(body, key);
  if (!Array.isArray(rows)) throw new Error(`Unexpected ${key} response from the server.`);
  return rows;
}

const one = (id: string) => `/reports/${encodeURIComponent(id)}`;
const toOne = (body: any) => toReport(unwrap(body, "report"));

export const reportApi = {
  async list(): Promise<Report[]> {
    const pageSize = 100;
    const firstPage = await request(`/reports?page=1&pageSize=${pageSize}`);
    const reports = toList(firstPage, "reports");
    const pageCount = Number(firstPage?.pagination?.pageCount ?? 1);
    if (!Number.isInteger(pageCount) || pageCount < 1) {
      throw new Error("Unexpected report pagination from the server.");
    }

    for (let page = 2; page <= pageCount; page += 1) {
      const body = await request(`/reports?page=${page}&pageSize=${pageSize}`);
      reports.push(...toList(body, "reports"));
    }
    return reports.map(toReport);
  },
  async get(id: string): Promise<Report> {
    return toOne(await request(one(id)));
  },
  async activities(): Promise<ActivityItem[]> {
    return toList(await request("/activities"), "activities").map(toActivity);
  },
  async dashboard(): Promise<ReportDashboard> {
    const body = await request("/reports/dashboard");
    return {
      reports: toList(body, "reports").map(toReport),
      activities: toList(body, "activities").map(toActivity),
    };
  },
  async create(draft: ReportDraft): Promise<Report> {
    return toOne(await request("/reports", { method: "POST", body: JSON.stringify(draft) }));
  },
  async update(id: string, draft: Partial<ReportDraft>): Promise<Report> {
    return toOne(await request(one(id), { method: "PATCH", body: JSON.stringify(draft) }));
  },
  async remove(id: string): Promise<void> {
    await request(one(id), { method: "DELETE" });
  },
  async removeMany(ids: string[]): Promise<void> {
    await request("/reports", { method: "DELETE", body: JSON.stringify({ ids }) });
  },
  async exportCsv(ids: string[]): Promise<Blob> {
    const query = new URLSearchParams({ ids: ids.join(",") });
    return requestBlob(`/reports/export?${query}`);
  },
  async view(id: string) {
    return counters(await request(`${one(id)}/view`, { method: "POST" }));
  },
  async download(id: string) {
    return counters(await request(`${one(id)}/download`, { method: "POST" }));
  },
};