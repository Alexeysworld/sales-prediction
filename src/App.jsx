import { useState, useMemo } from "react";
import { tabStyle, pill, filterPill } from "./utils/styles";
import { usePersistedData, deriveMonths } from "./hooks/usePersistedData";
import KPIs from "./components/KPIs";
import ConvChart from "./components/ConvChart";
import StatsTable from "./components/StatsTable";
import PConvTable from "./components/PConvTable";
import SecondMeetingTable from "./components/SecondMeetingTable";
import ScoresTab from "./components/ScoresTab";
import ForecastTab from "./components/ForecastTab";
import ForecastDynamicTab from "./components/ForecastDynamicTab";
import DataUpload from "./components/DataUpload";

const ANALYTICS_TABS = [
  { key: "conv", label: "Общая динамика" },
  { key: "teams", label: "CR в продажу по командам" },
  { key: "consultants", label: "CR в продажу по людям" },
  { key: "pconv", label: "Рейтинг людей по конверсиям" },
  { key: "second", label: "CR во вторую встречу по людям" },
  { key: "scores", label: "Качество первой встречи" },
];

const FORECAST_TABS = [
  { key: "scenario", label: "Сценарный" },
  { key: "dynamic", label: "По динамике встреч" },
];

const FILTERS = [
  { key: "all", label: "Все" },
  { key: "hot", label: "Горячие" },
  { key: "cold", label: "Холодные" },
];

export default function App() {
  const [mainTab, setMainTab] = useState("analytics");
  const [subTab, setSubTab] = useState("conv");
  const [forecastTab, setForecastTab] = useState("scenario");
  const [filter, setFilter] = useState("all");

  const {
    consultants,
    histHot,
    histCold,
    scores,
    setConsultants,
    setHistHot,
    setHistCold,
    setScores,
    resetToDefaults,
    isCustom,
  } = usePersistedData();

  const months = useMemo(() => deriveMonths(consultants), [consultants]);

  const showFilter =
    mainTab === "analytics" ? subTab !== "scores" : mainTab === "forecast";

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
            <button style={tabStyle(mainTab === "data")} onClick={() => setMainTab("data")}>
              Данные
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

        {/* Sub-tabs for forecast */}
        {mainTab === "forecast" && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {FORECAST_TABS.map(t => (
              <button key={t.key} style={pill(forecastTab === t.key)} onClick={() => setForecastTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      {mainTab === "analytics" && (
        <>
          {subTab !== "scores" && subTab !== "second" && (
            <KPIs data={consultants} filter={filter} months={months} />
          )}
          {subTab === "conv" && (
            <ConvChart data={consultants} filter={filter} months={months} />
          )}
          {subTab === "teams" && (
            <StatsTable data={consultants} filter={filter} months={months} mode="teams" />
          )}
          {subTab === "consultants" && (
            <StatsTable data={consultants} filter={filter} months={months} mode="consultants" />
          )}
          {subTab === "pconv" && (
            <PConvTable data={consultants} />
          )}
          {subTab === "second" && (
            <SecondMeetingTable data={consultants} filter={filter} months={months} />
          )}
          {subTab === "scores" && (
            <ScoresTab data={consultants} scoresData={scores} />
          )}
        </>
      )}

      {mainTab === "forecast" && forecastTab === "scenario" && (
        <ForecastTab filter={filter} histHot={histHot} histCold={histCold} />
      )}

      {mainTab === "forecast" && forecastTab === "dynamic" && (
        <ForecastDynamicTab data={consultants} filter={filter} />
      )}

      {mainTab === "data" && (
        <DataUpload
          consultants={consultants}
          setConsultants={setConsultants}
          setHistHot={setHistHot}
          setHistCold={setHistCold}
          scores={scores}
          setScores={setScores}
          resetToDefaults={resetToDefaults}
          isCustom={isCustom}
        />
      )}
    </div>
  );
}
