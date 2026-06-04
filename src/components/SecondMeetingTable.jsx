import { useState, useMemo } from "react";
import { card, th2, td2 } from "../utils/styles";
import { TC } from "../constants";
import { gM } from "../utils/convUtils";

// ── helpers ──────────────────────────────────────────────────────────────────

// Heatmap tuned for second-meeting conversion (typically far higher than
// sale conversion, so the thresholds are spread across the 0–60%+ range).
function heatmapColor(conv) {
  if (conv < 20) return "#EAF3DE";
  if (conv < 40) return "#C0DD97";
  if (conv < 60) return "#97C459";
  return "#639922";
}

// Second meetings by filter, mirroring gM(): "hot" → hotM2,
// "cold" → m2 − hotM2, "all" → m2.
function g2(d, filter) {
  if (filter === "hot") return d.hotM2 || {};
  if (filter === "cold") {
    const all = d.m2 || {};
    const hot = d.hotM2 || {};
    const result = {};
    Object.keys(all).forEach((k) => {
      result[k] = (all[k] || 0) - (hot[k] || 0);
    });
    return result;
  }
  return d.m2 || {};
}

function sumAll(obj) {
  return Object.values(obj || {}).reduce((s, v) => s + (v || 0), 0);
}

function calcRow(d, filter) {
  const firstM = sumAll(gM(d, filter)); // первые встречи (знаменатель)
  const secondM = sumAll(g2(d, filter)); // дошли до второй встречи
  const conv = firstM > 0 ? (secondM / firstM) * 100 : 0;
  const isNew = firstM === 0 && secondM === 0;
  return { firstM, secondM, conv, isNew };
}

// ── sort helpers ─────────────────────────────────────────────────────────────

const SORT_KEYS = {
  name: (r) => r.d.name,
  team: (r) => r.d.team,
  firstM: (r) => r.firstM,
  secondM: (r) => r.secondM,
  conv: (r) => r.conv,
};

// ── sub-components ────────────────────────────────────────────────────────────

function TeamBadge({ team }) {
  const color = TC[team] || "#888";
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 600,
        color,
        padding: "1px 5px",
        borderRadius: 8,
        border: `1px solid ${color}`,
        whiteSpace: "nowrap",
      }}
    >
      {team}
    </span>
  );
}

function ConvCell({ conv, meetings }) {
  if (meetings === 0) {
    return (
      <td style={{ ...td2, fontSize: 12, textAlign: "center", color: "var(--color-text-secondary)" }}>
        —
      </td>
    );
  }
  return (
    <td
      style={{
        ...td2,
        fontSize: 12,
        textAlign: "center",
        background: heatmapColor(conv),
        color: "#1a2a0a",
        fontWeight: 600,
      }}
    >
      {conv.toFixed(1)}%
    </td>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function SecondMeetingTable({ data, filter }) {
  const [sort, setSort] = useState({ col: "conv", dir: "desc" });

  const rows = useMemo(
    () => data.map((d) => ({ d, ...calcRow(d, filter) })),
    [data, filter]
  );

  const hasData = useMemo(
    () => rows.some((r) => r.firstM > 0 || r.secondM > 0),
    [rows]
  );

  const sortedRows = useMemo(() => {
    const getter = SORT_KEYS[sort.col] || SORT_KEYS.name;
    return [...rows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (typeof av === "string") {
        return sort.dir === "asc"
          ? av.localeCompare(bv, "ru")
          : bv.localeCompare(av, "ru");
      }
      return sort.dir === "asc" ? av - bv : bv - av;
    });
  }, [rows, sort]);

  // Totals row
  const totals = useMemo(() => {
    const firstM = rows.reduce((s, r) => s + r.firstM, 0);
    const secondM = rows.reduce((s, r) => s + r.secondM, 0);
    const conv = firstM > 0 ? (secondM / firstM) * 100 : 0;
    return { firstM, secondM, conv };
  }, [rows]);

  function handleSort(col) {
    setSort((prev) => ({
      col,
      dir: prev.col === col && prev.dir === "asc" ? "desc" : "asc",
    }));
  }

  function sortIndicator(col) {
    if (sort.col !== col) return " ↕";
    return sort.dir === "asc" ? " ↑" : " ↓";
  }

  const thStyle = (col) => ({
    ...th2,
    textAlign: col === "name" || col === "team" ? "left" : "center",
  });

  return (
    <div style={{ ...card, marginTop: "1rem" }}>
      <div style={{ marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          CR во вторую встречу по людям
        </span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 480 }}>
          <thead>
            <tr>
              <th style={thStyle("name")} onClick={() => handleSort("name")}>
                Консультант
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("name")}
                </span>
              </th>

              <th style={thStyle("team")} onClick={() => handleSort("team")}>
                Команда
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("team")}
                </span>
              </th>

              <th style={thStyle("firstM")} onClick={() => handleSort("firstM")}>
                1-е встречи
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("firstM")}
                </span>
              </th>

              <th style={thStyle("secondM")} onClick={() => handleSort("secondM")}>
                2-е встречи
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("secondM")}
                </span>
              </th>

              <th style={thStyle("conv")} onClick={() => handleSort("conv")}>
                CR во 2-ю %
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("conv")}
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {sortedRows.map(({ d, firstM, secondM, conv, isNew }) => (
              <tr key={d.name}>
                <td style={{ ...td2, fontSize: 12, fontWeight: 500 }}>
                  {d.name}
                  {isNew && <span style={{ marginLeft: 4 }}>🆕</span>}
                </td>

                <td style={{ ...td2, fontSize: 12 }}>
                  <TeamBadge team={d.team} />
                </td>

                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {firstM === 0 ? "—" : firstM}
                </td>

                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {secondM === 0 ? "—" : secondM}
                </td>

                <ConvCell conv={conv} meetings={firstM} />
              </tr>
            ))}

            {/* Итого */}
            <tr style={{ background: "var(--color-background-secondary)" }}>
              <td style={{ ...td2, fontSize: 12, fontWeight: 600 }}>Всего</td>
              <td style={{ ...td2 }} />
              <td style={{ ...td2, fontSize: 12, fontWeight: 600, textAlign: "center" }}>
                {totals.firstM === 0 ? "—" : totals.firstM}
              </td>
              <td style={{ ...td2, fontSize: 12, fontWeight: 600, textAlign: "center" }}>
                {totals.secondM === 0 ? "—" : totals.secondM}
              </td>
              <td style={{ ...td2, fontSize: 12, fontWeight: 600, textAlign: "center" }}>
                {totals.firstM === 0 ? "—" : totals.conv.toFixed(1) + "%"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {!hasData && (
        <div
          style={{
            fontSize: 12,
            color: "var(--color-text-secondary)",
            marginTop: 12,
          }}
        >
          Данные ещё не загружены — показаны нули. CR во вторую встречу появится,
          когда будут заполнены вторые встречи по консультантам.
        </div>
      )}

      <div
        style={{
          fontSize: 11,
          color: "var(--color-text-tertiary)",
          marginTop: 10,
          lineHeight: 1.5,
        }}
      >
        CR во вторую встречу = доля первых встреч, после которых состоялась вторая
        встреча (2-е встречи / 1-е встречи). Учитываются встречи по выбранному
        фильтру за весь период.
      </div>
    </div>
  );
}
