// frontend/src/components/HomeScreen.js
import React, { useState } from "react";

export default function HomeScreen({ onCreate, onJoin }) {
  const [joinId, setJoinId] = useState("");
  const [error, setError]   = useState("");

  const handleJoin = () => {
    const id = joinId.trim();
    if (!id) { setError("Enter a session ID"); return; }
    onJoin(id);
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoRow}>
          <span style={styles.logoMark}>{"<>"}</span>
          <span style={styles.logoName}>collab.ide</span>
        </div>
        <p style={styles.sub}>Real-time collaborative code editor · Yjs CRDT</p>

        <div style={styles.divider} />

        <button style={styles.primaryBtn} onClick={onCreate}>
          + New Session
        </button>

        <div style={styles.orRow}>
          <div style={styles.line} />
          <span style={styles.orText}>or join existing</span>
          <div style={styles.line} />
        </div>

        <div style={styles.inputRow}>
          <input
            style={styles.input}
            placeholder="Session ID (e.g. a1b2c3d4)"
            value={joinId}
            onChange={(e) => { setJoinId(e.target.value); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            spellCheck={false}
          />
          <button style={styles.joinBtn} onClick={handleJoin}>
            Join
          </button>
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <p style={styles.hint}>
          Share the URL — everyone on the same link edits together in real-time.
        </p>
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
  card: {
    background: "#0f0f0f",
    border: "1px solid #1a1a1a",
    borderRadius: 12,
    padding: "40px 36px",
    width: 380,
    display: "flex",
    flexDirection: "column",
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
    padding: "12px 0",
    fontSize: 13,
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 600,
    cursor: "pointer",
    width: "100%",
    marginBottom: 20,
  },
  orRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  line: { flex: 1, height: 1, background: "#1a1a1a" },
  orText: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "#374151",
    whiteSpace: "nowrap",
  },
  inputRow: { display: "flex", gap: 8, marginBottom: 8 },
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
  },
  error: {
    color: "#ef4444",
    fontSize: 11,
    fontFamily: "'JetBrains Mono', monospace",
    marginTop: 4,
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
