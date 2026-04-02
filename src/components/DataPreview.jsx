import { card, th2, td2 } from "../utils/styles";
import { TC } from "../constants";

export function ConsultantPreview({ data }) {
  if (!data || data.length === 0) return null;
  const months = Object.keys(data[0]?.meetings || {}).sort().slice(0, 6);
  return (
    <div style={{ overflowX: "auto", marginTop: 8 }}>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 4 }}>
        Превью ({data.length} консультантов, показаны первые 6 месяцев)
      </div>
      <table style={{ fontSize: 11, borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ ...th2, fontSize: 10 }}>Имя</th>
            <th style={{ ...th2, fontSize: 10 }}>Команда</th>
            {months.map((m) => (
              <th key={m} style={{ ...th2, fontSize: 10, textAlign: "right" }}>
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.slice(0, 5).map((d) => (
            <tr key={d.name}>
              <td style={{ ...td2, fontSize: 10 }}>{d.name}</td>
              <td style={{ ...td2, fontSize: 10 }}>
                <span style={{ color: TC[d.team] || "inherit" }}>{d.team}</span>
              </td>
              {months.map((m) => (
                <td key={m} style={{ ...td2, fontSize: 10, textAlign: "right" }}>
                  {d.meetings?.[m] ?? "—"} / {d.sales?.[m] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length > 5 && (
        <div style={{ fontSize: 10, color: "var(--color-text-secondary)", marginTop: 4 }}>
          ...и ещё {data.length - 5}
        </div>
      )}
    </div>
  );
}

export function AggregatePreview({ hot, cold }) {
  if (!hot && !cold) return null;
  const months = Object.keys(hot || cold || {}).sort().slice(0, 8);
  return (
    <div style={{ overflowX: "auto", marginTop: 8 }}>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 4 }}>
        Превью (первые 8 месяцев)
      </div>
      <table style={{ fontSize: 11, borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ ...th2, fontSize: 10 }}>Тип</th>
            {months.map((m) => (
              <th key={m} style={{ ...th2, fontSize: 10, textAlign: "right" }}>
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hot && (
            <tr>
              <td style={{ ...td2, fontSize: 10 }}>Горячие</td>
              {months.map((m) => (
                <td key={m} style={{ ...td2, fontSize: 10, textAlign: "right" }}>
                  {hot[m] ?? "—"}
                </td>
              ))}
            </tr>
          )}
          {cold && (
            <tr>
              <td style={{ ...td2, fontSize: 10 }}>Холодные</td>
              {months.map((m) => (
                <td key={m} style={{ ...td2, fontSize: 10, textAlign: "right" }}>
                  {cold[m] ?? "—"}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ScoresPreview({ scores }) {
  if (!scores) return null;
  const names = Object.keys(scores);
  if (names.length === 0) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 4 }}>
        Превью оценок ({names.length} консультантов)
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {names.slice(0, 6).map((name) => (
          <div
            key={name}
            style={{
              fontSize: 10,
              background: "var(--color-background-secondary)",
              padding: "4px 8px",
              borderRadius: 6,
            }}
          >
            {name}:{" "}
            {scores[name]
              .map((s) => `${s.score}%${s.count > 1 ? ` x${s.count}` : ""}`)
              .join(", ")}
          </div>
        ))}
      </div>
    </div>
  );
}
