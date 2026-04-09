// frontend/src/components/UserPresence.js
// Coloured avatar pills in the toolbar — one per connected user

import React, { useEffect, useState } from "react";

export default function UserPresence({ awareness, selfClientId }) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!awareness) return;

    const update = () => {
      const dedupedUsers = new Map();
      awareness.getStates().forEach((state, awarenessClientId) => {
        if (!state?.user) return;
        const stableUserId = state.user.clientId || String(awarenessClientId);
        dedupedUsers.set(stableUserId, {
          ...state.user,
          awarenessClientId: String(awarenessClientId),
        });
      });
      setUsers(Array.from(dedupedUsers.values()));
    };

    awareness.on("change", update);
    update();
    return () => awareness.off("change", update);
  }, [awareness]);

  if (users.length === 0) return null;

  return (
    <div style={styles.row}>
      {users.map((u) => (
        <div
          key={u.awarenessClientId}
          title={u.clientId === selfClientId ? `${u.name} (you)` : u.name}
          style={{
            ...styles.pill,
            background: u.colour + "22",
            border:     `1px solid ${u.colour}55`,
            color:      u.colour,
            boxShadow:  u.clientId === selfClientId
              ? `0 0 0 1.5px ${u.colour}`
              : "none",
          }}
        >
          <span style={styles.initial}>{u.name[0]}</span>
          <span style={styles.name}>{u.name}</span>
          {u.clientId === selfClientId && (
            <span style={{ ...styles.youTag, color: u.colour }}>you</span>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  row: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  pill: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    padding: "3px 8px 3px 6px",
    fontSize: 11,
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 500,
    cursor: "default",
    whiteSpace: "nowrap",
  },
  initial: { fontSize: 11 },
  name:    { fontSize: 11 },
  youTag:  { fontSize: 9, opacity: 0.7, marginLeft: 2 },
};
