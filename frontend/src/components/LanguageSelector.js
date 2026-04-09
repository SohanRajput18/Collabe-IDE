// frontend/src/components/LanguageSelector.js
import React from "react";

export const LANGUAGES = [
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "python",     label: "Python"     },
  { id: "cpp",        label: "C++"        },
  { id: "java",       label: "Java"       },
  { id: "go",         label: "Go"         },
  { id: "rust",       label: "Rust"       },
  { id: "html",       label: "HTML"       },
  { id: "css",        label: "CSS"        },
  { id: "json",       label: "JSON"       },
];

export default function LanguageSelector({ language, onChange, disabled }) {
  return (
    <div style={styles.wrapper}>
      <select
        value={language}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={styles.select}
      >
        {LANGUAGES.map((l) => (
          <option key={l.id} value={l.id}>{l.label}</option>
        ))}
      </select>
      <div style={styles.chevron}>▾</div>
    </div>
  );
}

const styles = {
  wrapper: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
  },
  select: {
    appearance: "none",
    background: "#1a1a1a",
    border: "1px solid #2a2a2a",
    color: "#d1d5db",
    borderRadius: 6,
    padding: "6px 28px 6px 10px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: "pointer",
    outline: "none",
  },
  chevron: {
    position: "absolute",
    right: 8,
    fontSize: 12,
    color: "#6b7280",
    pointerEvents: "none",
  },
};
