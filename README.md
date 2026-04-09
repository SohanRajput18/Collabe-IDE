# collab.ide

Real-time collaborative code editor — React · Monaco · Yjs CRDT · Node.js WebSockets

---

## Project structure

```
collab-ide/
├── package.json              ← root: runs both frontend + backend together
│
├── backend/
│   ├── package.json
│   ├── index.js              ← Express + y-websocket Yjs CRDT server
│   ├── .env.example
│   └── .gitignore
│
└── frontend/
    ├── package.json
    ├── .env                  ← points to localhost:4000 for local dev
    ├── .env.example
    ├── .gitignore
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── index.css
        ├── App.js                        ← client-side router
        ├── hooks/
        │   └── useYjsSession.js          ← Y.Doc + WebsocketProvider + awareness
        └── components/
            ├── EditorPage.js             ← Monaco + MonacoBinding + CursorOverlay
            ├── HomeScreen.js             ← create / join session
            ├── Toolbar.js                ← top bar + language selector
            ├── StatusBar.js              ← bottom bar: status, users, session ID
            ├── LanguageSelector.js       ← 10-language dropdown
            ├── CursorOverlay.js          ← floating name badges above cursors
            └── UserPresence.js           ← avatar pills in toolbar
```

---

## Run locally

```bash
# 1. Install all dependencies
npm install
npm run install:all

# 2. Start both backend (port 4000) + frontend (port 3000)
npm run dev
```

Open http://localhost:3000 → click **+ New Session** → copy the URL → open in a second tab.
Both tabs sync in real time with live cursors and no conflicts.

---

## Deploy to production

### Backend → Railway (recommended) or Render

1. Create a new project on [Railway](https://railway.app) or [Render](https://render.com)
2. Connect your GitHub repo (or push just the `backend/` folder)
3. Set the root directory to `backend`
4. Start command: `node index.js`
5. Add environment variable:
   ```
   FRONTEND_URL=https://your-app.vercel.app
   ```
6. Railway/Render will give you a URL like `https://collab-ide-backend.railway.app`

> **Important:** Railway and Render support WebSocket connections out of the box — no extra config needed.

---

### Frontend → Vercel

1. Push your repo to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Set **Root Directory** to `frontend`
4. Add these environment variables in Vercel dashboard:
   ```
   REACT_APP_API_URL=https://your-backend.railway.app
   REACT_APP_WS_URL=wss://your-backend.railway.app
   ```
   Note: use `wss://` (not `ws://`) for production — Railway/Render serve over HTTPS/WSS.
5. Build command: `npm run build` (auto-detected)
6. Output directory: `build` (auto-detected)
7. Deploy

---

### After deploy — test it

1. Open your Vercel URL
2. Create a session
3. Copy the URL and open in a second browser or incognito tab
4. Type in both — live cursors, no conflicts ✅

---

## How it works

```
Browser A                           Browser B
  Y.Doc ─── MonacoBinding               Y.Doc ─── MonacoBinding
     │                                     │
  WebsocketProvider ─── WSS ─── WebsocketProvider
                           │
                    backend/index.js
                    setupWSConnection()
                    (y-websocket)
                           │
                    In-memory Yjs doc
                    (authoritative for late joiners)
```

**CRDT = no conflicts, ever.**
Every character has a unique ID + reference to its neighbours at insertion time.
Two simultaneous edits at the same position are resolved deterministically — both
clients converge to the same result with zero server coordination.

**Awareness = live cursors.**
Each client broadcasts `{ user: { name, colour }, cursor: { anchor, head } }` through
the same WebSocket connection. y-monaco renders remote cursors inside Monaco.

---

## Tech stack

| Layer | Tech |
|---|---|
| Editor | Monaco Editor (`@monaco-editor/react`) |
| CRDT sync | Yjs + y-websocket + y-monaco |
| Backend | Node.js + Express + ws |
| Frontend | React (Create React App) |
| Deploy: frontend | Vercel |
| Deploy: backend | Railway or Render |
