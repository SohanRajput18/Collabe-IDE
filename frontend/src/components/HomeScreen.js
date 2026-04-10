import React, { useState, useEffect } from "react";
import { getHistory, removeSession, subscribeHistory } from "../hooks/sessionHistory";

export default function HomeScreen({ onCreate, onJoin }) {
  const [joinId, setJoinId]       = useState("");
  const [password, setPassword]   = useState("");
  const [creating, setCreating]   = useState(false);
  const [newName, setNewName]     = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError]         = useState("");
  const [history, setHistory]     = useState([]);

  useEffect(() => {
    const refresh = () => setHistory(getHistory());
    refresh();
    return subscribeHistory(refresh);
  }, []);

  const handleCreate = () => {
    onCreate({
      name:     newName.trim() || null,
      password: newPassword.trim() || null,
    });
  };

  const handleJoin = () => {
    const id = joinId.trim();
    if (!id) { setError("Enter a session ID"); return; }
    onJoin(id, password.trim() || null);
  };

  const handleHistoryJoin = (sessionId) => {
    onJoin(sessionId, null); // password handled in EditorPage if needed
  };

  const handleRemove = (e, sessionId) => {
    e.stopPropagation();
    removeSession(sessionId);
    setHistory(getHistory());
  };

  function timeAgo(ts) {
    const diff = Date.now() - ts;
    const m = Math.floor(diff / 60000);
    const h = Math.floor(diff / 3600000);
    const d = Math.floor(diff / 86400000);
    if (m < 1)  return "just now";
    if (m < 60) return `${m}m ago`;
    if (h < 24) return `${h}h ago`;
    return `${d}d ago`;
  }

  return (
    <div style={styles.page}>
      <div style={styles.layout}>

        {/* ── Left: history sidebar ── */}
        {history.length > 0 && (
          <div style={styles.sidebar}>
            <div style={styles.sidebarHeader}>
              <span style={styles.sidebarTitle}>Recent Sessions</span>
            </div>
            <div style={styles.sidebarList}>
              {history.map((entry) => (
                <div
                  key={entry.sessionId}
                  style={styles.historyEntry}
                  onClick={() => handleHistoryJoin(entry.sessionId)}
                >
                  <div style={styles.historyEntryLeft}>
                    <span style={styles.historyName}>{entry.name}</span>
                    <span style={styles.historyMeta}>
                      {entry.sessionId} · {timeAgo(entry.lastVisited)}
                    </span>
                  </div>
                  <button
                    style={styles.removeBtn}
                    onClick={(e) => handleRemove(e, entry.sessionId)}
                    title="Remove"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Right: create / join card ── */}
        <div style={styles.card}>
          <div style={styles.logoRow}>
            <span style={styles.logoMark}>{"<>"}</span>
            <span style={styles.logoName}>collab.ide</span>
          </div>
          <p style={styles.sub}>Real-time collaborative editor · Yjs CRDT</p>

          <div style={styles.divider} />

          {/* Create session */}
          {!creating ? (
            <button style={styles.primaryBtn} onClick={() => setCreating(true)}>
              + New Session
            </button>
          ) : (
            <div style={styles.createBox}>
              <p style={styles.createLabel}>New session</p>
              <input
                style={styles.input}
                placeholder="Session name (optional)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                autoFocus
              />
              <div style={styles.passwordRow}>
                <input
                  style={styles.input}
                  placeholder="Password (optional)"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
                <span style={styles.passwordHint}>Leave blank for open access</span>
              </div>
              <div style={styles.createActions}>
                <button style={styles.cancelBtn} onClick={() => setCreating(false)}>
                  Cancel
                </button>
                <button style={styles.primaryBtn} onClick={handleCreate}>
                  Create →
                </button>
              </div>
            </div>
          )}

          <div style={styles.orRow}>
            <div style={styles.line} />
            <span style={styles.orText}>or join existing</span>
            <div style={styles.line} />
          </div>

          <div style={styles.inputRow}>
            <input
              style={styles.input}
              placeholder="Session ID"
              value={joinId}
              onChange={(e) => { setJoinId(e.target.value); setError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              spellCheck={false}
            />
          </div>
          <div style={{ ...styles.inputRow, marginTop: 6 }}>
            <input
              style={styles.input}
              placeholder="Password (if required)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            />
            <button style={styles.joinBtn} onClick={handleJoin}>Join</button>
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <p style={styles.hint}>
            Share the URL — everyone on the same link edits together.
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#080808",
  },
  layout: {
    display: "flex",
    gap: 20,
    alignItems: "flex-start",
    maxWidth: 720,
    width: "100%",
    padding: "0 20px",
  },
  sidebar: {
    background: "#0a0a0a",
    border: "1px solid #1a1a1a",
    borderRadius: 12,
    width: 280,
    maxHeight: 480,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    flexShrink: 0,
  },
  sidebarHeader: {
    padding: "14px 16px 10px",
    borderBottom: "1px solid #1a1a1a",
  },
  sidebarTitle: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    fontWeight: 600,
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  sidebarList: {
    overflowY: "auto",
    flex: 1,
    padding: "6px 0",
  },
  historyEntry: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 16px",
    cursor: "pointer",
    gap: 8,
    borderRadius: 6,
    margin: "1px 6px",
  },
  historyEntryLeft: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    minWidth: 0,
  },
  historyName: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    color: "#9ca3af",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  historyMeta: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    color: "#374151",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  removeBtn: {
    background: "transparent",
    border: "none",
    color: "#374151",
    cursor: "pointer",
    fontSize: 16,
    flexShrink: 0,
    lineHeight: 1,
    padding: "0 2px",
  },
  card: {
    background: "#0f0f0f",
    border: "1px solid #1a1a1a",
    borderRadius: 12,
    padding: "40px 36px",
    width: 380,
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  logoRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  logoMark: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 22,
    color: "#3b82f6",
    fontWeight: 700,
  },
  logoName: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 18,
    color: "#e5e7eb",
    fontWeight: 600,
    letterSpacing: "-0.03em",
  },
  sub: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#374151",
    marginBottom: 24,
  },
  divider: { height: 1, background: "#1a1a1a", marginBottom: 24 },
  primaryBtn: {
    background: "#3b82f6",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "12px 16px",
    fontSize: 13,
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 600,
    cursor: "pointer",
    width: "100%",
    marginBottom: 20,
  },
  createBox: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    marginBottom: 20,
    background: "#0a0a0a",
    border: "1px solid #1e1e1e",
    borderRadius: 8,
    padding: "14px",
  },
  createLabel: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    marginBottom: 2,
  },
  passwordRow: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  passwordHint: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    color: "#1f2937",
  },
  createActions: {
    display: "flex",
    gap: 8,
    marginTop: 4,
  },
  cancelBtn: {
    background: "transparent",
    border: "1px solid #1e1e1e",
    borderRadius: 8,
    color: "#6b7280",
    padding: "10px 14px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: "pointer",
    flex: 1,
  },
  orRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  line: { flex: 1, height: 1, background: "#1a1a1a" },
  orText: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#374151",
    whiteSpace: "nowrap",
  },
  inputRow: { display: "flex", gap: 8 },
  input: {
    flex: 1,
    background: "#0a0a0a",
    border: "1px solid #1e1e1e",
    borderRadius: 6,
    color: "#d1d5db",
    padding: "10px 12px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    outline: "none",
    width: "100%",
  },
  joinBtn: {
    background: "transparent",
    border: "1px solid #1e1e1e",
    borderRadius: 6,
    color: "#9ca3af",
    padding: "10px 16px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: "pointer",
    flexShrink: 0,
  },
  error: {
    color: "#ef4444",
    fontSize: 11,
    fontFamily: "'JetBrains Mono', monospace",
    marginTop: 6,
  },
  hint: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#1f2937",
    marginTop: 20,
    lineHeight: 1.6,
    textAlign: "center",
  },
};
