import { useEffect, useRef, useState, useCallback } from "react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

const WS_BASE =
  process.env.REACT_APP_WS_URL ||
  `ws://${window.location.hostname}:4000`;

const USER_COLOURS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16",
];

const ADJECTIVES = ["Swift", "Bold", "Calm", "Eager", "Bright", "Sharp", "Quick", "Keen"];
const ANIMALS    = ["Fox", "Owl", "Bear", "Hawk", "Wolf", "Lion", "Deer", "Lynx"];

function randomName() {
  const adj  = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  return `${adj}${noun}`;
}

function randomColour() {
  return USER_COLOURS[Math.floor(Math.random() * USER_COLOURS.length)];
}

// Persist identity in sessionStorage — same tab keeps same user on refresh.
// Two different tabs still get different identities.
function getOrCreateUser() {
  try {
    const stored = sessionStorage.getItem("collab-ide-user");
    if (stored) return JSON.parse(stored);
    const user = {
      name:     randomName(),
      colour:   randomColour(),
      clientId: Math.random().toString(36).slice(2, 8),
    };
    sessionStorage.setItem("collab-ide-user", JSON.stringify(user));
    return user;
  } catch {
    return {
      name:     randomName(),
      colour:   randomColour(),
      clientId: Math.random().toString(36).slice(2, 8),
    };
  }
}

export function useYjsSession(sessionId) {
  const ydocRef     = useRef(null);
  const providerRef = useRef(null);
  const ytextRef    = useRef(null);
  const ymetaRef    = useRef(null);

  const [status, setStatus]          = useState("connecting");
  const [userCount, setUserCount]    = useState(1);
  const [language, setLanguageState] = useState("javascript");
  const [meta, setMetaState]         = useState({});
  const [awareness, setAwareness]    = useState(null);
  const [yjsReady, setYjsReady]      = useState(false);

  const userRef = useRef(getOrCreateUser());

  useEffect(() => {
    if (!sessionId) return;

    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;

    const ytext = ydoc.getText("code");
    ytextRef.current = ytext;

    const ymeta = ydoc.getMap("meta");
    ymetaRef.current = ymeta;

    const provider = new WebsocketProvider(`${WS_BASE}/session`, sessionId, ydoc, {
      connect: true,
    });
    providerRef.current = provider;

    provider.awareness.setLocalStateField("user", {
      name:     userRef.current.name,
      colour:   userRef.current.colour,
      clientId: userRef.current.clientId,
    });

    setAwareness(provider.awareness);

    provider.on("status", ({ status: s }) => {
      if (s === "connected")         setStatus("connected");
      else if (s === "disconnected") setStatus("disconnected");
      else                           setStatus("connecting");
    });

    provider.once("sync", () => setYjsReady(true));

    const onAwarenessChange = () => {
      const uniqueUsers = new Set();
      provider.awareness.getStates().forEach((state, clientId) => {
        uniqueUsers.add(state?.user?.clientId || clientId);
      });
      setUserCount(uniqueUsers.size);
    };
    provider.awareness.on("change", onAwarenessChange);
    onAwarenessChange();

    const onMetaChange = () => {
      const lang = ymeta.get("language");
      if (lang) setLanguageState(lang);
      setMetaState(Object.fromEntries(ymeta.entries()));
    };
    ymeta.observe(onMetaChange);
    onMetaChange();

    return () => {
      ymeta.unobserve(onMetaChange);
      provider.awareness.off("change", onAwarenessChange);
      provider.destroy();
      ydoc.destroy();
      setYjsReady(false);
    };
  }, [sessionId]);

  const setLanguage = useCallback((lang) => {
    ymetaRef.current?.set("language", lang);
  }, []);

  const setMeta = useCallback((key, value) => {
    ymetaRef.current?.set(key, value);
  }, []);

  return {
    ydoc:      ydocRef.current,
    ytext:     ytextRef.current,
    provider:  providerRef.current,
    awareness,
    yjsReady,
    status,
    userCount,
    language,
    meta,
    setLanguage,
    user: userRef.current,
    setMeta,
  };
}
