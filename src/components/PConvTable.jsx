import { useState, useMemo } from "react";
import { card, th2, td2 } from "../utils/styles";
import { TC } from "../constants";

// ── constants ───────────────────────────────────────────────────────────────

const MONTHS_2025 = [
  "2025-01","2025-02","2025-03","2025-04","2025-05","2025-06",
  "2025-07","2025-08","2025-09","2025-10","2025-11","2025-12",
];

// ── helpers ──────────────────────────────────────────────────────────────────

function heatmapColor(conv) {
  if (conv < 3)  return "#EAF3DE";
  if (conv < 7)  return "#C0DD97";
  if (conv < 12) return "#97C459";
  return "#639922";
}

function calcRow(d) {
  let hotMSum = 0;
  let hotSSum = 0;
  let coldMSum = 0;
  let coldSSum = 0;

  MONTHS_2025.forEach((m) => {
    const hm = (d.hotM && d.hotM[m]) || 0;
    const hs = (d.hotS && d.hotS[m]) || 0;
    const am = (d.meetings && d.meetings[m]) || 0;
    const as_ = (d.sales && d.sales[m]) || 0;

    hotMSum  += hm;
    hotSSum  += hs;
    coldMSum += am - hm;
    coldSSum += as_ - hs;
  });

  const hotConv  = hotMSum  > 0 ? (hotSSum  / hotMSum)  * 100 : 0;
  const coldConv = coldMSum > 0 ? (coldSSum / coldMSum) * 100 : 0;

  const isNew =
    hotMSum === 0 &&
    hotSSum === 0 &&
    coldMSum === 0 &&
    coldSSum === 0;

  return { hotMSum, hotSSum, hotConv, coldMSum, coldSSum, coldConv, isNew };
}

// ── sort helpers ─────────────────────────────────────────────────────────────

const SORT_KEYS = {
  name:     (r) => r.d.name,
  team:     (r) => r.d.team,
  hotM:     (r) => r.hotMSum,
  hotS:     (r) => r.hotSSum,
  hotConv:  (r) => r.hotConv,
  coldM:    (r) => r.coldMSum,
  coldS:    (r) => r.coldSSum,
  coldConv: (r) => r.coldConv,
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

export default function PConvTable({ data }) {
  const [sort, setSort] = useState({ col: "name", dir: "asc" });

  const rows = useMemo(
    () => data.map((d) => ({ d, ...calcRow(d) })),
    [data]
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
        <span style={{ fontSize: 14, fontWeight: 600 }}>Факт конверсий</span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", minWidth: 560 }}>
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

              <th style={thStyle("hotM")} onClick={() => handleSort("hotM")}>
                Гор. встр
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("hotM")}
                </span>
              </th>

              <th style={thStyle("hotS")} onClick={() => handleSort("hotS")}>
                Гор. прод
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("hotS")}
                </span>
              </th>

              <th style={thStyle("hotConv")} onClick={() => handleSort("hotConv")}>
                Конв гор%
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("hotConv")}
                </span>
              </th>

              <th style={thStyle("coldM")} onClick={() => handleSort("coldM")}>
                Хол. встр
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("coldM")}
                </span>
              </th>

              <th style={thStyle("coldS")} onClick={() => handleSort("coldS")}>
                Хол. прод
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("coldS")}
                </span>
              </th>

              <th style={thStyle("coldConv")} onClick={() => handleSort("coldConv")}>
                Конв хол%
                <span style={{ color: "var(--color-text-secondary)" }}>
                  {sortIndicator("coldConv")}
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {sortedRows.map(({ d, hotMSum, hotSSum, hotConv, coldMSum, coldSSum, coldConv, isNew }) => (
              <tr key={d.name}>
                {/* Консультант */}
                <td style={{ ...td2, fontSize: 12, fontWeight: 500 }}>
                  {d.name}
                  {isNew && (
                    <span style={{ marginLeft: 4 }}>🆕</span>
                  )}
                </td>

                {/* Команда */}
                <td style={{ ...td2, fontSize: 12 }}>
                  <TeamBadge team={d.team} />
                </td>

                {/* Гор. встр */}
                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {hotMSum === 0 ? "—" : hotMSum}
                </td>

                {/* Гор. прод */}
                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {hotSSum === 0 ? "—" : hotSSum}
                </td>

                {/* Конв гор% */}
                <ConvCell conv={hotConv} meetings={hotMSum} />

                {/* Хол. встр */}
                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {coldMSum === 0 ? "—" : coldMSum}
                </td>

                {/* Хол. прод */}
                <td style={{ ...td2, fontSize: 12, textAlign: "center" }}>
                  {coldSSum === 0 ? "—" : coldSSum}
                </td>

                {/* Конв хол% */}
                <ConvCell conv={coldConv} meetings={coldMSum} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
