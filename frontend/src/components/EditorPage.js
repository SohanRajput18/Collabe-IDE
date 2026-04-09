import React, { useEffect, useRef, useCallback, useState } from "react";
import Editor from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { useYjsSession } from "../hooks/useYjsSession";
import { upsertSession } from "../hooks/sessionHistory";
import Toolbar from "./Toolbar";
import StatusBar from "./StatusBar";
import CursorOverlay from "./CursorOverlay";
import UserPresence from "./UserPresence";
import SessionSidebar from "./SessionSidebar";

const STARTER = {
  javascript: `// collab.ide - open this URL in another tab to collaborate!
// Both cursors are live. Type simultaneously with no conflicts.

function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

for (let i = 0; i < 10; i++) {
  console.log(\`fib(\${i}) = \${fibonacci(i)}\`);
}`,
  python: `# collab.ide - open this URL in another tab to collaborate!

def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

for i in range(10):
    print(f"fib({i}) = {fibonacci(i)}")`,
  cpp: `// collab.ide

#include <iostream>

int fibonacci(int n) {
    if (n <= 1) return n;
    return fibonacci(n - 1) + fibonacci(n - 2);
}

int main() {
    for (int i = 0; i < 10; i++)
        std::cout << "fib(" << i << ") = " << fibonacci(i) << "\\n";
    return 0;
}`,
  typescript: `// collab.ide

function fibonacci(n: number): number {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

for (let i = 0; i < 10; i++) {
  console.log(\`fib(\${i}) = \${fibonacci(i)}\`);
}`,
  go: `// collab.ide
package main

import "fmt"

func fibonacci(n int) int {
	if n <= 1 { return n }
	return fibonacci(n-1) + fibonacci(n-2)
}

func main() {
	for i := 0; i < 10; i++ {
		fmt.Printf("fib(%d) = %d\\n", i, fibonacci(i))
	}
}`,
};

export default function EditorPage({ sessionId, onNavigateHome }) {
  const {
    ytext,
    awareness,
    yjsReady,
    status,
    userCount,
    language,
    meta,
    setLanguage,
    setMeta,
    user,
  } = useYjsSession(sessionId);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const bindingRef = useRef(null);

  const [pwGate, setPwGate] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");
  const [accessGranted, setAccessGranted] = useState(false);

  const sessionPassword = meta.password || null;
  const storedPassword = sessionStorage.getItem(`collab-ide-pw-${sessionId}`) || "";
  const isOwner = sessionStorage.getItem(`collab-ide-owner-${sessionId}`) === "true";

  useEffect(() => {
    setPwGate(false);
    setPwInput("");
    setPwError("");
    setAccessGranted(false);
  }, [sessionId]);

  useEffect(() => {
    if (!yjsReady || !isOwner || !storedPassword) return;
    if (sessionPassword !== storedPassword) {
      setMeta("password", storedPassword);
    }
  }, [isOwner, sessionPassword, setMeta, storedPassword, yjsReady]);

  useEffect(() => {
    if (!yjsReady) return;

    if (!sessionPassword || isOwner) {
      setAccessGranted(true);
      setPwGate(false);
      return;
    }

    if (storedPassword && storedPassword === sessionPassword) {
      setAccessGranted(true);
      setPwGate(false);
      return;
    }

    setAccessGranted(false);
    setPwGate(true);
  }, [isOwner, sessionPassword, storedPassword, yjsReady]);

  const checkPassword = () => {
    if (pwInput === sessionPassword) {
      sessionStorage.setItem(`collab-ide-pw-${sessionId}`, pwInput);
      setAccessGranted(true);
      setPwGate(false);
      setPwError("");
    } else {
      setPwError("Wrong password");
    }
  };

  const tryBind = useCallback(() => {
    if (!editorRef.current || !monacoRef.current || !ytext || !yjsReady) return;
    if (bindingRef.current) return;
    if (ytext.length === 0) {
      ytext.insert(0, STARTER[language] ?? STARTER.javascript);
    }
    bindingRef.current = new MonacoBinding(
      ytext,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      awareness
    );
  }, [ytext, awareness, yjsReady, language]);

  useEffect(() => {
    tryBind();
  }, [tryBind]);

  useEffect(() => () => {
    bindingRef.current?.destroy();
  }, []);

  useEffect(() => {
    if (sessionId && language) {
      upsertSession({ sessionId, language });
    }
  }, [sessionId, language]);

  const handleSidebarNavigate = (newSessionId) => {
    window.history.pushState({}, "", `/session/${newSessionId}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  const handleEditorMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    tryBind();
  }, [tryBind]);

  const handleLanguageChange = useCallback((lang) => {
    setLanguage(lang);
    if (ytext && editorRef.current) {
      const current = editorRef.current.getValue().trim();
      const isDefault = Object.values(STARTER).some((sample) => sample.trim() === current);
      if (isDefault) {
        ytext.delete(0, ytext.length);
        ytext.insert(0, STARTER[lang] ?? "");
      }
    }
  }, [setLanguage, ytext]);

  if (pwGate || (yjsReady && sessionPassword && !accessGranted)) {
    return (
      <div style={styles.pwPage}>
        <div style={styles.pwCard}>
          <div style={styles.pwLock}>Locked</div>
          <p style={styles.pwTitle}>This session is password protected</p>
          <input
            autoFocus
            type="password"
            placeholder="Enter session password"
            value={pwInput}
            onChange={(e) => {
              setPwInput(e.target.value);
              setPwError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && checkPassword()}
            style={styles.pwInput}
          />
          {pwError && <p style={styles.pwError}>{pwError}</p>}
          <div style={styles.pwActions}>
            <button style={styles.pwCancel} onClick={onNavigateHome}>Back</button>
            <button style={styles.pwSubmit} onClick={checkPassword}>Enter</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.root}>
      <Toolbar
        language={language}
        onLanguageChange={handleLanguageChange}
        sessionId={sessionId}
        status={status}
        rightSlot={
          <UserPresence awareness={awareness} selfClientId={user?.clientId} />
        }
      />

      <div style={styles.body}>
        <SessionSidebar
          currentSessionId={sessionId}
          onNavigate={handleSidebarNavigate}
        />

        <div style={styles.editorWrapper}>
          {status === "connecting" && (
            <div style={styles.overlay}>
              <div style={styles.overlayInner}>
                <div style={styles.spinner} />
                <span style={styles.overlayText}>Connecting to session...</span>
              </div>
            </div>
          )}

          <Editor
            height="100%"
            language={language}
            defaultValue=""
            onMount={handleEditorMount}
            theme="vs-dark"
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              fontLigatures: true,
              lineHeight: 22,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: "on",
              padding: { top: 16, bottom: 16 },
              renderLineHighlight: "line",
              cursorBlinking: "phase",
              smoothScrolling: true,
              tabSize: 2,
              insertSpaces: true,
              automaticLayout: true,
            }}
          />

          <CursorOverlay
            awareness={awareness}
            editor={editorRef.current}
            selfClientId={user?.clientId}
          />
        </div>
      </div>

      <StatusBar
        status={status}
        sessionId={sessionId}
        userCount={userCount}
        language={language}
        userName={user?.name}
        userColour={user?.colour}
      />
    </div>
  );
}

const styles = {
  root: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    background: "#1e1e1e",
    overflow: "hidden",
  },
  body: {
    flex: 1,
    display: "flex",
    overflow: "hidden",
  },
  editorWrapper: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  overlay: {
    position: "absolute",
    inset: 0,
    background: "rgba(0,0,0,0.65)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    backdropFilter: "blur(2px)",
  },
  overlayInner: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12,
  },
  spinner: {
    width: 24,
    height: 24,
    border: "2px solid #1f2937",
    borderTopColor: "#3b82f6",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  overlayText: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    color: "#6b7280",
  },
  pwPage: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#080808",
  },
  pwCard: {
    background: "#0f0f0f",
    border: "1px solid #1a1a1a",
    borderRadius: 12,
    padding: "40px 36px",
    width: 360,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12,
  },
  pwLock: {
    fontSize: 18,
    marginBottom: 4,
    fontFamily: "'JetBrains Mono', monospace",
    color: "#9ca3af",
  },
  pwTitle: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 12,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 8,
  },
  pwInput: {
    width: "100%",
    background: "#0a0a0a",
    border: "1px solid #1e1e1e",
    borderRadius: 6,
    color: "#d1d5db",
    padding: "10px 12px",
    fontSize: 13,
    fontFamily: "'JetBrains Mono', monospace",
    outline: "none",
  },
  pwError: {
    color: "#ef4444",
    fontSize: 11,
    fontFamily: "'JetBrains Mono', monospace",
    alignSelf: "flex-start",
  },
  pwActions: {
    display: "flex",
    gap: 8,
    width: "100%",
    marginTop: 4,
  },
  pwCancel: {
    flex: 1,
    background: "transparent",
    border: "1px solid #1e1e1e",
    borderRadius: 8,
    color: "#6b7280",
    padding: "10px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: "pointer",
  },
  pwSubmit: {
    flex: 2,
    background: "#3b82f6",
    border: "none",
    borderRadius: 8,
    color: "#fff",
    padding: "10px",
    fontSize: 12,
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 600,
    cursor: "pointer",
  },
};
