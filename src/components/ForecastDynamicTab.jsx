import { useMemo } from "react";
import { addMo, fmL } from "../utils/dateUtils";
import { card, kpiCard } from "../utils/styles";

// ── helpers ───────────────────────────────────────────────────────────────────

const DEFAULT_ANCHOR = "2026-07"; // fallback last-actual month when data is empty

function monthRange(startYm, count) {
  const arr = [];
  for (let i = 0; i < count; i++) arr.push(addMo(startYm, i));
  return arr;
}

function safeDiv(a, b) {
  return b > 0 ? a / b : 0;
}

// Aggregate all consultants into a per-month {hotM, hotS, coldM, coldS} map.
function aggregate(data) {
  const agg = {};
  const touch = (m) => (agg[m] = agg[m] || { hotM: 0, hotS: 0, coldM: 0, coldS: 0 });
  data.forEach((d) => {
    const meetings = d.meetings || {};
    const sales = d.sales || {};
    const hotM = d.hotM || {};
    const hotS = d.hotS || {};
    const keys = new Set([
      ...Object.keys(meetings),
      ...Object.keys(sales),
      ...Object.keys(hotM),
      ...Object.keys(hotS),
    ]);
    keys.forEach((m) => {
      const a = touch(m);
      const hm = hotM[m] || 0;
      const hs = hotS[m] || 0;
      a.hotM += hm;
      a.hotS += hs;
      a.coldM += (meetings[m] || 0) - hm;
      a.coldS += (sales[m] || 0) - hs;
    });
  });
  return agg;
}

function sumOver(agg, months, key) {
  return months.reduce((s, m) => s + (agg[m] ? agg[m][key] || 0 : 0), 0);
}

// Central YoY growth (aggregate) + lo/hi from the per-month spread within window.
function growth(agg, months, mKey) {
  const cur = sumOver(agg, months, mKey);
  const prev = months.reduce((s, m) => s + (agg[addMo(m, -12)] ? agg[addMo(m, -12)][mKey] || 0 : 0), 0);
  const central = prev > 0 ? cur / prev - 1 : 0;

  const ratios = [];
  months.forEach((m) => {
    const p = agg[addMo(m, -12)] ? agg[addMo(m, -12)][mKey] || 0 : 0;
    const c = agg[m] ? agg[m][mKey] || 0 : 0;
    if (p > 0) ratios.push(c / p - 1);
  });
  const lo = ratios.length ? Math.min(...ratios) : central;
  const hi = ratios.length ? Math.max(...ratios) : central;
  return { central, lo, hi, hasData: prev > 0 };
}

function computeModel(data, filter) {
  const agg = aggregate(data);

  // Anchor = last month that has any meetings; fallback to DEFAULT_ANCHOR.
  const monthsWithMeetings = Object.keys(agg)
    .filter((m) => (agg[m].hotM || 0) + (agg[m].coldM || 0) > 0)
    .sort();
  const anchor = monthsWithMeetings.length
    ? monthsWithMeetings[monthsWithMeetings.length - 1]
    : DEFAULT_ANCHOR;

  // Windows
  const convWindow = monthRange(addMo(anchor, -17), 12); // 12 мес до последних 6
  const last3 = monthRange(addMo(anchor, -2), 3);

  // Fixed conversions from the mature window
  const hotConv = safeDiv(sumOver(agg, convWindow, "hotS"), sumOver(agg, convWindow, "hotM"));
  const coldConv = safeDiv(sumOver(agg, convWindow, "coldS"), sumOver(agg, convWindow, "coldM"));
  const hotConvHasData = sumOver(agg, convWindow, "hotM") > 0;
  const coldConvHasData = sumOver(agg, convWindow, "coldM") > 0;

  // YoY meeting growth over last 3 months
  const gHot = growth(agg, last3, "hotM");
  const gCold = growth(agg, last3, "coldM");

  // Forecast horizon: from anchor+1 through December of anchor's year
  const year = anchor.split("-")[0];
  const yearEnd = `${year}-12`;
  const horizon = [];
  let cur = addMo(anchor, 1);
  while (cur <= yearEnd) {
    horizon.push(cur);
    cur = addMo(cur, 1);
  }
  // If anchor is already December, forecast the next 6 months instead.
  if (horizon.length === 0) horizon.push(...monthRange(addMo(anchor, 1), 6));

  const incHot = filter === "all" || filter === "hot";
  const incCold = filter === "all" || filter === "cold";

  // Per-month sales forecast with lo/central/hi
  const monthly = horizon.map((m) => {
    const py = addMo(m, -12);
    const hotLY = agg[py] ? agg[py].hotM || 0 : 0;
    const coldLY = agg[py] ? agg[py].coldM || 0 : 0;

    const hotSales = (g) => (incHot ? hotLY * (1 + g) * hotConv : 0);
    const coldSales = (g) => (incCold ? coldLY * (1 + g) * coldConv : 0);

    const central = hotSales(gHot.central) + coldSales(gCold.central);
    const lo = hotSales(gHot.lo) + coldSales(gCold.lo);
    const hi = hotSales(gHot.hi) + coldSales(gCold.hi);

    return { month: m, lo: Math.min(lo, hi), central, hi: Math.max(lo, hi) };
  });

  // Forecast-horizon subtotal
  const horizonTotal = monthly.reduce(
    (acc, r) => ({ lo: acc.lo + r.lo, central: acc.central + r.central, hi: acc.hi + r.hi }),
    { lo: 0, central: 0, hi: 0 }
  );

  // Full-year total: YTD actuals (Jan..anchor) + forecast (anchor+1..Dec)
  const ytdMonths = monthRange(`${year}-01`, Number(anchor.split("-")[1]));
  const ytdActual =
    (incHot ? sumOver(agg, ytdMonths, "hotS") : 0) +
    (incCold ? sumOver(agg, ytdMonths, "coldS") : 0);
  const yearTotal = {
    lo: ytdActual + horizonTotal.lo,
    central: ytdActual + horizonTotal.central,
    hi: ytdActual + horizonTotal.hi,
  };

  return {
    anchor,
    year,
    convWindow,
    last3,
    hotConv,
    coldConv,
    hotConvHasData,
    coldConvHasData,
    gHot,
    gCold,
    horizon,
    monthly,
    horizonTotal,
    ytdActual,
    yearTotal,
    incHot,
    incCold,
    hasData: monthsWithMeetings.length > 0,
  };
}

// ── formatting ─────────────────────────────────────────────────────────────────

const f1 = (n) => (n || 0).toFixed(1);
const pct = (n) => `${(n * 100).toFixed(1)}%`;
const gpct = (n) => `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;

function RangeCell({ lo, central, hi, bg }) {
  const flat = Math.abs(hi - lo) < 0.05;
  return (
    <td
      style={{
        padding: "8px 10px",
        textAlign: "right",
        borderBottom: "0.5px solid var(--color-border-tertiary)",
        background: bg,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 600 }}>{f1(central)}</div>
      {!flat && (
        <div style={{ fontSize: 10, color: "var(--color-text-secondary)", marginTop: 1 }}>
          {f1(lo)} – {f1(hi)}
        </div>
      )}
    </td>
  );
}

// ── main component ───────────────────────────────────────────────────────────

export default function ForecastDynamicTab({ data, filter }) {
  const model = useMemo(() => computeModel(data, filter), [data, filter]);

  const {
    anchor, year, convWindow, last3,
    hotConv, coldConv, hotConvHasData, coldConvHasData,
    gHot, gCold, monthly, horizonTotal, ytdActual, yearTotal,
    incHot, incCold, hasData,
  } = model;

  const convWindowLabel = `${fmL(convWindow[0])} – ${fmL(convWindow[convWindow.length - 1])}`;
  const last3Label = `${fmL(last3[0])} – ${fmL(last3[last3.length - 1])}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        <div style={kpiCard}>
          <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4 }}>
            Прогноз по итогу {year} года
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{f1(yearTotal.central)}</div>
          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>
            диапазон {f1(yearTotal.lo)} – {f1(yearTotal.hi)}
          </div>
        </div>
        <div style={kpiCard}>
          <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4 }}>
            Прогноз до конца года (с {fmL(addMo(anchor, 1))})
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{f1(horizonTotal.central)}</div>
          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>
            диапазон {f1(horizonTotal.lo)} – {f1(horizonTotal.hi)}
          </div>
        </div>
        <div style={kpiCard}>
          <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 4 }}>
            Факт {year} (янв – {fmL(anchor)})
          </div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{f1(ytdActual)}</div>
          <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginTop: 2 }}>
            продажи по месяцу встречи
          </div>
        </div>
      </div>

      {/* Derived parameters (read-only, replaces settings) */}
      <div style={{ ...card }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
          Параметры модели (рассчитаны из данных)
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
          }}
        >
          {incHot && (
            <div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
                Конверсия горячих (окно {convWindowLabel})
              </div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>
                {hotConvHasData ? pct(hotConv) : "—"}
              </div>
            </div>
          )}
          {incCold && (
            <div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
                Конверсия холодных (окно {convWindowLabel})
              </div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>
                {coldConvHasData ? pct(coldConv) : "—"}
              </div>
            </div>
          )}
          {incHot && (
            <div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
                Рост встреч гор. YoY ({last3Label})
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: gHot.central >= 0 ? "#1D9E75" : "#E24B4A" }}>
                {gHot.hasData ? gpct(gHot.central) : "—"}
                {gHot.hasData && Math.abs(gHot.hi - gHot.lo) > 0.001 && (
                  <span style={{ fontSize: 11, fontWeight: 400, color: "var(--color-text-secondary)", marginLeft: 6 }}>
                    ({gpct(gHot.lo)} … {gpct(gHot.hi)})
                  </span>
                )}
              </div>
            </div>
          )}
          {incCold && (
            <div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
                Рост встреч хол. YoY ({last3Label})
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: gCold.central >= 0 ? "#1D9E75" : "#E24B4A" }}>
                {gCold.hasData ? gpct(gCold.central) : "—"}
                {gCold.hasData && Math.abs(gCold.hi - gCold.lo) > 0.001 && (
                  <span style={{ fontSize: 11, fontWeight: 400, color: "var(--color-text-secondary)", marginLeft: 6 }}>
                    ({gpct(gCold.lo)} … {gpct(gCold.hi)})
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Forecast table */}
      <div style={{ ...card, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr>
              <th
                style={{
                  padding: "8px 12px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "left",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "var(--color-background-secondary)",
                  minWidth: 90,
                }}
              >
                Показатель
              </th>
              {monthly.map((r) => (
                <th
                  key={r.month}
                  style={{
                    padding: "8px 10px",
                    fontSize: 11,
                    fontWeight: 600,
                    textAlign: "right",
                    borderBottom: "1px solid var(--color-border-tertiary)",
                    background: "#fffbe6",
                    whiteSpace: "nowrap",
                    minWidth: 78,
                  }}
                >
                  {fmL(r.month)}
                </th>
              ))}
              <th
                style={{
                  padding: "8px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "right",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "#f0f7ff",
                  whiteSpace: "nowrap",
                  minWidth: 90,
                }}
              >
                Итого прогноз
              </th>
              <th
                style={{
                  padding: "8px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "right",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "var(--color-background-secondary)",
                  whiteSpace: "nowrap",
                  minWidth: 90,
                }}
              >
                Год {year}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                style={{
                  padding: "8px 12px",
                  fontSize: 14,
                  fontWeight: 500,
                  borderBottom: "0.5px solid var(--color-border-tertiary)",
                }}
              >
                Продажи
              </td>
              {monthly.map((r) => (
                <RangeCell key={r.month} lo={r.lo} central={r.central} hi={r.hi} bg="#fffbe6" />
              ))}
              <RangeCell
                lo={horizonTotal.lo}
                central={horizonTotal.central}
                hi={horizonTotal.hi}
                bg="#f0f7ff"
              />
              <RangeCell
                lo={yearTotal.lo}
                central={yearTotal.central}
                hi={yearTotal.hi}
                bg="var(--color-background-secondary)"
              />
            </tr>
          </tbody>
        </table>
      </div>

      {!hasData && (
        <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
          Данные ещё не загружены — модель показывает нули. Прогноз рассчитается
          автоматически, как только появятся встречи и продажи по месяцам.
        </div>
      )}

      {/* Methodology note */}
      <div style={{ opacity: 0.5, fontSize: 11, lineHeight: 1.6, color: "var(--color-text-secondary)" }}>
        <div>
          <strong>Конверсия.</strong> Берётся за «зрелое» окно — 12 месяцев до
          последних 6 ({convWindowLabel}). Последние 6 месяцев исключены, т.к. их
          сделки ещё не дозрели. Конверсия = продажи ÷ встречи по горячим и
          холодным отдельно, фиксированная.
        </div>
        <div>
          <strong>Встречи.</strong> Моделируются по динамике год к году: берётся
          рост встреч за последние 3 месяца ({last3Label}) относительно тех же
          месяцев годом ранее, и этот процент применяется к количеству встреч
          соответствующего месяца прошлого года.
        </div>
        <div>
          <strong>Диапазон.</strong> Нижняя и верхняя границы месяца — из разброса
          помесячного роста YoY внутри этих 3 месяцев (центр = совокупный рост за 3
          месяца). Итог года = факт (янв–{fmL(anchor)}) + прогноз оставшихся месяцев.
        </div>
        <div>
          Продажи привязаны к месяцу встречи. Настройки конверсии и сезонности в
          этой модели отсутствуют — всё считается из фактических данных.
          {filter !== "all" && ` Фильтр: только ${filter === "hot" ? "горячие" : "холодные"} встречи.`}
        </div>
      </div>
    </div>
  );
}
