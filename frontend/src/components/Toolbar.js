// frontend/src/components/Toolbar.js
import React from "react";
import LanguageSelector from "./LanguageSelector";

export default function Toolbar({ language, onLanguageChange, sessionId, status, rightSlot }) {
  return (
    <div style={styles.bar}>
      {/* Logo */}
      <div style={styles.logo}>
        <span style={styles.logoIcon}>{"<>"}</span>
        <span style={styles.logoText}>collab.ide</span>
      </div>

      {/* Center: user presence pills */}
      <div style={styles.center}>
        {rightSlot}
      </div>

      {/* Right: session breadcrumb + language picker */}
      <div style={styles.right}>
        <span style={styles.crumb}>session</span>
        <span style={styles.slash}>/</span>
        <span style={styles.crumbActive}>{sessionId}</span>
        <div style={{ width: 12 }} />
        <LanguageSelector
          language={language}
          onChange={onLanguageChange}
          disabled={status !== "connected"}
        />
      </div>
    </div>
  );
}

const styles = {
  bar: {
    height: 48,
    background: "#0a0a0a",
    borderBottom: "1px solid #1a1a1a",
    display: "flex",
    alignItems: "center",
    padding: "0 16px",
    gap: 16,
    flexShrink: 0,
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  logoIcon: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 14,
    color: "#3b82f6",
    fontWeight: 700,
  },
  logoText: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 13,
    color: "#e5e7eb",
    fontWeight: 500,
    letterSpacing: "-0.02em",
  },
  center: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    flexShrink: 0,
  },
  crumb: { color: "#374151" },
  slash: { color: "#1f2937" },
  crumbActive: { color: "#6b7280" },
};
