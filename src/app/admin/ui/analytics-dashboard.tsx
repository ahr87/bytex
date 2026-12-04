"use client";

import { useEffect, useState } from "react";
import type { AnalyticsReport } from "@/lib/analytics/report";

const ranges = [7, 30, 90] as const;
type RangeDays = (typeof ranges)[number];

function number(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function labelForRange(days: RangeDays) {
  return `${days} يوم / ${days} days`;
}

function Chart({ report }: { report: AnalyticsReport }) {
  const width = 760;
  const height = 228;
  const left = 48;
  const right = 16;
  const top = 14;
  const bottom = 32;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(
    1,
    ...report.series.flatMap((day) => [day.visitors, day.pageViews]),
  );
  const pointsFor = (key: "visitors" | "pageViews") =>
    report.series
      .map((day, index) => {
        const x =
          left +
          (report.series.length > 1
            ? (index / (report.series.length - 1)) * plotWidth
            : plotWidth / 2);
        const y = top + plotHeight - (day[key] / maxValue) * plotHeight;
        return `${x},${y}`;
      })
      .join(" ");
  const labelIndexes = Array.from(
    new Set([
      0,
      Math.floor((report.series.length - 1) / 2),
      report.series.length - 1,
    ]),
  );

  return (
    <div
      className="w-full overflow-hidden"
      role="img"
      aria-label="Daily visitors and page views"
    >
      <svg
        aria-hidden="true"
        className="h-auto w-full"
        viewBox={`0 0 ${width} ${height}`}
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = top + plotHeight * fraction;
          const value = Math.round(maxValue * (1 - fraction));
          return (
            <g key={fraction}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity=".12"
              />
              <text
                x={left - 8}
                y={y + 4}
                textAnchor="end"
                fill="currentColor"
                fontSize="11"
              >
                {number(value)}
              </text>
            </g>
          );
        })}
        <polyline
          points={pointsFor("visitors")}
          fill="none"
          stroke="#19b3a6"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <polyline
          points={pointsFor("pageViews")}
          fill="none"
          stroke="#91a6b8"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {labelIndexes.map((index) => {
          const point =
            left +
            (report.series.length > 1
              ? (index / (report.series.length - 1)) * plotWidth
              : plotWidth / 2);
          const date = report.series[index]?.date ?? "";
          return (
            <text
              key={date}
              x={point}
              y={height - 8}
              textAnchor={
                index === 0
                  ? "start"
                  : index === report.series.length - 1
                    ? "end"
                    : "middle"
              }
              fill="currentColor"
              fontSize="10"
              opacity=".7"
            >
              {date.slice(5)}
            </text>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-paper/65">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-teal" />
          زوار يوميون / Daily unique visitors
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#91a6b8]" />
          مشاهدات / Page views
        </span>
      </div>
    </div>
  );
}

function DimensionTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ label: string; visitors: number; pageViews: number }>;
}) {
  return (
    <section className="admin-card min-w-0">
      <h2>{title}</h2>
      {rows.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr className="text-start text-paper/55">
                <th className="pb-2 pe-3 text-start font-medium">
                  المصدر / Source
                </th>
                <th className="pb-2 px-2 text-end font-medium">
                  زوار / Visitors
                </th>
                <th className="pb-2 ps-2 text-end font-medium">
                  مشاهدات / Views
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr className="border-t border-white/10" key={row.label}>
                  <td
                    className="max-w-[12rem] truncate py-2 pe-3"
                    title={row.label}
                  >
                    {row.label}
                  </td>
                  <td className="px-2 py-2 text-end" dir="ltr">
                    {number(row.visitors)}
                  </td>
                  <td className="ps-2 py-2 text-end" dir="ltr">
                    {number(row.pageViews)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="admin-muted mt-3">لا توجد بيانات بعد / No data yet.</p>
      )}
    </section>
  );
}

export default function AnalyticsDashboard({
  initialReport,
  publishedPages,
}: {
  initialReport: AnalyticsReport;
  publishedPages: number;
}) {
  const [report, setReport] = useState(initialReport);
  const [days, setDays] = useState<RangeDays>(initialReport.days);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (days === initialReport.days) return;
    const controller = new AbortController();
    fetch(`/api/admin/analytics?days=${days}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.report) {
          throw new Error("تعذّر تحميل التحليلات / Could not load analytics.");
        }
        setReport(data.report as AnalyticsReport);
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(
          cause instanceof Error
            ? cause.message
            : "تعذّر تحميل التحليلات / Could not load analytics.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [days, initialReport.days]);

  const cards = [
    {
      label: "زوار يوميون مميزون · Daily visitor-days",
      value: report.totals.visitors,
    },
    {
      label: "مشاهدات الصفحات · Page views",
      value: report.totals.pageViews,
    },
    {
      label: "طلبات الأسعار · Quote requests",
      value: report.totals.quoteSubmissions,
    },
    {
      label: "نقرات واتساب · WhatsApp clicks",
      value: report.totals.whatsappClicks,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="admin-page-title">التحليلات / Analytics</h1>
          <p className="admin-page-subtitle">
            توقيت بغداد · أرقام غربية · Baghdad time · Western digits
          </p>
        </div>
        <div
          aria-label="Analytics date range"
          className="flex rounded-xl border border-white/10 bg-white/[.04] p-1"
          role="group"
        >
          {ranges.map((range) => (
            <button
              aria-pressed={range === days}
              className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${range === days ? "bg-teal text-ink" : "text-paper/70 hover:text-white"}`}
              key={range}
              onClick={() => {
                setDays(range);
                setError("");
                if (range === initialReport.days) {
                  setReport(initialReport);
                  setLoading(false);
                } else {
                  setLoading(true);
                }
              }}
              type="button"
            >
              {labelForRange(range)}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <p className="admin-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="admin-grid">
        {cards.map((card) => (
          <section className="admin-stat" key={card.label}>
            <span>{card.label}</span>
            <strong dir="ltr">{number(card.value)}</strong>
          </section>
        ))}
        <section className="admin-stat">
          <span>صفحات منشورة · Published pages</span>
          <strong dir="ltr">{number(publishedPages)}</strong>
        </section>
      </div>
      <section className="admin-card" aria-busy={loading}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2>الحركة اليومية / Daily activity</h2>
            <p className="admin-muted mt-1">
              {report.startDate} – {report.endDate} · {labelForRange(days)}
            </p>
          </div>
          {loading ? (
            <span className="text-xs text-paper/55" role="status">
              جارٍ التحديث… / Updating…
            </span>
          ) : null}
        </div>
        <Chart report={report} />
      </section>
      <section className="admin-card">
        <h2>مسار التحويل / Conversion funnel</h2>
        <p className="admin-muted mt-1">
          مجاميع الزوار المميزين يوميًا، وليست أشخاصًا فريدين عبر كامل الفترة.
          Daily unique visitor counts summed across days, not deduplicated
          people over the whole range.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["زوار / Visitors", report.totals.visitors],
            ["استخدموا الحاسبة / Calculator", report.totals.calculatorVisitors],
            ["أرسلوا طلبًا / Quotes", report.totals.quoteVisitors],
            ["نقروا واتساب / WhatsApp", report.totals.whatsappVisitors],
          ].map(([label, value]) => (
            <div
              className="rounded-xl border border-white/10 bg-white/[.03] p-4"
              key={label}
            >
              <p className="m-0 text-xs leading-5 text-paper/60">{label}</p>
              <strong className="mt-2 block text-2xl" dir="ltr">
                {number(Number(value))}
              </strong>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <DimensionTable
          title="مصادر الزيارة / Traffic sources"
          rows={report.sources}
        />
        <DimensionTable
          title="أكثر الصفحات / Top pages"
          rows={report.topPages}
        />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <DimensionTable title="الأجهزة / Devices" rows={report.devices} />
        <DimensionTable title="اللغة / Language" rows={report.languages} />
      </div>
    </div>
  );
}
