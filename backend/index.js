// backend/index.js — Yjs CRDT WebSocket server
//
// y-websocket's setupWSConnection() handles:
//   - CRDT sync (YATA algorithm) — no conflicts ever
//   - Late-joiner sync (new clients get full doc history)
//   - Awareness protocol (live cursors, user presence)

const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");
const { v4: uuidv4 } = require("uuid");
const cors = require("cors");
const { setupWSConnection } = require("y-websocket/bin/utils");

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"],
  })
);
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

// ─── Session metadata ─────────────────────────────────────────────────────────
const sessionMeta = new Map();

function getOrCreateMeta(sessionId) {
  if (!sessionMeta.has(sessionId)) {
    sessionMeta.set(sessionId, {
      language: "javascript",
      createdAt: Date.now(),
    });
  }
  return sessionMeta.get(sessionId);
}

// ─── WebSocket upgrade ────────────────────────────────────────────────────────
// URL pattern: ws://host/session/<sessionId>
server.on("upgrade", (req, socket, head) => {
  const parts = (req.url || "").split("/");
  if (parts[1] !== "session" || !parts[2]) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, req);
  });
});

wss.on("connection", (ws, req) => {
  const sessionId = req.url.split("/")[2];
  getOrCreateMeta(sessionId);
  console.log(`[connect]  session=${sessionId}`);

  // setupWSConnection does everything:
  //   1. Sends current Yjs doc state to new client (late-join sync)
  //   2. Applies CRDT updates — conflicts are mathematically impossible
  //   3. Broadcasts updates to all peers in the same doc
  //   4. Syncs awareness (cursors, usernames, colours)
  setupWSConnection(ws, req, {
    docName: sessionId,
    gc: true,
  });

  ws.on("close", () => console.log(`[disconnect] session=${sessionId}`));
});

// ─── REST API ─────────────────────────────────────────────────────────────────

// Health check (used by Railway/Render to verify the server is up)
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Create a new session
app.post("/api/sessions", (req, res) => {
  const sessionId = uuidv4().slice(0, 8);
  getOrCreateMeta(sessionId);
  console.log(`[api] Created session: ${sessionId}`);
  res.json({ sessionId });
});

// Get session info
app.get("/api/sessions/:sessionId", (req, res) => {
  const meta = sessionMeta.get(req.params.sessionId);
  if (!meta) return res.status(404).json({ error: "Session not found" });
  res.json({ sessionId: req.params.sessionId, language: meta.language });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🚀 Backend running on http://localhost:${PORT}`);
  console.log(`   WS endpoint: ws://localhost:${PORT}/session/<id>\n`);
});
