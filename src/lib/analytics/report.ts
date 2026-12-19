import "server-only";

import { and, asc, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { dailyStats, events } from "@/db/schema";
import { getReferrerHost } from "./core";

export type AnalyticsMetric = {
  visitors: number;
  whatsappVisitors: number;
  calculatorVisitors: number;
  quoteVisitors: number;
  pageViews: number;
  whatsappClicks: number;
  calculatorUses: number;
  quoteSubmissions: number;
  ctaClicks: number;
  languageSwitches: number;
};

export type AnalyticsReport = {
  days: 7 | 30 | 90;
  startDate: string;
  endDate: string;
  totals: AnalyticsMetric;
  series: Array<AnalyticsMetric & { date: string }>;
  sources: Array<{ label: string } & AnalyticsMetric>;
  topPages: Array<{ label: string } & AnalyticsMetric>;
  devices: Array<{ label: string } & AnalyticsMetric>;
  languages: Array<{ label: string } & AnalyticsMetric>;
};

type DimensionMap = Map<string, AnalyticsMetric>;

function emptyMetric(): AnalyticsMetric {
  return {
    visitors: 0,
    whatsappVisitors: 0,
    calculatorVisitors: 0,
    quoteVisitors: 0,
    pageViews: 0,
    whatsappClicks: 0,
    calculatorUses: 0,
    quoteSubmissions: 0,
    ctaClicks: 0,
    languageSwitches: 0,
  };
}

function addMetric(target: AnalyticsMetric, values: AnalyticsMetric) {
  for (const key of Object.keys(target) as (keyof AnalyticsMetric)[]) {
    target[key] += values[key];
  }
}

function dayInBaghdad(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Baghdad",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDay(day: string, amount: number) {
  const shifted = new Date(`${day}T00:00:00.000Z`);
  shifted.setUTCDate(shifted.getUTCDate() + amount);
  return shifted.toISOString().slice(0, 10);
}

function metricForToday(
  rows: Array<{
    type: string;
    visitorHash: string | null;
    sessionId: string;
    path: string;
    referrer: string | null;
    utmSource: string | null;
    deviceClass: string | null;
    locale: "ar" | "en";
  }>,
) {
  const total = emptyMetric();
  const dimensions: Record<string, DimensionMap> = {
    source: new Map(),
    page: new Map(),
    device: new Map(),
    locale: new Map(),
  };
  const visitorSets = new Map<string, Set<string>>();

  const increment = (metric: AnalyticsMetric, eventType: string) => {
    if (eventType === "page_view") metric.pageViews += 1;
    if (eventType === "whatsapp_click") metric.whatsappClicks += 1;
    if (
      eventType === "quote_calculator_used" ||
      eventType === "profit_calculator_used"
    ) {
      metric.calculatorUses += 1;
    }
    if (eventType === "quote_submitted" || eventType === "quote_submit") {
      metric.quoteSubmissions += 1;
    }
    if (eventType === "cta_click") metric.ctaClicks += 1;
    if (eventType === "language_switch") metric.languageSwitches += 1;
  };

  const addUnique = (key: string, visitor: string) => {
    const values = visitorSets.get(key) ?? new Set<string>();
    values.add(visitor);
    visitorSets.set(key, values);
  };

  for (const row of rows) {
    const visitor = row.visitorHash ?? row.sessionId;
    const source =
      row.utmSource?.trim() || getReferrerHost(row.referrer) || "direct";
    const rowDimensions: Array<[string, string]> = [
      ["source", source],
      ["page", row.path],
      ["device", row.deviceClass || "unknown"],
      ["locale", row.locale],
    ];
    increment(total, row.type);
    const stage =
      row.type === "whatsapp_click"
        ? "whatsappVisitors"
        : row.type === "quote_calculator_used" ||
            row.type === "profit_calculator_used"
          ? "calculatorVisitors"
          : row.type === "quote_submitted" || row.type === "quote_submit"
            ? "quoteVisitors"
            : null;
    addUnique("total:visitors", visitor);
    if (stage) addUnique(`total:${stage}`, visitor);
    for (const [type, key] of rowDimensions) {
      const map = dimensions[type];
      if (!map) continue;
      let metric = map.get(key);
      if (!metric) {
        metric = emptyMetric();
        map.set(key, metric);
      }
      increment(metric, row.type);
      addUnique(`${type}:${key}:visitors`, visitor);
      if (stage) addUnique(`${type}:${key}:${stage}`, visitor);
    }
  }
  total.visitors = visitorSets.get("total:visitors")?.size ?? 0;
  total.whatsappVisitors = visitorSets.get("total:whatsappVisitors")?.size ?? 0;
  total.calculatorVisitors =
    visitorSets.get("total:calculatorVisitors")?.size ?? 0;
  total.quoteVisitors = visitorSets.get("total:quoteVisitors")?.size ?? 0;
  for (const [type, map] of Object.entries(dimensions)) {
    for (const [key, metric] of map) {
      const prefix = `${type}:${key}`;
      metric.visitors = visitorSets.get(`${prefix}:visitors`)?.size ?? 0;
      metric.whatsappVisitors =
        visitorSets.get(`${prefix}:whatsappVisitors`)?.size ?? 0;
      metric.calculatorVisitors =
        visitorSets.get(`${prefix}:calculatorVisitors`)?.size ?? 0;
      metric.quoteVisitors =
        visitorSets.get(`${prefix}:quoteVisitors`)?.size ?? 0;
    }
  }
  return { total, dimensions };
}

function metricFromDailyRow(
  row: typeof dailyStats.$inferSelect,
): AnalyticsMetric {
  return {
    visitors: row.visitors,
    whatsappVisitors: row.whatsappVisitors,
    calculatorVisitors: row.calculatorVisitors,
    quoteVisitors: row.quoteVisitors,
    pageViews: row.pageViews,
    whatsappClicks: row.whatsappClicks,
    calculatorUses: row.calculatorUses,
    quoteSubmissions: row.quoteSubmissions,
    ctaClicks: row.ctaClicks,
    languageSwitches: row.languageSwitches,
  };
}

function topDimensions(map: DimensionMap, limit = 8) {
  return Array.from(map.entries())
    .map(([label, metric]) => ({ label, ...metric }))
    .sort((left, right) => right.visitors - left.visitors)
    .slice(0, limit);
}

export async function getAnalyticsReport(
  days: 7 | 30 | 90,
): Promise<AnalyticsReport> {
  const today = dayInBaghdad(new Date());
  const startDate = shiftDay(today, -(days - 1));
  const todayStart = new Date(`${today}T00:00:00+03:00`);
  const [historicalRows, todayEvents] = await Promise.all([
    db
      .select()
      .from(dailyStats)
      .where(and(gte(dailyStats.day, startDate), lt(dailyStats.day, today)))
      .orderBy(asc(dailyStats.day)),
    db
      .select({
        type: events.type,
        visitorHash: events.visitorHash,
        sessionId: events.sessionId,
        path: events.path,
        referrer: events.referrer,
        utmSource: events.utmSource,
        deviceClass: events.deviceClass,
        locale: events.locale,
        createdAt: events.createdAt,
      })
      .from(events)
      .where(gte(events.createdAt, todayStart)),
  ]);

  const seriesByDate = new Map<string, AnalyticsMetric>();
  const dimensions: Record<string, DimensionMap> = {
    source: new Map(),
    page: new Map(),
    device: new Map(),
    locale: new Map(),
  };
  const totals = emptyMetric();

  for (const row of historicalRows) {
    const metric = metricFromDailyRow(row);
    const day = String(row.day);
    if (row.dimensionType === "total") {
      const current = seriesByDate.get(day) ?? emptyMetric();
      addMetric(current, metric);
      seriesByDate.set(day, current);
      addMetric(totals, metric);
      continue;
    }
    const dimension = dimensions[row.dimensionType];
    if (!dimension) continue;
    const current = dimension.get(row.dimensionKey) ?? emptyMetric();
    addMetric(current, metric);
    dimension.set(row.dimensionKey, current);
  }

  const todayData = metricForToday(todayEvents);
  addMetric(totals, todayData.total);
  seriesByDate.set(today, todayData.total);
  for (const [type, todayDimension] of Object.entries(todayData.dimensions)) {
    const historicalDimension = dimensions[type];
    if (!historicalDimension) continue;
    for (const [key, metric] of todayDimension) {
      const current = historicalDimension.get(key) ?? emptyMetric();
      addMetric(current, metric);
      historicalDimension.set(key, current);
    }
  }

  const series = Array.from({ length: days }, (_, index) => {
    const date = shiftDay(startDate, index);
    return {
      date,
      ...(seriesByDate.get(date) ?? emptyMetric()),
    };
  });

  return {
    days,
    startDate,
    endDate: today,
    totals,
    series,
    sources: topDimensions(dimensions.source),
    topPages: topDimensions(dimensions.page, 10),
    devices: topDimensions(dimensions.device),
    languages: topDimensions(dimensions.locale),
  };
}
