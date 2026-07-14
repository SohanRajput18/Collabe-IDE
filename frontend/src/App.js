import React, { useState, useEffect } from "react";
import HomeScreen from "./components/HomeScreen";
import EditorPage from "./components/EditorPage";
import { upsertSession } from "./hooks/sessionHistory";

const API_BASE = process.env.REACT_APP_API_URL;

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

  const handleCreate = async ({ name, password }) => {
    try {
      const res  = await fetch(`${API_BASE}/api/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password, language: "javascript" }),
      });
      const data = await res.json();
      const id   = data.sessionId;

      // Save to history as owner
      upsertSession({
        sessionId: id,
        name:      name || `Session ${id}`,
        language:  "javascript",
        isOwner:   true,
        password:  password || null,
      });

      // Store password in sessionStorage so EditorPage can write it to Y.Map
      sessionStorage.setItem(`collab-ide-owner-${id}`, "true");
      if (password) {
        localStorage.setItem(`collab-ide-pw-${id}`, password);
      }

      navigateTo(`/session/${id}`);
    } catch {
      const id = Math.random().toString(36).slice(2, 10);
      upsertSession({ sessionId: id, name: name || `Session ${id}`, isOwner: true });
      sessionStorage.setItem(`collab-ide-owner-${id}`, "true");
      if (password) {
        localStorage.setItem(`collab-ide-pw-${id}`, password);
      }
      navigateTo(`/session/${id}`);
    }
  };

  const handleJoin = (id, password) => {
    // Preserve any existing friendly session name when revisiting from history.
    upsertSession({ sessionId: id, isOwner: false });
    if (password) {
      localStorage.setItem(`collab-ide-pw-${id}`, password);
    }
    navigateTo(`/session/${id}`);
  };

  if (sessionId) {
    return (
      <EditorPage
        key={sessionId}
        sessionId={sessionId}
        onNavigateHome={() => navigateTo("/")}
      />
    );
  }

  return <HomeScreen onCreate={handleCreate} onJoin={handleJoin} />;
}
