import { useState, useMemo } from "react";
import { DEFAULT_SCENARIOS, FORECAST_MONTHS, MNS } from "../constants";
import { addMo, fmL } from "../utils/dateUtils";
import { card, kpiCard } from "../utils/styles";

// Deep copy DEFAULT_SCENARIOS so each scenario has independent state
function copyScenarios() {
  const result = {};
  for (const key of Object.keys(DEFAULT_SCENARIOS)) {
    const s = DEFAULT_SCENARIOS[key];
    result[key] = {
      ...s,
      hotCycle: [...s.hotCycle],
      coldCycle: [...s.coldCycle],
      seasonality: [...s.seasonality],
    };
  }
  return result;
}

// Calculate forecast for a single source type (hot or cold)
function calcForecast(histData, futureMeetings, conv, cycle, seasonality) {
  const forecastSet = new Set(FORECAST_MONTHS);
  const totals = {};
  FORECAST_MONTHS.forEach((m) => (totals[m] = 0));

  // A. Tails from historical meetings
  for (const [histMonth, meetings] of Object.entries(histData)) {
    const expectedSales = meetings * (conv / 100);
    for (let n = 0; n <= 8; n++) {
      const targetMonth = addMo(histMonth, n);
      if (forecastSet.has(targetMonth)) {
        const monthIndex = parseInt(targetMonth.split("-")[1], 10) - 1;
        const seas = seasonality[monthIndex] ?? 1;
        totals[targetMonth] += expectedSales * (cycle[n] / 100) * seas;
      }
    }
  }

  // B. Sales from future meetings
  for (const forecastMonth of FORECAST_MONTHS) {
    const expectedSales = futureMeetings * (conv / 100);
    for (let n = 0; n <= 8; n++) {
      const targetMonth = addMo(forecastMonth, n);
      if (forecastSet.has(targetMonth)) {
        const monthIndex = parseInt(targetMonth.split("-")[1], 10) - 1;
        const seas = seasonality[monthIndex] ?? 1;
        totals[targetMonth] += expectedSales * (cycle[n] / 100) * seas;
      }
    }
  }

  return totals;
}

function computeForecast(scenario, filter, histHot, histCold) {
  const {
    hotConv, coldConv,
    hotMeetings, coldMeetings,
    hotCycle, coldCycle,
    seasonality,
  } = scenario;

  const totals = {};
  FORECAST_MONTHS.forEach((m) => (totals[m] = 0));

  if (filter === "all" || filter === "hot") {
    const hotTotals = calcForecast(histHot, hotMeetings, hotConv, hotCycle, seasonality);
    FORECAST_MONTHS.forEach((m) => (totals[m] += hotTotals[m]));
  }

  if (filter === "all" || filter === "cold") {
    const coldTotals = calcForecast(histCold, coldMeetings, coldConv, coldCycle, seasonality);
    FORECAST_MONTHS.forEach((m) => (totals[m] += coldTotals[m]));
  }

  return totals;
}

function getTotalSales(forecast) {
  return Object.values(forecast).reduce((a, b) => a + b, 0);
}

export default function ForecastTab({ filter, histHot, histCold }) {
  const [activeScenario, setActiveScenario] = useState("realistic");
  const [scenarios, setScenarios] = useState(copyScenarios);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const scenario = scenarios[activeScenario];
  const scenarioColor = scenario.color;

  // Compute forecast for all three scenarios (for cards) and active scenario (for table)
  const forecasts = useMemo(() => {
    const result = {};
    for (const key of Object.keys(scenarios)) {
      result[key] = computeForecast(scenarios[key], filter, histHot, histCold);
    }
    return result;
  }, [scenarios, filter, histHot, histCold]);

  const activeForecast = forecasts[activeScenario];

  // Q2 = Apr+May+Jun, Q3 = Jul+Aug+Sep
  const q2Sum = ["2026-04", "2026-05", "2026-06"].reduce((a, m) => a + (activeForecast[m] || 0), 0);
  const q3Sum = ["2026-07", "2026-08", "2026-09"].reduce((a, m) => a + (activeForecast[m] || 0), 0);
  const grandTotal = getTotalSales(activeForecast);

  function updateScenario(key, value) {
    setScenarios((prev) => ({
      ...prev,
      [activeScenario]: { ...prev[activeScenario], [key]: value },
    }));
  }

  function updateCycleValue(type, index, value) {
    const arr = [...scenario[type]];
    arr[index] = parseFloat(value) || 0;
    updateScenario(type, arr);
  }

  function updateSeasonality(index, value) {
    const arr = [...scenario.seasonality];
    arr[index] = parseFloat(value) || 0;
    updateScenario("seasonality", arr);
  }

  const cycleSum = (arr) => arr.reduce((a, b) => a + b, 0).toFixed(1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Scenario cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {Object.entries(scenarios).map(([key, sc]) => {
          const isActive = key === activeScenario;
          const total = getTotalSales(forecasts[key]);
          return (
            <div
              key={key}
              onClick={() => setActiveScenario(key)}
              style={{
                ...kpiCard,
                cursor: "pointer",
                border: isActive
                  ? `2px solid ${sc.color}`
                  : "2px solid transparent",
                transition: "border 0.15s",
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: sc.color, marginBottom: 4 }}>
                {sc.name}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>
                {total.toFixed(1)}
              </div>
              <div style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
                Конв: {sc.hotConv}%/{sc.coldConv}%, Встречи: {sc.hotMeetings}+{sc.coldMeetings}/мес
              </div>
            </div>
          );
        })}
      </div>

      {/* Settings block */}
      <div style={{ ...card, padding: 0, overflow: "hidden" }}>
        {/* Settings header */}
        <div
          onClick={() => setSettingsOpen((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.75rem 1.25rem",
            borderLeft: `3px solid ${scenarioColor}`,
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            Настройки сценария «{scenario.name}»
          </span>
          <span
            style={{
              fontSize: 12,
              transition: "transform 0.2s",
              transform: settingsOpen ? "rotate(180deg)" : "rotate(0deg)",
              display: "inline-block",
            }}
          >
            ▾
          </span>
        </div>

        {settingsOpen && (
          <div style={{ padding: "1rem 1.25rem", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
            {/* 1. Конверсия */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10, color: "var(--color-text-secondary)" }}>
                Конверсия
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>
                    Горячие встречи → продажа: <strong>{scenario.hotConv}%</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={0.5}
                    value={scenario.hotConv}
                    onChange={(e) => updateScenario("hotConv", parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: scenarioColor }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>
                    Холодные встречи → продажа: <strong>{scenario.coldConv}%</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={0.1}
                    value={scenario.coldConv}
                    onChange={(e) => updateScenario("coldConv", parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: scenarioColor }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Количество встреч */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10, color: "var(--color-text-secondary)" }}>
                Количество встреч в месяц
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>
                    Горячие: <strong>{scenario.hotMeetings}</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={scenario.hotMeetings}
                    onChange={(e) => updateScenario("hotMeetings", parseInt(e.target.value, 10))}
                    style={{ width: "100%", accentColor: scenarioColor }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>
                    Холодные: <strong>{scenario.coldMeetings}</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={300}
                    step={5}
                    value={scenario.coldMeetings}
                    onChange={(e) => updateScenario("coldMeetings", parseInt(e.target.value, 10))}
                    style={{ width: "100%", accentColor: scenarioColor }}
                  />
                </div>
              </div>
            </div>

            {/* 3. Цикл сделки */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10, color: "var(--color-text-secondary)" }}>
                Цикл сделки (распределение по месяцам, %)
              </div>
              {[
                { label: "Горячие", field: "hotCycle" },
                { label: "Холодные", field: "coldCycle" },
              ].map(({ label, field }) => (
                <div key={field} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, marginBottom: 6, color: "var(--color-text-secondary)" }}>{label}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {scenario[field].map((val, i) => (
                      <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                        <span style={{ fontSize: 9, color: "var(--color-text-secondary)", marginBottom: 2 }}>
                          +{i}
                        </span>
                        <input
                          type="number"
                          value={val}
                          step={0.1}
                          onChange={(e) => updateCycleValue(field, i, e.target.value)}
                          style={{
                            width: 50,
                            fontSize: 11,
                            textAlign: "center",
                            padding: "2px 4px",
                            border: "1px solid var(--color-border-tertiary)",
                            borderRadius: 4,
                            background: "var(--color-background-secondary)",
                            color: "var(--color-text-primary)",
                          }}
                        />
                      </div>
                    ))}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <span style={{ fontSize: 9, color: "var(--color-text-secondary)", marginBottom: 2 }}>сумма</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          width: 50,
                          textAlign: "center",
                          color: Math.abs(parseFloat(cycleSum(scenario[field])) - 100) < 0.5
                            ? "var(--color-text-primary)"
                            : "#E24B4A",
                        }}
                      >
                        {cycleSum(scenario[field])}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 4. Сезонность */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10, color: "var(--color-text-secondary)" }}>
                Сезонность
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {scenario.seasonality.map((val, i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <span style={{ fontSize: 9, color: "var(--color-text-secondary)", marginBottom: 2 }}>
                      {MNS[i]}
                    </span>
                    <input
                      type="number"
                      value={val}
                      step={0.1}
                      onChange={(e) => updateSeasonality(i, e.target.value)}
                      style={{
                        width: 50,
                        fontSize: 11,
                        textAlign: "center",
                        padding: "2px 4px",
                        border: "1px solid var(--color-border-tertiary)",
                        borderRadius: 4,
                        background: "var(--color-background-secondary)",
                        color: "var(--color-text-primary)",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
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
                  minWidth: 80,
                }}
              >
                Показатель
              </th>
              {/* Monthly columns */}
              {FORECAST_MONTHS.map((m) => {
                const monthIndex = parseInt(m.split("-")[1], 10) - 1;
                const seas = scenario.seasonality[monthIndex] ?? 1;
                return (
                  <th
                    key={m}
                    style={{
                      padding: "8px 10px",
                      fontSize: 11,
                      fontWeight: 600,
                      textAlign: "right",
                      borderBottom: "1px solid var(--color-border-tertiary)",
                      background: "#fffbe6",
                      whiteSpace: "nowrap",
                      minWidth: 70,
                    }}
                  >
                    <div>{fmL(m)}</div>
                    {seas !== 1 && (
                      <div
                        style={{
                          fontSize: 9,
                          fontWeight: 400,
                          color: seas > 1 ? "#1D9E75" : "#EF9F27",
                          marginTop: 1,
                        }}
                      >
                        ×{seas}
                      </div>
                    )}
                  </th>
                );
              })}
              {/* Q2 column */}
              <th
                style={{
                  padding: "8px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "right",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "#f0f7ff",
                  whiteSpace: "nowrap",
                  minWidth: 70,
                }}
              >
                Q2'26
              </th>
              {/* Q3 column */}
              <th
                style={{
                  padding: "8px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "right",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "#f0f7ff",
                  whiteSpace: "nowrap",
                  minWidth: 70,
                }}
              >
                Q3'26
              </th>
              {/* Total column */}
              <th
                style={{
                  padding: "8px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  textAlign: "right",
                  borderBottom: "1px solid var(--color-border-tertiary)",
                  background: "var(--color-background-secondary)",
                  whiteSpace: "nowrap",
                  minWidth: 70,
                }}
              >
                Итого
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
              {FORECAST_MONTHS.map((m) => (
                <td
                  key={m}
                  style={{
                    padding: "8px 10px",
                    fontSize: 14,
                    fontWeight: 500,
                    textAlign: "right",
                    borderBottom: "0.5px solid var(--color-border-tertiary)",
                    background: "#fffbe6",
                  }}
                >
                  {(activeForecast[m] || 0).toFixed(1)}
                </td>
              ))}
              <td
                style={{
                  padding: "8px 10px",
                  fontSize: 14,
                  fontWeight: 500,
                  textAlign: "right",
                  borderBottom: "0.5px solid var(--color-border-tertiary)",
                  background: "#f0f7ff",
                }}
              >
                {q2Sum.toFixed(1)}
              </td>
              <td
                style={{
                  padding: "8px 10px",
                  fontSize: 14,
                  fontWeight: 500,
                  textAlign: "right",
                  borderBottom: "0.5px solid var(--color-border-tertiary)",
                  background: "#f0f7ff",
                }}
              >
                {q3Sum.toFixed(1)}
              </td>
              <td
                style={{
                  padding: "8px 10px",
                  fontSize: 14,
                  fontWeight: 500,
                  textAlign: "right",
                  borderBottom: "0.5px solid var(--color-border-tertiary)",
                  background: "var(--color-background-secondary)",
                }}
              >
                {grandTotal.toFixed(1)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Parameters note */}
      <div
        style={{
          opacity: 0.5,
          fontSize: 11,
          lineHeight: 1.6,
          color: "var(--color-text-secondary)",
        }}
      >
        <div>
          Конверсия: горячие {scenario.hotConv}%, холодные {scenario.coldConv}%.
          Встреч/мес: горячие {scenario.hotMeetings}, холодные {scenario.coldMeetings}.
        </div>
        <div>
          Цикл горячих: [{scenario.hotCycle.join(", ")}]% (сумма {cycleSum(scenario.hotCycle)}%).
          Цикл холодных: [{scenario.coldCycle.join(", ")}]% (сумма {cycleSum(scenario.coldCycle)}%).
        </div>
        <div>
          Методология: учитываются хвосты исторических встреч (с {Object.keys(histHot)[0]} по{" "}
          {Object.keys(histHot).at(-1)}) и будущие встречи за каждый прогнозный месяц.
          Сезонность применяется к целевому месяцу закрытия сделки.
          {filter !== "all" && ` Фильтр: только ${filter === "hot" ? "горячие" : "холодные"} встречи.`}
        </div>
      </div>
    </div>
  );
}
