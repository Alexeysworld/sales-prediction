import { useState, useMemo } from "react";
import { D } from "./data/consultants";
import { SCORES_DATA } from "./data/scores";
import { MONTHS } from "./constants";
import { tabStyle, pill, filterPill } from "./utils/styles";
import KPIs from "./components/KPIs";
import ConvChart from "./components/ConvChart";
import StatsTable from "./components/StatsTable";
import PConvTable from "./components/PConvTable";
import ScoresTab from "./components/ScoresTab";
import ForecastTab from "./components/ForecastTab";

const ANALYTICS_TABS = [
  { key: "conv", label: "Конверсия" },
  { key: "teams", label: "Команды" },
  { key: "consultants", label: "Консультанты" },
  { key: "pconv", label: "Факт конверсий" },
  { key: "scores", label: "Оценки встреч" },
];

const FILTERS = [
  { key: "all", label: "Все" },
  { key: "hot", label: "Горячие" },
  { key: "cold", label: "Холодные" },
];

export default function App() {
  const [mainTab, setMainTab] = useState("analytics");
  const [subTab, setSubTab] = useState("conv");
  const [filter, setFilter] = useState("all");

  const showFilter = mainTab === "analytics" ? subTab !== "scores" : true;

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "16px 20px" }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12, color: "var(--color-text-primary)" }}>
          SG-сегмент: Встречи → Оплата
        </h1>

        {/* Top-level tabs */}
        <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid var(--color-border-tertiary)", marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 0, flex: 1 }}>
            <button style={tabStyle(mainTab === "analytics")} onClick={() => setMainTab("analytics")}>
              Аналитика
            </button>
            <button style={tabStyle(mainTab === "forecast")} onClick={() => setMainTab("forecast")}>
              Прогноз
            </button>
          </div>

          {/* Filter */}
          {showFilter && (
            <div style={{ display: "flex", gap: 4 }}>
              {FILTERS.map(f => (
                <button key={f.key} style={filterPill(filter === f.key)} onClick={() => setFilter(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sub-tabs for analytics */}
        {mainTab === "analytics" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {ANALYTICS_TABS.map(t => (
              <button key={t.key} style={pill(subTab === t.key)} onClick={() => setSubTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      {mainTab === "analytics" && (
        <>
          {subTab !== "scores" && (
            <KPIs data={D} filter={filter} months={MONTHS} />
          )}
          {subTab === "conv" && (
            <ConvChart data={D} filter={filter} months={MONTHS} />
          )}
          {subTab === "teams" && (
            <StatsTable data={D} filter={filter} months={MONTHS} mode="teams" />
          )}
          {subTab === "consultants" && (
            <StatsTable data={D} filter={filter} months={MONTHS} mode="consultants" />
          )}
          {subTab === "pconv" && (
            <PConvTable data={D} />
          )}
          {subTab === "scores" && (
            <ScoresTab data={D} scoresData={SCORES_DATA} />
          )}
        </>
      )}

      {mainTab === "forecast" && (
        <ForecastTab filter={filter} />
      )}
    </div>
  );
}
