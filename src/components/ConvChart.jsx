import { useState, useMemo } from "react";
import { gM, gS, cv } from "../utils/convUtils";
import { fmL, fmQ, getQuarters } from "../utils/dateUtils";
import { card, pill } from "../utils/styles";
import { TEAMS, TC } from "../constants";

const W = 800;
const H = 300;
const PAD = { left: 40, right: 20, top: 40, bottom: 40 };
const CHART_W = W - PAD.left - PAD.right;
const CHART_H = H - PAD.top - PAD.bottom;

function buildPoints(data, filter, periods, teamFilter) {
  return periods.map(({ label, months }) => {
    let totalM = 0;
    let totalS = 0;
    data.forEach(d => {
      if (teamFilter && d.team !== teamFilter) return;
      const mObj = gM(d, filter);
      const sObj = gS(d, filter);
      months.forEach(m => {
        totalM += mObj[m] || 0;
        totalS += sObj[m] || 0;
      });
    });
    return { label, months, meetings: totalM, sales: totalS, rate: cv(totalM, totalS) };
  });
}

function scaleY(rate, minR, maxR) {
  if (maxR === minR) return CHART_H / 2;
  return CHART_H - ((rate - minR) / (maxR - minR)) * CHART_H;
}

export default function ConvChart({ data, filter, months }) {
  const [mode, setMode] = useState("months");
  const [enabledTeams, setEnabledTeams] = useState(new Set(TEAMS));
  const [hoveredLine, setHoveredLine] = useState(null);

  const periods = useMemo(() => {
    if (mode === "months") {
      return months.map(m => ({ label: fmL(m), months: [m] }));
    }
    return getQuarters(months);
  }, [mode, months]);

  const totalPoints = useMemo(
    () => buildPoints(data, filter, periods, null),
    [data, filter, periods]
  );

  const teamPoints = useMemo(() => {
    const result = {};
    TEAMS.forEach(t => {
      result[t] = buildPoints(data, filter, periods, t);
    });
    return result;
  }, [data, filter, periods]);

  const allRates = useMemo(() => {
    const rates = totalPoints.map(p => p.rate);
    TEAMS.forEach(t => {
      if (enabledTeams.has(t)) {
        teamPoints[t].forEach(p => rates.push(p.rate));
      }
    });
    return rates.filter(r => r > 0);
  }, [totalPoints, teamPoints, enabledTeams]);

  const minR = allRates.length ? Math.max(0, Math.min(...allRates) - 2) : 0;
  const maxR = allRates.length ? Math.max(...allRates) + 2 : 100;

  const n = periods.length;
  const xOf = (i) => (n <= 1 ? CHART_W / 2 : (i / (n - 1)) * CHART_W);
  const yOf = (rate) => scaleY(rate, minR, maxR);

  function polyline(points) {
    return points
      .map((p, i) => `${xOf(i)},${yOf(p.rate)}`)
      .join(" ");
  }

  function toggleTeam(t) {
    setEnabledTeams(prev => {
      const next = new Set(prev);
      if (next.has(t)) {
        if (next.size > 1) next.delete(t);
      } else {
        next.add(t);
      }
      return next;
    });
  }

  const labelCount = Math.min(n, mode === "months" ? 12 : 8);
  const step = Math.max(1, Math.floor(n / labelCount));
  const xLabels = periods
    .map((p, i) => ({ label: p.label, i }))
    .filter((_, i) => i % step === 0 || i === n - 1);

  // Y-axis grid lines
  const gridCount = 4;
  const gridLines = Array.from({ length: gridCount + 1 }, (_, i) => {
    const rate = minR + ((maxR - minR) * i) / gridCount;
    const y = yOf(rate);
    return { y, rate };
  });

  return (
    <div style={{ ...card, marginTop: "1rem" }}>
      {/* Header row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600 }}>Динамика конверсии</span>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Team toggles */}
          {TEAMS.map(t => (
            <button
              key={t}
              onClick={() => toggleTeam(t)}
              title={t}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 10px",
                borderRadius: 16,
                border: `1.5px solid ${TC[t]}`,
                background: enabledTeams.has(t) ? TC[t] + "22" : "transparent",
                color: enabledTeams.has(t) ? TC[t] : "var(--color-text-secondary)",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
                transition: "all 0.15s",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: enabledTeams.has(t) ? TC[t] : "var(--color-border-tertiary)",
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
              {t}
            </button>
          ))}

          {/* Mode pill toggle */}
          <div style={{ display: "flex", gap: 4, marginLeft: 8 }}>
            {["months", "quarters"].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={pill(mode === m)}
              >
                {m === "months" ? "Месяцы" : "Кварталы"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Chart */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
      >
        <g transform={`translate(${PAD.left},${PAD.top})`}>
          {/* Grid lines */}
          {gridLines.map(({ y, rate }, idx) => (
            <g key={idx}>
              <line
                x1={0}
                y1={y}
                x2={CHART_W}
                y2={y}
                stroke="var(--color-border-tertiary)"
                strokeWidth={0.5}
                strokeDasharray="3 3"
              />
              <text
                x={-4}
                y={y + 3}
                textAnchor="end"
                fontSize={9}
                fill="var(--color-text-secondary)"
              >
                {rate.toFixed(0)}%
              </text>
            </g>
          ))}

          {/* X-axis labels */}
          {xLabels.map(({ label, i }) => (
            <text
              key={i}
              x={xOf(i)}
              y={CHART_H + 18}
              textAnchor="middle"
              fontSize={10}
              fill="var(--color-text-secondary)"
            >
              {label}
            </text>
          ))}

          {/* Team dashed lines */}
          {TEAMS.map(t => {
            if (!enabledTeams.has(t)) return null;
            const pts = teamPoints[t];
            const isHovered = hoveredLine === t;
            const isDimmed =
              hoveredLine !== null && hoveredLine !== t && hoveredLine !== "total";
            return (
              <polyline
                key={t}
                points={polyline(pts)}
                fill="none"
                stroke={TC[t]}
                strokeWidth={isHovered ? 2 : 1.5}
                strokeDasharray="5 3"
                opacity={isDimmed ? 0.12 : 1}
                style={{ transition: "opacity 0.2s" }}
              />
            );
          })}

          {/* Total bold line */}
          {(() => {
            const isDimmed = hoveredLine !== null && hoveredLine !== "total";
            return (
              <polyline
                points={polyline(totalPoints)}
                fill="none"
                stroke="var(--color-text-primary)"
                strokeWidth={2.5}
                opacity={isDimmed ? 0.12 : 1}
                style={{ transition: "opacity 0.2s" }}
              />
            );
          })()}

          {/* Total dots + labels */}
          {totalPoints.map((p, i) => {
            const x = xOf(i);
            const y = yOf(p.rate);
            const isDimmed = hoveredLine !== null && hoveredLine !== "total";
            return (
              <g key={i} opacity={isDimmed ? 0.12 : 1} style={{ transition: "opacity 0.2s" }}>
                <text
                  x={x}
                  y={y - 7}
                  textAnchor="middle"
                  fontSize={9}
                  fontWeight={500}
                  fill="var(--color-text-primary)"
                >
                  {p.rate.toFixed(1)}%
                </text>
                <circle cx={x} cy={y} r={4} fill="var(--color-background-primary)" stroke="var(--color-text-primary)" strokeWidth={2}>
                  <title>
                    {p.label}: {p.meetings} встр → {p.sales} прод
                  </title>
                </circle>
              </g>
            );
          })}

          {/* Team dots (no labels to avoid clutter) */}
          {TEAMS.map(t => {
            if (!enabledTeams.has(t)) return null;
            const pts = teamPoints[t];
            const isDimmed =
              hoveredLine !== null && hoveredLine !== t && hoveredLine !== "total";
            return pts.map((p, i) => {
              const x = xOf(i);
              const y = yOf(p.rate);
              return (
                <circle
                  key={`${t}-${i}`}
                  cx={x}
                  cy={y}
                  r={3}
                  fill="var(--color-background-primary)"
                  stroke={TC[t]}
                  strokeWidth={1.5}
                  opacity={isDimmed ? 0.12 : 1}
                  style={{ transition: "opacity 0.2s" }}
                >
                  <title>
                    {t} {p.label}: {p.meetings} встр → {p.sales} прод
                  </title>
                </circle>
              );
            });
          })}
        </g>
      </svg>

      {/* Legend */}
      <div
        style={{
          display: "flex",
          gap: 16,
          marginTop: 8,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {/* Total legend item */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            cursor: "pointer",
            opacity: hoveredLine !== null && hoveredLine !== "total" ? 0.4 : 1,
            transition: "opacity 0.2s",
          }}
          onMouseEnter={() => setHoveredLine("total")}
          onMouseLeave={() => setHoveredLine(null)}
        >
          <svg width={20} height={10}>
            <line x1={0} y1={5} x2={20} y2={5} stroke="var(--color-text-primary)" strokeWidth={2.5} />
            <circle cx={10} cy={5} r={3.5} fill="var(--color-background-primary)" stroke="var(--color-text-primary)" strokeWidth={2} />
          </svg>
          <span style={{ fontSize: 11, color: "var(--color-text-primary)" }}>Всего</span>
        </div>

        {TEAMS.map(t => (
          <div
            key={t}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer",
              opacity:
                !enabledTeams.has(t)
                  ? 0.3
                  : hoveredLine !== null && hoveredLine !== t
                  ? 0.4
                  : 1,
              transition: "opacity 0.2s",
            }}
            onMouseEnter={() => enabledTeams.has(t) && setHoveredLine(t)}
            onMouseLeave={() => setHoveredLine(null)}
          >
            <svg width={20} height={10}>
              <line
                x1={0}
                y1={5}
                x2={20}
                y2={5}
                stroke={TC[t]}
                strokeWidth={1.5}
                strokeDasharray="5 3"
              />
              <circle cx={10} cy={5} r={3} fill="var(--color-background-primary)" stroke={TC[t]} strokeWidth={1.5} />
            </svg>
            <span style={{ fontSize: 11, color: TC[t] }}>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
