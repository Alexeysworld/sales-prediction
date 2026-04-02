import { gM, gS, cv } from "../utils/convUtils";
import { fmQ } from "../utils/dateUtils";
import { kpiCard } from "../utils/styles";

export default function KPIs({ data, filter, months }) {
  // Total meetings and sales across all consultants and all months
  let totalM = 0;
  let totalS = 0;
  data.forEach(d => {
    const mObj = gM(d, filter);
    const sObj = gS(d, filter);
    months.forEach(m => {
      totalM += mObj[m] || 0;
      totalS += sObj[m] || 0;
    });
  });

  const conversion = cv(totalM, totalS);

  // Quarter trend: exclude the last 3 months, group remaining into quarters
  const calcMonths = months.slice(0, months.length - 3);

  // Build quarter -> { meetings, sales } map
  const quarterMap = {};
  calcMonths.forEach(m => {
    const q = fmQ(m);
    if (!quarterMap[q]) quarterMap[q] = { meetings: 0, sales: 0 };
  });

  data.forEach(d => {
    const mObj = gM(d, filter);
    const sObj = gS(d, filter);
    calcMonths.forEach(m => {
      const q = fmQ(m);
      quarterMap[q].meetings += mObj[m] || 0;
      quarterMap[q].sales += sObj[m] || 0;
    });
  });

  const quarters = Object.keys(quarterMap);
  let trend = null;
  if (quarters.length >= 2) {
    const lastQ = quarters[quarters.length - 1];
    const prevQ = quarters[quarters.length - 2];
    const lastConv = cv(quarterMap[lastQ].meetings, quarterMap[lastQ].sales);
    const prevConv = cv(quarterMap[prevQ].meetings, quarterMap[prevQ].sales);
    trend = lastConv - prevConv;
  }

  const trendColor = trend === null ? "var(--color-text-primary)" : trend >= 0 ? "#1D9E75" : "#E24B4A";
  const trendLabel =
    trend === null
      ? "—"
      : `${trend >= 0 ? "+" : ""}${trend.toFixed(1)} п.п.`;

  const labelStyle = { fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 4 };
  const valueStyle = { fontSize: 20, fontWeight: 600 };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
      <div style={kpiCard}>
        <div style={labelStyle}>Встречи</div>
        <div style={valueStyle}>{totalM}</div>
      </div>

      <div style={kpiCard}>
        <div style={labelStyle}>Продажи</div>
        <div style={valueStyle}>{totalS}</div>
      </div>

      <div style={kpiCard}>
        <div style={labelStyle}>Конверсия</div>
        <div style={{ ...valueStyle, color: "#1D9E75" }}>{conversion.toFixed(1)}%</div>
      </div>

      <div style={kpiCard}>
        <div style={labelStyle}>Тренд квартала</div>
        <div style={{ ...valueStyle, color: trendColor }}>{trendLabel}</div>
      </div>
    </div>
  );
}
