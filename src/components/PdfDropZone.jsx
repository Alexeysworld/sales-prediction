import { useState, useRef } from "react";
import { card } from "../utils/styles";

export default function PdfDropZone({ label, onFile, status, fileName }) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type === "application/pdf") {
      onFile(file);
    }
  }

  function handleChange(e) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  }

  const statusColor =
    status === "success"
      ? "#1D9E75"
      : status === "error"
      ? "#E24B4A"
      : status === "parsing"
      ? "#EF9F27"
      : "var(--color-text-secondary)";

  const statusText =
    status === "success"
      ? "Готово"
      : status === "error"
      ? "Ошибка"
      : status === "parsing"
      ? "Парсинг..."
      : "Ожидание";

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      style={{
        border: `2px dashed ${dragOver ? "var(--color-text-primary)" : "var(--color-border-tertiary)"}`,
        borderRadius: 12,
        padding: "24px 20px",
        textAlign: "center",
        cursor: "pointer",
        transition: "border-color 0.15s, background 0.15s",
        background: dragOver
          ? "var(--color-background-secondary)"
          : "transparent",
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        onChange={handleChange}
        style={{ display: "none" }}
      />
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 11,
          color: "var(--color-text-secondary)",
          marginBottom: 8,
        }}
      >
        Перетащите PDF или нажмите для выбора файла
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <span
          style={{
            display: "inline-block",
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: statusColor,
          }}
        />
        <span style={{ fontSize: 11, color: statusColor }}>{statusText}</span>
        {fileName && (
          <span style={{ fontSize: 10, color: "var(--color-text-secondary)" }}>
            ({fileName})
          </span>
        )}
      </div>
    </div>
  );
}
