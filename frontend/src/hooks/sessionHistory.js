// frontend/src/hooks/sessionHistory.js
// Plain utility functions — NOT a hook. No React imports needed.

const STORAGE_KEY = "collab-ide-history";
const MAX_ENTRIES = 20;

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
  } catch {}
}

export function getHistory() {
  return readHistory().sort((a, b) => b.lastVisited - a.lastVisited);
}

export function upsertSession({ sessionId, name, language, isOwner }) {
  const entries = readHistory();
  const idx = entries.findIndex((e) => e.sessionId === sessionId);
  const now = Date.now();
  if (idx >= 0) {
    entries[idx] = {
      ...entries[idx],
      name:        name     ?? entries[idx].name,
      language:    language ?? entries[idx].language,
      isOwner:     isOwner  ?? entries[idx].isOwner,
      lastVisited: now,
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