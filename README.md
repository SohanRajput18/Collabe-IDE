# Collab IDE

Collab IDE is a real-time collaborative code editor built for seamless pair programming and simultaneous editing. It solves the synchronization problem by combining Yjs CRDTs (Conflict-free Replicated Data Types) with WebSockets to guarantee conflict-free state resolution, live user cursor tracking, and persistent session histories across multiple browsers.

---

## Features

* **Conflict-Free Collaboration:** Real-time synchronized editing powered by the Yjs YATA CRDT resolution algorithm.
* **Live Cursors & Presence:** Visual tracking of other collaborators' editor selections, usernames, and dynamic avatar colors.
* **Database-Synced Session History:** Sidebar tracking that logs user session details persistently in MongoDB, synchronizing custom session names across different browsers (e.g., Chrome and Edge).
* **Multi-Language Support:** Instant syntax highlighting and default templates for JavaScript, TypeScript, Python, C++, and Go.
* **Access Control:** Password-secured workspace sessions mapped directly to shared document states.
* **Clipboard Interaction:** Glassmorphic toast notification feedback upon copying session links.

---

## Tech Stack

### Frontend
* **Core:** React (Create React App), Vanilla CSS
* **Code Editor:** Monaco Editor (`@monaco-editor/react`)
* **Real-time & CRDTs:** Yjs, `y-websocket`, `y-monaco`

### Backend
* **Runtime:** Node.js
* **Framework:** Express
* **WebSockets:** `ws` library
* **Database:** MongoDB (via Mongoose)

---

## Architecture

```
┌────────────────────────┐         ┌────────────────────────┐
│   Browser A (React)    │         │   Browser B (React)    │
│  ┌──────────────────┐  │         │  ┌──────────────────┐  │
│  │ Monaco Editor    │  │         │  │ Monaco Editor    │  │
│  └────────┬─────────┘  │         │  └────────┬─────────┘  │
│           │            │         │           │            │
│      y-monaco          │         │      y-monaco          │
│           │            │         │           │            │
│         Y.Doc          │         │         Y.Doc          │
│           │            │         │           │            │
│   WebsocketProvider    │         │   WebsocketProvider    │
└───────────┬────────────┘         └───────────┬────────────┘
            │                                  │
            │           WebSockets (WSS)       │
            └───────────────┬──────────────────┘
                            │
                            ▼
                ┌───────────────────────┐
                │    Node.js Backend    │
                │ ┌───────────────────┐ │
                │ │ setupWSConnection │ │
                │ └─────────┬─────────┘ │
                │           │           │
                │        MongoDB        │
                │    (Persisted Meta)   │
                └───────────────────────┘
```

* **CRDT Resolution:** Simultaneous inputs merge deterministically on the client-side. The backend hosts an in-memory document state to instantly sync new joiners with the complete document history.
* **State & Metadata Sync:** While code content merges through Yjs, session metadata (like the custom session names, current programming languages, and passwords) is fetched and managed using REST APIs backed by MongoDB.

---

## Project Structure

```
collab-ide-deploy/
├── package.json              # Root script runner for concurrent dev processes
├── backend/
│   ├── index.js              # Express app, websocket upgrade server, and Mongoose connection
│   ├── package.json          # Node dependencies (express, ws, mongoose, dotenv)
│   └── .env.example          # Template environment configurations
└── frontend/
    ├── package.json          # React config and proxy setup
    ├── src/
    │   ├── App.js            # Main application router
    │   ├── hooks/
    │   │   ├── useYjsSession.js   # Yjs provider initializer, awareness handler, and state watchers
    │   │   └── sessionHistory.js  # Utility handlers for browser history storage
    │   └── components/
    │       ├── EditorPage.js      # Monaco Binding container & database-synchronizer
    │       ├── SessionSidebar.js  # Sidebar displaying previous sessions and database rename logic
    │       ├── StatusBar.js       # User list counter, status indicator, and copy toast
    │       └── CursorOverlay.js   # Name tags rendering above remote cursor positions
```

---

## Environment Variables

### Backend (`/backend/.env`)

| Variable | Required | Description | Default |
| :--- | :--- | :--- | :--- |
| `PORT` | No | Port the backend Express and WebSocket server runs on | `4000` |
| `MONGODB_URI` | Yes | MongoDB Connection URL | `mongodb://localhost:27017/collab-ide` |
| `FRONTEND_URL` | No | Frontend host address allowed for CORS policy requests | `http://localhost:3000` |

### Frontend (`/frontend/.env`)

| Variable | Required | Description | Default |
| :--- | :--- | :--- | :--- |
| `REACT_APP_API_URL` | Yes | Root URL of the backend REST endpoints | `http://localhost:4000` |
| `REACT_APP_WS_URL` | Yes | Root URL of the backend WebSocket upgrade listener | `ws://localhost:4000` |

---

## Getting Started

### Prerequisites
* Node.js (v18+)
* MongoDB running locally (default: `localhost:27017`) or a remote MongoDB Atlas URI

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/collab-ide.git
   cd collab-ide
   ```

2. **Install all dependencies (Frontend and Backend):**
   ```bash
   npm run install:all
   ```

3. **Configure Environment Variables:**
   * Create `/backend/.env` matching the schema in `backend/.env.example`.
   * Create `/frontend/.env` pointing to your local backend server.

4. **Run the Application:**
   ```bash
   npm run dev
   ```
   *The root dev script executes the frontend (port 3000) and backend (port 4000) concurrently.*

---

## API Endpoints

### `POST /api/sessions`
* **Purpose:** Creates a new collaborative session.
* **Request Body:**
  ```json
  {
    "name": "Custom Session Name",
    "password": "optionalPassword",
    "language": "javascript"
  }
  ```
* **Response:** `{ "sessionId": "string", "name": "string", "language": "string" }`

### `GET /api/sessions/:sessionId`
* **Purpose:** Fetches metadata details for the specified session.
* **Response:**
  ```json
  {
    "sessionId": "fd5e9ea5",
    "name": "Custom Session Name",
    "language": "javascript",
    "hasPassword": true,
    "lastVisited": "2026-07-14T10:06:14.303Z"
  }
  ```

### `PATCH /api/sessions/:sessionId`
* **Purpose:** Modifies session attributes (e.g., renames the session or changes the active workspace language).
* **Request Body:**
  ```json
  {
    "name": "Updated Name",
    "language": "python"
  }
  ```

---

## Security

* **Shared Session Password Protection:** Access to specific workspaces can be restricted behind password gates. Correct passwords are saved locally to `sessionStorage`/`localStorage` to authenticate Yjs CRDT bindings.
* **Secure API Transmissions:** Passwords stored in MongoDB are validated locally. The REST API only transmits boolean indicators (`hasPassword: true`) without exposing passwords in GET payloads.
