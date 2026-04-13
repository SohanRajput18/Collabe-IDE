// frontend/src/hooks/sessionHistory.js
// Plain utility functions — NOT a hook. No React imports needed.

const STORAGE_KEY = "collab-ide-history";
const MAX_ENTRIES = 20;
const HISTORY_EVENT = "collab-ide-history-changed";

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeHistory(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(HISTORY_EVENT));
  } catch {}
}

export function getHistory() {
  return readHistory().sort((a, b) => b.lastVisited - a.lastVisited);
}

export function upsertSession({ sessionId, name, language, isOwner, touch = true }) {
  const entries = readHistory();
  const idx = entries.findIndex((e) => e.sessionId === sessionId);
  const now = Date.now();
  if (idx >= 0) {
    entries[idx] = {
      ...entries[idx],
      name:        name     ?? entries[idx].name,
      language:    language ?? entries[idx].language,
      isOwner:     isOwner  ?? entries[idx].isOwner,
      lastVisited: touch ? now : entries[idx].lastVisited,
    };
  } else {
    entries.unshift({
      sessionId,
      name:        name ?? `Session ${sessionId}`,
      language:    language ?? "javascript",
      isOwner:     isOwner ?? false,
      createdAt:   now,
      lastVisited: now,
    });
  }
  writeHistory(entries.slice(0, MAX_ENTRIES));
}

export function touchSession(sessionId, updates = {}) {
  if (!sessionId) return;
  upsertSession({ sessionId, ...updates });
}

export function renameSession(sessionId, newName) {
  const entries = readHistory();
  const idx = entries.findIndex((e) => e.sessionId === sessionId);
  if (idx >= 0) {
    entries[idx].name = newName;
    writeHistory(entries);
  }
}

export function removeSession(sessionId) {
  writeHistory(readHistory().filter((e) => e.sessionId !== sessionId));
}

export function subscribeHistory(listener) {
  window.addEventListener(HISTORY_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(HISTORY_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
