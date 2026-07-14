// backend/index.js — Yjs CRDT WebSocket server
//
// y-websocket's setupWSConnection() handles:
//   - CRDT sync (YATA algorithm) — no conflicts ever
//   - Late-joiner sync (new clients get full doc history)
//   - Awareness protocol (live cursors, user presence)

require("dotenv").config();

const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");
const { v4: uuidv4 } = require("uuid");
const cors = require("cors");
const mongoose = require("mongoose");
const { setupWSConnection } = require("y-websocket/bin/utils");

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/collab-ide";
mongoose.connect(mongoUri)
  .then(() => console.log("🚀 Connected to MongoDB successfully."))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ─── Session Schema & Model ──────────────────────────────────────────────────
const sessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  language: { type: String, default: "javascript" },
  password: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  lastVisited: { type: Date, default: Date.now },
});

const Session = mongoose.model("Session", sessionSchema);

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST", "PATCH"],
  })
);
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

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

wss.on("connection", async (ws, req) => {
  const sessionId = req.url.split("/")[2];
  console.log(`[connect]  session=${sessionId}`);

  // Update lastVisited in MongoDB (non-blocking)
  try {
    await Session.findOneAndUpdate(
      { sessionId },
      { $set: { lastVisited: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    console.error(`[db error] Failed to touch session ${sessionId}:`, err);
  }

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
app.post("/api/sessions", async (req, res) => {
  try {
    const { name, password, language } = req.body;
    const sessionId = uuidv4().slice(0, 8);
    const sessionName = name ? name.trim() : `Session ${sessionId}`;

    const session = new Session({
      sessionId,
      name: sessionName,
      password: password || null,
      language: language || "javascript",
    });
    await session.save();

    console.log(`[api] Created session: ${sessionId} ("${sessionName}")`);
    res.json({ sessionId, name: sessionName, language: session.language });
  } catch (error) {
    console.error("Error creating session:", error);
    res.status(500).json({ error: "Failed to create session" });
  }
});

// Get session info
app.get("/api/sessions/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    let session = await Session.findOne({ sessionId });

    // If not found, let's create a default record to ensure it exists
    if (!session) {
      session = new Session({
        sessionId,
        name: `Session ${sessionId}`,
        language: "javascript",
      });
      await session.save();
    }

    res.json({
      sessionId: session.sessionId,
      name: session.name,
      language: session.language,
      hasPassword: !!session.password,
      lastVisited: session.lastVisited,
    });
  } catch (error) {
    console.error("Error fetching session:", error);
    res.status(500).json({ error: "Failed to fetch session details" });
  }
});

// Update session metadata (name, language, or lastVisited)
app.patch("/api/sessions/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { name, language } = req.body;

    const updateFields = {};
    if (name !== undefined) updateFields.name = name.trim();
    if (language !== undefined) updateFields.language = language;
    updateFields.lastVisited = new Date();

    const session = await Session.findOneAndUpdate(
      { sessionId },
      { $set: updateFields },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({
      sessionId: session.sessionId,
      name: session.name,
      language: session.language,
      hasPassword: !!session.password,
    });
  } catch (error) {
    console.error("Error updating session:", error);
    res.status(500).json({ error: "Failed to update session details" });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`\n🚀 Backend running on http://localhost:${PORT}`);
  console.log(`   WS endpoint: ws://localhost:${PORT}/session/<id>\n`);
});
