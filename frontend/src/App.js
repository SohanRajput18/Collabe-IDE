// frontend/src/App.js
// Simple client-side router: / → HomeScreen, /session/:id → EditorPage
// No react-router — keeps deps minimal.

import React, { useState, useEffect } from "react";
import HomeScreen from "./components/HomeScreen";
import EditorPage from "./components/EditorPage";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:4000";

function getSessionFromURL() {
  const parts = window.location.pathname.split("/");
  if (parts[1] === "session" && parts[2]) return parts[2];
  return null;
}

function navigateTo(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export default function App() {
  const [sessionId, setSessionId] = useState(getSessionFromURL);

  useEffect(() => {
    const onPop = () => setSessionId(getSessionFromURL());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const handleCreate = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/sessions`, { method: "POST" });
      const data = await res.json();
      navigateTo(`/session/${data.sessionId}`);
    } catch {
      // Fallback: generate ID client-side if server unreachable
      const id = Math.random().toString(36).slice(2, 10);
      navigateTo(`/session/${id}`);
    }
  };

  const handleJoin = (id) => navigateTo(`/session/${id}`);

  if (sessionId) return <EditorPage sessionId={sessionId} />;
  return <HomeScreen onCreate={handleCreate} onJoin={handleJoin} />;
}
