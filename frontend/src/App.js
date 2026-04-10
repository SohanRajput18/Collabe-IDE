import React, { useState, useEffect } from "react";
import HomeScreen from "./components/HomeScreen";
import EditorPage from "./components/EditorPage";
import { upsertSession } from "./hooks/sessionHistory";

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

  const handleCreate = async ({ name, password }) => {
    try {
      const res  = await fetch(`${API_BASE}/api/sessions`, { method: "POST" });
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
        sessionStorage.setItem(`collab-ide-pw-${id}`, password);
      }

      navigateTo(`/session/${id}`);
    } catch {
      const id = Math.random().toString(36).slice(2, 10);
      upsertSession({ sessionId: id, name: name || `Session ${id}`, isOwner: true });
      sessionStorage.setItem(`collab-ide-owner-${id}`, "true");
      if (password) {
        sessionStorage.setItem(`collab-ide-pw-${id}`, password);
      }
      navigateTo(`/session/${id}`);
    }
  };

  const handleJoin = (id, password) => {
    // Save/update history as visitor
    upsertSession({ sessionId: id, name: `Session ${id}`, isOwner: false });
    sessionStorage.removeItem(`collab-ide-owner-${id}`);
    if (password) {
      sessionStorage.setItem(`collab-ide-pw-${id}`, password);
    } else {
      sessionStorage.removeItem(`collab-ide-pw-${id}`);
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
