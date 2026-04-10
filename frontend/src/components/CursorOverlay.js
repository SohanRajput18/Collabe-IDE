// frontend/src/components/CursorOverlay.js
// Renders floating name badges above each remote user's cursor in Monaco

import React, { useEffect, useState } from "react";

export default function CursorOverlay({ awareness, editor, selfClientId }) {
  const [badges, setBadges] = useState([]);

  useEffect(() => {
    if (!awareness || !editor) return;

    const update = () => {
      const model = editor.getModel();
      if (!model) return;

      const next = [];
      const seenUsers = new Set();
      awareness.getStates().forEach((state, awarenessClientId) => {
        if (!state?.user || state.user.clientId === selfClientId) return;
        if (!state.cursor) return;
        const stableUserId = state.user.clientId || String(awarenessClientId);
        if (seenUsers.has(stableUserId)) return;

        try {
          const pos    = model.getPositionAt(state.cursor.anchor);
          const coords = editor.getScrolledVisiblePosition(pos);
          if (!coords) return;
          seenUsers.add(stableUserId);
          next.push({
            id:     stableUserId,
            name:   state.user.name,
            colour: state.user.colour,
            x:      coords.left + 12,
            y:      coords.top + 2,
          });
        } catch (_) {}
      });

      setBadges(next);
    };

    awareness.on("change", update);
    const d1 = editor.onDidScrollChange(update);
    const d2 = editor.onDidChangeCursorPosition(update);
    const d3 = editor.onDidLayoutChange(update);
    const d4 = editor.onDidChangeModelContent(update);
    update();

    return () => {
      awareness.off("change", update);
      d1.dispose();
      d2.dispose();
      d3.dispose();
      d4.dispose();
    };
  }, [awareness, editor, selfClientId]);

  if (badges.length === 0) return null;

  return (
    <div style={styles.root}>
      {badges.map((b) => (
        <div
          key={b.id}
          style={{
            ...styles.badge,
            left:       b.x,
            top:        b.y,
            background: b.colour,
            boxShadow:  `0 1px 6px ${b.colour}55`,
          }}
        >
          {b.name}
        </div>
      ))}
    </div>
  );
}

const styles = {
  root: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    overflow: "hidden",
    zIndex: 5,
  },
  badge: {
    position: "absolute",
    color: "#fff",
    fontSize: 10,
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 600,
    padding: "1px 6px",
    borderRadius: 4,
    whiteSpace: "nowrap",
    opacity: 0.92,
    transition: "left 80ms ease, top 80ms ease",
  },
};
