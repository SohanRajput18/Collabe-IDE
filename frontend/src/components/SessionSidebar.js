import React, { useState, useEffect, useCallback } from "react";
import { getHistory, renameSession, removeSession, subscribeHistory } from "../hooks/sessionHistory";

const API_BASE = process.env.REACT_APP_API_URL || "";

const LANG_COLOUR = {
  javascript: "#f59e0b",
  typescript: "#3b82f6",
  python:     "#10b981",
  cpp:        "#ef4444",
  java:       "#f97316",
  go:         "#06b6d4",
  rust:       "#f59e0b",
  html:       "#f97316",
  css:        "#8b5cf6",
  json:       "#9ca3af",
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

export default function SessionSidebar({ currentSessionId, onNavigate }) {
  const [entries, setEntries]     = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  const refresh = useCallback(() => setEntries(getHistory()), []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribeHistory(refresh);
    const t = setInterval(refresh, 30000);
    return () => {
      unsubscribe();
      clearInterval(t);
    };
  }, [refresh, currentSessionId]);

  const startEdit = (e, entry) => {
    e.stopPropagation();
    setEditingId(entry.sessionId);
    setEditValue(entry.name);
  };

  const commitEdit = async (sessionId) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      renameSession(sessionId, trimmed);
      try {
        await fetch(`${API_BASE}/api/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmed }),
        });
      } catch (err) {
        console.error("Failed to sync rename to server:", err);
      }
    }
    setEditingId(null);
    refresh();
  };

  const handleRemove = (e, sessionId) => {
    e.stopPropagation();
    removeSession(sessionId);
    refresh();
  };

  if (collapsed) {
    return (
      <div style={styles.collapsed} title="Show history">
        <button style={styles.collapseBtn} onClick={() => setCollapsed(false)}>
          ▶
        </button>
        <span style={styles.collapsedLabel}>History</span>
      </div>
    );
  }

  return (
    <div style={styles.sidebar}>
      {/* Header */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>History</span>
        <button style={styles.collapseBtn} onClick={() => setCollapsed(true)} title="Collapse">
          ◀
        </button>
      </div>

      {/* Entries */}
      <div style={styles.list}>
        {entries.length === 0 && (
          <p style={styles.empty}>No sessions yet.<br />Create one to get started.</p>
        )}

        {entries.map((entry) => {
          const isActive = entry.sessionId === currentSessionId;
          return (
            <div
              key={entry.sessionId}
              style={{ ...styles.entry, ...(isActive ? styles.entryActive : {}) }}
              onClick={() => !isActive && onNavigate(entry.sessionId)}
              title={isActive ? "Current session" : `Open session ${entry.sessionId}`}
            >
              {/* Language dot */}
              <div
                style={{
                  ...styles.langDot,
                  background: LANG_COLOUR[entry.language] ?? "#6b7280",
                }}
              />

              {/* Name + meta */}
              <div style={styles.entryBody}>
                {editingId === entry.sessionId ? (
                  <input
                    autoFocus
                    style={styles.nameInput}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => commitEdit(entry.sessionId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter")  commitEdit(entry.sessionId);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span style={styles.entryName}>{entry.name}</span>
                )}
                <span style={styles.entryMeta}>
                  {entry.sessionId} · {timeAgo(entry.lastVisited)}
                </span>
              </div>

              {/* Actions */}
              <div style={styles.actions}>
                {entry.isOwner && (
                  <span style={styles.ownerBadge} title="You created this">★</span>
                )}
                <button
                  style={styles.actionBtn}
                  onClick={(e) => startEdit(e, entry)}
                  title="Rename"
                >
                  ✎
                </button>
                <button
                  style={{ ...styles.actionBtn, ...styles.deleteBtn }}
                  onClick={(e) => handleRemove(e, entry.sessionId)}
                  title="Remove from history"
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: 240,
    minWidth: 240,
    background: "#080808",
    borderRight: "1px solid #1a1a1a",
    display: "flex",
    flexDirection: "column",
    height: "100%",
    overflow: "hidden",
    flexShrink: 0,
  },
  collapsed: {
    width: 28,
    minWidth: 28,
    background: "#080808",
    borderRight: "1px solid #1a1a1a",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 12,
    gap: 8,
    flexShrink: 0,
  },
  collapsedLabel: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    color: "#374151",
    writingMode: "vertical-rl",
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    marginTop: 4,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 12px 10px",
    borderBottom: "1px solid #1a1a1a",
    flexShrink: 0,
  },
  headerTitle: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    fontWeight: 600,
    color: "#374151",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
  },
  collapseBtn: {
    background: "transparent",
    border: "none",
    color: "#374151",
    cursor: "pointer",
    fontSize: 11,
    padding: "2px 4px",
    fontFamily: "inherit",
    lineHeight: 1,
  },
  list: {
    flex: 1,
    overflowY: "auto",
    padding: "6px 0",
  },
  empty: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#1f2937",
    padding: "20px 14px",
    lineHeight: 1.8,
    textAlign: "center",
  },
  entry: {
    display: "flex",
    alignItems: "flex-start",
    gap: 8,
    padding: "9px 12px",
    cursor: "pointer",
    borderRadius: 6,
    margin: "1px 6px",
    transition: "background 0.1s",
  },
  entryActive: {
    background: "#0f172a",
    borderLeft: "2px solid #3b82f6",
    paddingLeft: 10,
  },
  langDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    flexShrink: 0,
    marginTop: 4,
  },
  entryBody: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  entryName: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    color: "#9ca3af",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  entryMeta: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    color: "#374151",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  nameInput: {
    background: "#0a0a0a",
    border: "1px solid #3b82f6",
    borderRadius: 4,
    color: "#d1d5db",
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    padding: "2px 6px",
    outline: "none",
    width: "100%",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    flexShrink: 0,
    opacity: 0,
  },
  ownerBadge: {
    fontSize: 9,
    color: "#f59e0b",
  },
  actionBtn: {
    background: "transparent",
    border: "none",
    color: "#374151",
    cursor: "pointer",
    fontSize: 13,
    padding: "0 2px",
    fontFamily: "inherit",
    lineHeight: 1,
  },
  deleteBtn: {
    color: "#4b1111",
  },
};
