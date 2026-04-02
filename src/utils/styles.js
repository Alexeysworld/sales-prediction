export const card = {
  background: "var(--color-background-primary)",
  border: "0.5px solid var(--color-border-tertiary)",
  borderRadius: 12,
  padding: "1rem 1.25rem",
};

export const kpiCard = {
  background: "var(--color-background-secondary)",
  borderRadius: 8,
  padding: "0.75rem 1rem",
};

export const pill = (active) => ({
  padding: "4px 12px",
  borderRadius: 16,
  border: "1px solid var(--color-border-tertiary)",
  background: active ? "var(--color-text-primary)" : "transparent",
  color: active ? "var(--color-background-primary)" : "var(--color-text-primary)",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 500,
  transition: "all 0.15s",
});

export const th2 = {
  padding: "6px 10px",
  fontSize: 11,
  fontWeight: 600,
  textAlign: "left",
  borderBottom: "1px solid var(--color-border-tertiary)",
  whiteSpace: "nowrap",
  cursor: "pointer",
  userSelect: "none",
};

export const td2 = {
  padding: "6px 10px",
  fontSize: 12,
  borderBottom: "0.5px solid var(--color-border-tertiary)",
  whiteSpace: "nowrap",
};

export const tabStyle = (active) => ({
  padding: "8px 0",
  marginRight: 24,
  border: "none",
  background: "none",
  fontSize: 14,
  fontWeight: 500,
  color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)",
  borderBottom: active ? "2px solid var(--color-text-primary)" : "2px solid transparent",
  cursor: "pointer",
});

export const filterPill = (active) => ({
  ...pill(active),
  fontSize: 11,
});
