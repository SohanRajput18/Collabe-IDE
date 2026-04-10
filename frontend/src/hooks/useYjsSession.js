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

const USER_PROFILE_KEY = "collab-ide-user-profile";
const USER_CLIENT_ID_KEY = "collab-ide-user-client-id";

function randomColour() {
  return USER_COLOURS[Math.floor(Math.random() * USER_COLOURS.length)];
}

function readStoredProfile() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_PROFILE_KEY) || "null");
  } catch {
    return null;
  }
}

function getOrCreateClientId() {
  try {
    const stored = sessionStorage.getItem(USER_CLIENT_ID_KEY);
    if (stored) return stored;

    const clientId = Math.random().toString(36).slice(2, 8);
    sessionStorage.setItem(USER_CLIENT_ID_KEY, clientId);
    return clientId;
  } catch {
    return Math.random().toString(36).slice(2, 8);
  }
}

function buildUser() {
  const profile = readStoredProfile();
  return {
    name: profile?.name || "",
    colour: profile?.colour || randomColour(),
    clientId: getOrCreateClientId(),
  };
}

function persistUserProfile(user) {
  try {
    sessionStorage.setItem(
      USER_PROFILE_KEY,
      JSON.stringify({ name: user.name, colour: user.colour })
    );
  } catch {
    // ignore storage failures
  }
}

export function useYjsSession(sessionId) {
  const ydocRef = useRef(null);
  const providerRef = useRef(null);
  const ytextRef = useRef(null);
  const ymetaRef = useRef(null);

  const [status, setStatus] = useState("connecting");
  const [userCount, setUserCount] = useState(1);
  const [language, setLanguageState] = useState("javascript");
  const [meta, setMetaState] = useState({});
  const [awareness, setAwareness] = useState(null);
  const [yjsReady, setYjsReady] = useState(false);
  const [user, setUser] = useState(buildUser);

  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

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
      name: userRef.current.name,
      colour: userRef.current.colour,
      clientId: userRef.current.clientId,
    });

    setAwareness(provider.awareness);

    provider.on("status", ({ status: nextStatus }) => {
      if (nextStatus === "connected") setStatus("connected");
      else if (nextStatus === "disconnected") setStatus("disconnected");
      else setStatus("connecting");
    });

    provider.once("sync", () => setYjsReady(true));

    const onAwarenessChange = () => {
      const uniqueUsers = new Set();
      provider.awareness.getStates().forEach((state, awarenessClientId) => {
        uniqueUsers.add(state?.user?.clientId || awarenessClientId);
      });
      setUserCount(uniqueUsers.size);
    };

    provider.awareness.on("change", onAwarenessChange);
    onAwarenessChange();

    const onMetaChange = () => {
      const nextLanguage = ymeta.get("language");
      if (nextLanguage) setLanguageState(nextLanguage);
      setMetaState(Object.fromEntries(ymeta.entries()));
    };

    ymeta.observe(onMetaChange);
    onMetaChange();

    return () => {
      ymeta.unobserve(onMetaChange);
      provider.awareness.off("change", onAwarenessChange);
      provider.destroy();
      ydoc.destroy();
      providerRef.current = null;
      ydocRef.current = null;
      ytextRef.current = null;
      ymetaRef.current = null;
      setAwareness(null);
      setMetaState({});
      setYjsReady(false);
    };
  }, [sessionId]);

  const setLanguage = useCallback((nextLanguage) => {
    ymetaRef.current?.set("language", nextLanguage);
  }, []);

  const setMeta = useCallback((key, value) => {
    ymetaRef.current?.set(key, value);
  }, []);

  const setUserName = useCallback((name) => {
    const trimmed = name.trim();
    setUser((currentUser) => {
      const nextUser = { ...currentUser, name: trimmed };
      persistUserProfile(nextUser);
      providerRef.current?.awareness.setLocalStateField("user", {
        name: nextUser.name,
        colour: nextUser.colour,
        clientId: nextUser.clientId,
      });
      return nextUser;
    });
  }, []);

  return {
    ydoc: ydocRef.current,
    ytext: ytextRef.current,
    provider: providerRef.current,
    awareness,
    yjsReady,
    status,
    userCount,
    language,
    meta,
    setLanguage,
    user,
    setUserName,
    setMeta,
  };
}
