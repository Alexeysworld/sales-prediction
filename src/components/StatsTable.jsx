import { useState, useMemo } from "react";
import { gM, gS, cv } from "../utils/convUtils";
import { fmL, fmQ, getQuarters } from "../utils/dateUtils";
import { card, pill, th2, td2 } from "../utils/styles";
import { TEAMS, TC } from "../constants";

// ── helpers ────────────────────────────────────────────────────────────────

function sumPeriodM(d, filter, periodMonths) {
  const mObj = gM(d, filter);
  return periodMonths.reduce((s, m) => s + (mObj[m] || 0), 0);
}

function sumPeriodS(d, filter, periodMonths) {
  const sObj = gS(d, filter);
  return periodMonths.reduce((s, m) => s + (sObj[m] || 0), 0);
}

// Build aggregated team row data (summed across all consultants in the team)
function buildTeamRow(team, data, filter, periods) {
  const members = data.filter(d => d.team === team);
  return periods.map(({ months: pMonths }) => {
    let totalM = 0;
    let totalS = 0;
    members.forEach(d => {
      totalM += sumPeriodM(d, filter, pMonths);
      totalS += sumPeriodS(d, filter, pMonths);
    });
    return { meetings: totalM, sales: totalS, conv: cv(totalM, totalS) };
  });
}

// Build consultant row data
function buildConsultantRow(d, filter, periods) {
  return periods.map(({ months: pMonths }) => {
    const totalM = sumPeriodM(d, filter, pMonths);
    const totalS = sumPeriodS(d, filter, pMonths);
    return { meetings: totalM, sales: totalS, conv: cv(totalM, totalS) };
  });
}

// Build "Всего" aggregate row across all provided row data arrays
function buildTotalRow(rows) {
  if (!rows.length) return [];
  const len = rows[0].cells.length;
  return Array.from({ length: len }, (_, i) => {
    const totalM = rows.reduce((s, r) => s + r.cells[i].meetings, 0);
    const totalS = rows.reduce((s, r) => s + r.cells[i].sales, 0);
    return { meetings: totalM, sales: totalS, conv: cv(totalM, totalS) };
  });
}

// Sparkline: returns SVG polyline points string for a 60×20 canvas
function sparklinePoints(convValues) {
  const vals = convValues.filter(v => v != null);
  if (vals.length < 2) return null;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const W = 60;
  const H = 20;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * W;
    const y = H - ((v - min) / range) * H;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return pts.join(" ");
}

// ── sub-components ──────────────────────────────────────────────────────────

function Sparkline({ convValues, color }) {
  const pts = sparklinePoints(convValues);
  if (!pts) {
    return <span style={{ color: "var(--color-text-secondary)", fontSize: 11 }}>—</span>;
  }
  return (
    <svg
      width={60}
      height={20}
      style={{ display: "block", overflow: "visible" }}
    >
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowTrend({ current, previous }) {
  if (previous == null || previous === 0) return null;
  const diff = current - previous;
  if (Math.abs(diff) < 0.01) return null;
  const up = diff > 0;
  return (
    <span
      style={{
        fontSize: 10,
        color: up ? "#1D9E75" : "#E24B4A",
        marginLeft: 3,
      }}
    >
      {up ? "▲" : "▼"}
    </span>
  );
}

function CellContent({ cell, prevCell }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <span style={{ fontSize: 12, fontWeight: 500 }}>
          {cell.meetings === 0 ? "—" : `${cell.conv.toFixed(1)}%`}
        </span>
        {cell.meetings > 0 && (
          <ArrowTrend
            current={cell.conv}
            previous={prevCell ? prevCell.conv : null}
          />
        )}
      </div>
      {cell.meetings > 0 && (
        <span
          style={{
            fontSize: 11,
            color: "var(--color-text-secondary)",
          }}
        >
          {cell.sales} won / {cell.meetings} meet
        </span>
      )}
    </div>
  );
}

// ── main component ──────────────────────────────────────────────────────────

export default function StatsTable({ data, filter, months, mode }) {
  const [viewMode, setViewMode] = useState("months"); // "months" | "quarters"
  const [sort, setSort] = useState({ col: null, dir: "desc" });

  // Compute display periods
  const periods = useMemo(() => {
    if (viewMode === "months") {
      return months.map(m => ({ label: fmL(m), months: [m] }));
    }
    return getQuarters(months);
  }, [viewMode, months]);

  // Sparkline uses monthly periods, excluding last 3 months
  const sparklineMonths = useMemo(() => {
    if (months.length <= 3) return [];
    return months.slice(0, months.length - 3);
  }, [months]);

  const sparklinePeriods = useMemo(
    () => sparklineMonths.map(m => ({ label: fmL(m), months: [m] })),
    [sparklineMonths]
  );

  // Build row objects
  const baseRows = useMemo(() => {
    if (mode === "teams") {
      return TEAMS.map(team => {
        const cells = buildTeamRow(team, data, filter, periods);
        const sparkCells = buildTeamRow(team, data, filter, sparklinePeriods);
        const sparkConvValues = sparkCells.map(c => c.conv);
        const totalM = cells.reduce((s, c) => s + c.meetings, 0);
        const totalS = cells.reduce((s, c) => s + c.sales, 0);
        return {
          key: team,
          label: team,
          team,
          color: TC[team],
          cells,
          sparkConvValues,
          totalM,
          totalS,
          totalConv: cv(totalM, totalS),
        };
      });
    } else {
      return data.map(d => {
        const cells = buildConsultantRow(d, filter, periods);
        const sparkCells = buildConsultantRow(d, filter, sparklinePeriods);
        const sparkConvValues = sparkCells.map(c => c.conv);
        const totalM = cells.reduce((s, c) => s + c.meetings, 0);
        const totalS = cells.reduce((s, c) => s + c.sales, 0);
        return {
          key: d.name,
          label: d.name,
          team: d.team,
          color: TC[d.team],
          cells,
          sparkConvValues,
          totalM,
          totalS,
          totalConv: cv(totalM, totalS),
        };
      });
    }
  }, [mode, data, filter, periods, sparklinePeriods]);

  // "Всего" aggregate row
  const totalRow = useMemo(() => {
    const cells = buildTotalRow(baseRows);
    const totalM = cells.reduce((s, c) => s + c.meetings, 0);
    const totalS = cells.reduce((s, c) => s + c.sales, 0);
    const sparkCells = buildTotalRow(
      baseRows.map(r => ({
        cells: r.sparkConvValues.map((conv, i) => {
          // reconstruct approximate meetings/sales counts for total sparkline
          // we need actual cells — recalculate from sparklinePeriods
          return { meetings: 0, sales: 0 }; // placeholder overridden below
        }),
      }))
    );
    // For total sparkline: build across all rows
    const totalSparkConvValues = sparklinePeriods.map((_, pi) => {
      let tM = 0;
      let tS = 0;
      baseRows.forEach(r => {
        // re-derive from sparklinePeriods
        if (mode === "teams") {
          const members = data.filter(d => d.team === r.team);
          members.forEach(d => {
            tM += sumPeriodM(d, filter, sparklinePeriods[pi].months);
            tS += sumPeriodS(d, filter, sparklinePeriods[pi].months);
          });
        } else {
          const d = data.find(dd => dd.name === r.key);
          if (d) {
            tM += sumPeriodM(d, filter, sparklinePeriods[pi].months);
            tS += sumPeriodS(d, filter, sparklinePeriods[pi].months);
          }
        }
      });
      return cv(tM, tS);
    });

    return {
      cells,
      totalM,
      totalS,
      totalConv: cv(totalM, totalS),
      sparkConvValues: totalSparkConvValues,
    };
  }, [baseRows, sparklinePeriods, mode, data, filter]);

  // Sort
  const sortedRows = useMemo(() => {
    if (sort.col === null) return baseRows;
    return [...baseRows].sort((a, b) => {
      let aVal, bVal;
      if (sort.col === "итого") {
        aVal = a.totalConv;
        bVal = b.totalConv;
      } else {
        const idx = sort.col;
        aVal = a.cells[idx]?.conv ?? 0;
        bVal = b.cells[idx]?.conv ?? 0;
      }
      return sort.dir === "asc" ? aVal - bVal : bVal - aVal;
    });
  }, [baseRows, sort]);

  function handleSort(col) {
    setSort(prev => ({
      col,
      dir: prev.col === col && prev.dir === "desc" ? "asc" : "desc",
    }));
  }

  function sortIndicator(col) {
    if (sort.col !== col) return " ↕";
    return sort.dir === "desc" ? " ↓" : " ↑";
  }

  const stickyFirstCol = {
    position: "sticky",
    left: 0,
    zIndex: 1,
  };

  return (
    <div style={{ ...card, marginTop: "1rem" }}>
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          {mode === "teams" ? "Команды" : "Консультанты"}
        </span>

        {/* Месяцы / Кварталы toggle */}
        <div style={{ display: "flex", gap: 4 }}>
          {["months", "quarters"].map(m => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              style={pill(viewMode === m)}
            >
              {m === "months" ? "Месяцы" : "Кварталы"}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable table wrapper */}
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            borderCollapse: "collapse",
            width: "100%",
            minWidth: 600,
          }}
        >
          <thead>
            <tr>
              {/* First sticky column */}
              <th
                style={{
                  ...th2,
                  ...stickyFirstCol,
                  background: "var(--color-background-primary)",
                  minWidth: mode === "consultants" ? 160 : 80,
                }}
              >
                {mode === "teams" ? "Команда" : "Консультант"}
              </th>

              {/* Period columns */}
              {periods.map((p, i) => (
                <th
                  key={p.label}
                  style={{ ...th2, textAlign: "center", minWidth: 90 }}
                  onClick={() => handleSort(i)}
                >
                  {p.label}
                  <span style={{ color: "var(--color-text-secondary)" }}>
                    {sortIndicator(i)}
                  </span>
                </th>
              ))}

              {/* Итого column */}
              <th
                style={{ ...th2, textAlign: "center", minWidth: 90 }}
                onClick={() => handleSort("итого")}
              >
                Итого
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("итого")}
                </span>
              </th>

              {/* Тренд column */}
              <th style={{ ...th2, textAlign: "center", minWidth: 80 }}>
                Тренд
              </th>
            </tr>
          </thead>

          <tbody>
            {sortedRows.map(row => (
              <tr key={row.key}>
                {/* Sticky first column */}
                <td
                  style={{
                    ...td2,
                    ...stickyFirstCol,
                    background: "var(--color-background-primary)",
                    fontWeight: 600,
                  }}
                >
                  {mode === "consultants" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{row.label}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: row.color,
                          padding: "1px 5px",
                          borderRadius: 8,
                          border: `1px solid ${row.color}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.team}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: row.color }}>{row.label}</span>
                  )}
                </td>

                {/* Period cells */}
                {row.cells.map((cell, i) => (
                  <td key={i} style={{ ...td2, textAlign: "center" }}>
                    <CellContent
                      cell={cell}
                      prevCell={i > 0 ? row.cells[i - 1] : null}
                    />
                  </td>
                ))}

                {/* Итого cell */}
                <td style={{ ...td2, textAlign: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>
                      {row.totalM === 0 ? "—" : `${row.totalConv.toFixed(1)}%`}
                    </span>
                    {row.totalM > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-secondary)",
                        }}
                      >
                        {row.totalS} won / {row.totalM} meet
                      </span>
                    )}
                  </div>
                </td>

                {/* Тренд cell */}
                <td style={{ ...td2, textAlign: "center" }}>
                  <Sparkline convValues={row.sparkConvValues} color={row.color} />
                </td>
              </tr>
            ))}

            {/* Всего aggregate row */}
            <tr>
              <td
                style={{
                  ...td2,
                  ...stickyFirstCol,
                  background: "var(--color-background-secondary)",
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                Всего
              </td>

              {totalRow.cells.map((cell, i) => (
                <td
                  key={i}
                  style={{
                    ...td2,
                    background: "var(--color-background-secondary)",
                    textAlign: "center",
                  }}
                >
                  <CellContent
                    cell={cell}
                    prevCell={i > 0 ? totalRow.cells[i - 1] : null}
                  />
                </td>
              ))}

              {/* Итого cell for Всего */}
              <td
                style={{
                  ...td2,
                  background: "var(--color-background-secondary)",
                  textAlign: "center",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <span style={{ fontSize: 12, fontWeight: 500 }}>
                    {totalRow.totalM === 0 ? "—" : `${totalRow.totalConv.toFixed(1)}%`}
                  </span>
                  {totalRow.totalM > 0 && (
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      {totalRow.totalS} won / {totalRow.totalM} meet
                    </span>
                  )}
                </div>
              </td>

              {/* Тренд cell for Всего */}
              <td
                style={{
                  ...td2,
                  background: "var(--color-background-secondary)",
                  textAlign: "center",
                }}
              >
                <Sparkline
                  convValues={totalRow.sparkConvValues}
                  color="var(--color-text-primary)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
