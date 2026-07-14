// frontend/src/components/StatusBar.js
import React, { useState, useEffect } from "react";

const STATUS_CONFIG = {
  connecting:   { label: "Connecting…", color: "#f59e0b", pulse: true  },
  connected:    { label: "Live",        color: "#22c55e", pulse: false },
  disconnected: { label: "Reconnecting",color: "#f59e0b", pulse: true  },
  error:        { label: "Disconnected",color: "#ef4444", pulse: false },
};

export default function StatusBar({ status, sessionId, userCount, language, userName, userColour }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.connecting;
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return;
    const timer = setTimeout(() => setShowToast(false), 2000);
    return () => clearTimeout(timer);
  }, [showToast]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setShowToast(true);
  };

  return (
    <div style={styles.bar}>
      {/* Left: status */}
      <div style={styles.left}>
        <div style={{ position: "relative", width: 8, height: 8 }}>
          <div style={{ ...styles.dot, background: cfg.color }} />
          {cfg.pulse && (
            <div style={{ ...styles.dotRing, borderColor: cfg.color }} />
          )}
        </div>
        <span style={{ ...styles.text, color: cfg.color }}>{cfg.label}</span>
        {status === "connected" && (
          <>
            <span style={styles.sep}>·</span>
            <span style={styles.text}>
              {userCount} {userCount === 1 ? "user" : "users"}
            </span>
          </>
        )}
      </div>

      {/* Center: session ID + copy */}
      <div style={styles.center}>
        <span style={styles.sessionLabel}>Session</span>
        <span style={styles.sessionId}>{sessionId}</span>
        <button style={styles.copyBtn} onClick={copyLink}>Copy link</button>
      </div>

      {/* Right: language + username */}
      <div style={styles.right}>
        <span style={styles.langBadge}>{language}</span>
        {userName && (
          <div style={styles.userTag}>
            {userColour && <div style={{ ...styles.userDot, background: userColour }} />}
            <span style={styles.userName}>{userName}</span>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="toast-container">
          <div className="toast">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>Link copied to clipboard</span>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  bar: {
    height: 32,
    background: "#0f0f0f",
    borderTop: "1px solid #1e1e1e",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 16px",
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#6b7280",
    flexShrink: 0,
  },
  left:   { display: "flex", alignItems: "center", gap: 8, minWidth: 180 },
  center: { display: "flex", alignItems: "center", gap: 8 },
  right:  { display: "flex", alignItems: "center", gap: 10, minWidth: 180, justifyContent: "flex-end" },
  dot:    { width: 8, height: 8, borderRadius: "50%" },
  dotRing: {
    position: "absolute",
    top: -3, left: -3,
    width: 14, height: 14,
    borderRadius: "50%",
    border: "1.5px solid",
    animation: "ping 1.2s ease-in-out infinite",
  },
  text:         { fontSize: 11, color: "#9ca3af" },
  sep:          { color: "#374151", margin: "0 2px" },
  sessionLabel: { color: "#374151", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" },
  sessionId:    { color: "#6b7280", fontSize: 11 },
  copyBtn: {
    background: "transparent",
    border: "1px solid #1e1e1e",
    color: "#6b7280",
    borderRadius: 4,
    padding: "2px 8px",
    fontSize: 10,
    cursor: "pointer",
    fontFamily: "inherit",
  },
  langBadge: {
    background: "#1e1e1e",
    color: "#9ca3af",
    padding: "2px 8px",
    borderRadius: 4,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  userTag:  { display: "flex", alignItems: "center", gap: 5 },
  userDot:  { width: 7, height: 7, borderRadius: "50%", flexShrink: 0 },
  userName: { color: "#374151", fontSize: 10 },
};
