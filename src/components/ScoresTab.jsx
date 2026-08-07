import { useMemo } from "react";
import { card } from "../utils/styles";
import { TC } from "../constants";

function EmptyState() {
  return (
    <div style={{ ...card, marginTop: "1rem" }}>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>
        Качество первой встречи
      </div>
      <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
        Данные ещё не загружены. Оценки качества первых встреч появятся здесь,
        когда будут заполнены.
      </div>
    </div>
  );
}

function scoreColor(score) {
  if (score >= 70) return "#1D9E75";
  if (score >= 50) return "#EF9F27";
  return "#E24B4A";
}

function scoreBadgeBg(score) {
  if (score >= 70) return "#E6F6F1";
  if (score >= 50) return "#FEF4E3";
  return "#FDEAEA";
}

function scoreBadgeText(score) {
  if (score >= 70) return "#137A57";
  if (score >= 50) return "#B56A00";
  return "#A81F1D";
}

function calcWeightedAvg(allPeriodScores) {
  let totalWeighted = 0;
  let totalCount = 0;
  for (const entries of allPeriodScores) {
    for (const { score, count } of entries) {
      totalWeighted += score * count;
      totalCount += count;
    }
  }
  if (totalCount === 0) return null;
  return totalWeighted / totalCount;
}

export default function ScoresTab({ data, scoresData }) {
  const consultants = useMemo(() => {
    return data
      .map((consultant) => {
        const periodsWithScores = scoresData
          .map((period) => ({
            label: period.label,
            entries: period.scores[consultant.name] || [],
          }))
          .filter((p) => p.entries.length > 0);

        if (periodsWithScores.length === 0) return null;

        const allEntries = periodsWithScores.map((p) => p.entries);
        const avg = calcWeightedAvg(allEntries);

        return {
          name: consultant.name,
          team: consultant.team,
          avg,
          periods: periodsWithScores,
        };
      })
      .filter(Boolean);
  }, [data, scoresData]);

  if (consultants.length === 0) return <EmptyState />;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: "1rem",
        marginTop: "1rem",
      }}
    >
      {consultants.map((c) => {
        const avgColor = scoreColor(c.avg);
        const teamColor = TC[c.team] || "var(--color-text-secondary)";

        return (
          <div key={c.name} style={card}>
            {/* Card header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "0.75rem",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "var(--color-text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {c.name}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "2px 7px",
                    borderRadius: 10,
                    background: teamColor + "22",
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: teamColor,
                      display: "inline-block",
                    }}
                  />
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: teamColor,
                      letterSpacing: 0.2,
                    }}
                  >
                    {c.team}
                  </span>
                </span>
              </div>

              <span
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: avgColor,
                  flexShrink: 0,
                  lineHeight: 1,
                }}
              >
                {Math.round(c.avg)}%
              </span>
            </div>

            {/* Periods list */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {c.periods.map((period) => (
                <div key={period.label}>
                  <div
                    style={{
                      fontSize: 11,
                      color: "var(--color-text-secondary)",
                      marginBottom: 4,
                      fontWeight: 500,
                    }}
                  >
                    {period.label}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {period.entries.map(({ score, count }, idx) => {
                      const bg = scoreBadgeBg(score);
                      const text = scoreBadgeText(score);
                      return (
                        <span
                          key={idx}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: bg,
                            fontSize: 12,
                            fontWeight: 600,
                            color: text,
                          }}
                        >
                          {score}%
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 400,
                              color: text,
                              opacity: 0.75,
                            }}
                          >
                            ×{count}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
