import { useState } from "react";
import { card } from "../utils/styles";
import PdfDropZone from "./PdfDropZone";
import { ConsultantPreview, AggregatePreview, ScoresPreview } from "./DataPreview";
import { parseConsultantPdf, mergeConsultantData } from "../parsers/consultantParser";
import { parseAggregatePdf } from "../parsers/aggregateParser";
import { parseScoresPdf } from "../parsers/scoresParser";

export default function DataUpload({
  consultants,
  setConsultants,
  setHistHot,
  setHistCold,
  scores,
  setScores,
  resetToDefaults,
  isCustom,
}) {
  // Section 1: Consultants
  const [allStatus, setAllStatus] = useState("idle");
  const [allFileName, setAllFileName] = useState(null);
  const [allParsed, setAllParsed] = useState(null);
  const [hotStatus, setHotStatus] = useState("idle");
  const [hotFileName, setHotFileName] = useState(null);
  const [hotParsed, setHotParsed] = useState(null);
  const [mergedPreview, setMergedPreview] = useState(null);
  const [mergeWarnings, setMergeWarnings] = useState([]);

  // Section 2: Aggregate
  const [aggStatus, setAggStatus] = useState("idle");
  const [aggFileName, setAggFileName] = useState(null);
  const [aggParsed, setAggParsed] = useState(null);

  // Section 3: Scores
  const [scStatus, setScStatus] = useState("idle");
  const [scFileName, setScFileName] = useState(null);
  const [scParsed, setScParsed] = useState(null);
  const [scPeriodStart, setScPeriodStart] = useState("");
  const [scPeriodEnd, setScPeriodEnd] = useState("");

  // General warnings
  const [generalWarnings, setGeneralWarnings] = useState([]);

  // --- Section 1: Consultant PDFs ---
  async function handleAllPdf(file) {
    setAllFileName(file.name);
    setAllStatus("parsing");
    try {
      const result = await parseConsultantPdf(file, false);
      setAllParsed(result);
      setAllStatus("success");
      if (result.warnings.length > 0) {
        setGeneralWarnings((prev) => [...prev, ...result.warnings]);
      }
      // Try merge if both are ready
      tryMerge(result, hotParsed);
    } catch (e) {
      setAllStatus("error");
      setGeneralWarnings((prev) => [...prev, `Ошибка парсинга: ${e.message}`]);
    }
  }

  async function handleHotPdf(file) {
    setHotFileName(file.name);
    setHotStatus("parsing");
    try {
      const result = await parseConsultantPdf(file, true);
      setHotParsed(result);
      setHotStatus("success");
      if (result.warnings.length > 0) {
        setGeneralWarnings((prev) => [...prev, ...result.warnings]);
      }
      tryMerge(allParsed, result);
    } catch (e) {
      setHotStatus("error");
      setGeneralWarnings((prev) => [...prev, `Ошибка парсинга: ${e.message}`]);
    }
  }

  function tryMerge(allData, hotData) {
    if (!allData && !hotData) return;
    const { data, warnings } = mergeConsultantData(
      allData,
      hotData,
      consultants
    );
    setMergedPreview(data);
    setMergeWarnings(warnings);
  }

  function applyConsultants() {
    if (mergedPreview) {
      setConsultants(mergedPreview);
      setGeneralWarnings([]);
    }
  }

  // --- Section 2: Aggregate PDF ---
  async function handleAggregatePdf(file) {
    setAggFileName(file.name);
    setAggStatus("parsing");
    try {
      const result = await parseAggregatePdf(file);
      setAggParsed(result);
      setAggStatus("success");
      if (result.warnings.length > 0) {
        setGeneralWarnings((prev) => [...prev, ...result.warnings]);
      }
    } catch (e) {
      setAggStatus("error");
      setGeneralWarnings((prev) => [...prev, `Ошибка парсинга: ${e.message}`]);
    }
  }

  function applyAggregate() {
    if (aggParsed) {
      if (Object.keys(aggParsed.hot).length > 0) setHistHot(aggParsed.hot);
      if (Object.keys(aggParsed.cold).length > 0) setHistCold(aggParsed.cold);
    }
  }

  // --- Section 3: Scores PDF ---
  async function handleScoresPdf(file) {
    setScFileName(file.name);
    setScStatus("parsing");
    try {
      const result = await parseScoresPdf(file);
      setScParsed(result);
      setScStatus("success");
      if (result.warnings.length > 0) {
        setGeneralWarnings((prev) => [...prev, ...result.warnings]);
      }
    } catch (e) {
      setScStatus("error");
      setGeneralWarnings((prev) => [...prev, `Ошибка парсинга: ${e.message}`]);
    }
  }

  function applyScores() {
    if (scParsed && scPeriodStart && scPeriodEnd) {
      const period = `${scPeriodStart}_${scPeriodEnd}`;
      const startParts = scPeriodStart.split("-");
      const endParts = scPeriodEnd.split("-");
      const ML = {
        "01": "янв", "02": "фев", "03": "мар", "04": "апр",
        "05": "май", "06": "июн", "07": "июл", "08": "авг",
        "09": "сен", "10": "окт", "11": "ноя", "12": "дек",
      };
      const label = `${parseInt(startParts[2], 10)}–${parseInt(endParts[2], 10)} ${ML[endParts[1]] || endParts[1]}`;

      const newEntry = {
        period,
        label,
        scores: scParsed.scores,
      };

      // Add to existing scores (replace if same period exists)
      const updated = scores.filter((s) => s.period !== period);
      updated.push(newEntry);
      updated.sort((a, b) => a.period.localeCompare(b.period));
      setScores(updated);
    }
  }

  const btnStyle = (color = "var(--color-text-primary)") => ({
    padding: "6px 16px",
    borderRadius: 8,
    border: `1px solid ${color}`,
    background: "transparent",
    color,
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 500,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Warnings */}
      {generalWarnings.length > 0 && (
        <div
          style={{
            ...card,
            borderLeft: "3px solid #EF9F27",
            background: "#fffbe6",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "#EF9F27" }}>
            Предупреждения
          </div>
          {generalWarnings.map((w, i) => (
            <div key={i} style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 2 }}>
              {w}
            </div>
          ))}
          <button
            onClick={() => setGeneralWarnings([])}
            style={{ ...btnStyle("var(--color-text-secondary)"), marginTop: 8, fontSize: 10 }}
          >
            Очистить
          </button>
        </div>
      )}

      {/* Reset button */}
      {isCustom && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button onClick={resetToDefaults} style={btnStyle("#E24B4A")}>
            Сбросить к дефолтным данным
          </button>
        </div>
      )}

      {/* Section 1: Consultant data */}
      <div style={card}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
          1. Встречи и продажи по консультантам
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
          }}
        >
          <PdfDropZone
            label="Все встречи и продажи"
            onFile={handleAllPdf}
            status={allStatus}
            fileName={allFileName}
          />
          <PdfDropZone
            label="Горячие встречи и продажи"
            onFile={handleHotPdf}
            status={hotStatus}
            fileName={hotFileName}
          />
        </div>

        {mergedPreview && (
          <>
            <ConsultantPreview data={mergedPreview} />
            {mergeWarnings.length > 0 && (
              <div style={{ marginTop: 8 }}>
                {mergeWarnings.map((w, i) => (
                  <div key={i} style={{ fontSize: 10, color: "#EF9F27" }}>
                    {w}
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={applyConsultants} style={btnStyle("#1D9E75")}>
                Применить данные консультантов
              </button>
            </div>
          </>
        )}
      </div>

      {/* Section 2: Aggregate meetings */}
      <div style={card}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
          2. Агрегированные встречи для прогноза
        </div>
        <PdfDropZone
          label="Горячие и холодные встречи (агрегат)"
          onFile={handleAggregatePdf}
          status={aggStatus}
          fileName={aggFileName}
        />
        {aggParsed && (
          <>
            <AggregatePreview hot={aggParsed.hot} cold={aggParsed.cold} />
            <div style={{ marginTop: 12 }}>
              <button onClick={applyAggregate} style={btnStyle("#1D9E75")}>
                Применить агрегированные данные
              </button>
            </div>
          </>
        )}
      </div>

      {/* Section 3: Scores */}
      <div style={card}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
          3. Оценки встреч
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: 12,
            alignItems: "start",
          }}
        >
          <PdfDropZone
            label="Оценки встреч за период"
            onFile={handleScoresPdf}
            status={scStatus}
            fileName={scFileName}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div>
              <label style={{ fontSize: 11, display: "block", marginBottom: 2, color: "var(--color-text-secondary)" }}>
                Начало периода
              </label>
              <input
                type="date"
                value={scPeriodStart}
                onChange={(e) => setScPeriodStart(e.target.value)}
                style={{
                  fontSize: 12,
                  padding: "4px 8px",
                  border: "1px solid var(--color-border-tertiary)",
                  borderRadius: 6,
                  background: "var(--color-background-secondary)",
                  color: "var(--color-text-primary)",
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, display: "block", marginBottom: 2, color: "var(--color-text-secondary)" }}>
                Конец периода
              </label>
              <input
                type="date"
                value={scPeriodEnd}
                onChange={(e) => setScPeriodEnd(e.target.value)}
                style={{
                  fontSize: 12,
                  padding: "4px 8px",
                  border: "1px solid var(--color-border-tertiary)",
                  borderRadius: 6,
                  background: "var(--color-background-secondary)",
                  color: "var(--color-text-primary)",
                }}
              />
            </div>
          </div>
        </div>
        {scParsed && (
          <>
            <ScoresPreview scores={scParsed.scores} />
            <div style={{ marginTop: 12 }}>
              <button
                onClick={applyScores}
                disabled={!scPeriodStart || !scPeriodEnd}
                style={{
                  ...btnStyle("#1D9E75"),
                  opacity: !scPeriodStart || !scPeriodEnd ? 0.4 : 1,
                }}
              >
                Добавить оценки за период
              </button>
            </div>
          </>
        )}
      </div>

      {/* Current data info */}
      <div style={{ ...card, background: "var(--color-background-secondary)" }}>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
          Текущие данные
        </div>
        <div style={{ fontSize: 11, color: "var(--color-text-secondary)", lineHeight: 1.8 }}>
          <div>Консультантов: {consultants.length}</div>
          <div>
            Месяцев:{" "}
            {(() => {
              const months = new Set();
              consultants.forEach((d) =>
                Object.keys(d.meetings || {}).forEach((m) => months.add(m))
              );
              const sorted = [...months].sort();
              return `${sorted.length} (${sorted[0] || "—"} — ${sorted[sorted.length - 1] || "—"})`;
            })()}
          </div>
          <div>Периодов оценок: {scores.length}</div>
          <div>
            Источник: {isCustom ? "Загруженные данные (localStorage)" : "Дефолтные данные (код)"}
          </div>
        </div>
      </div>
    </div>
  );
}
