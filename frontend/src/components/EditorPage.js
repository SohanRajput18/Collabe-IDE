// frontend/src/components/EditorPage.js
// Main editor page — wires Monaco + Yjs CRDT + live cursors

import React, { useEffect, useRef, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { useYjsSession } from "../hooks/useYjsSession";
import Toolbar from "./Toolbar";
import StatusBar from "./StatusBar";
import CursorOverlay from "./CursorOverlay";
import UserPresence from "./UserPresence";

const STARTER = {
  javascript: `// collab.ide 🚀  — open this URL in another tab to collaborate!
// Both cursors are live. Type simultaneously — no conflicts (Yjs CRDT).

function fibonacci(n) {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

for (let i = 0; i < 10; i++) {
  console.log(\`fib(\${i}) = \${fibonacci(i)}\`);
}`,

  python: `# collab.ide 🚀  — open this URL in another tab to collaborate!
# Both cursors are live. Type simultaneously — no conflicts (Yjs CRDT).

def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

for i in range(10):
    print(f"fib({i}) = {fibonacci(i)}")`,

  cpp: `// collab.ide 🚀  — open this URL in another tab to collaborate!
// Both cursors are live. Type simultaneously — no conflicts (Yjs CRDT).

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

  typescript: `// collab.ide 🚀  — open this URL in another tab to collaborate!

function fibonacci(n: number): number {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

for (let i = 0; i < 10; i++) {
  console.log(\`fib(\${i}) = \${fibonacci(i)}\`);
}`,

  go: `// collab.ide 🚀  — open this URL in another tab to collaborate!
package main

import "fmt"

func fibonacci(n int) int {
\tif n <= 1 {
\t\treturn n
\t}
\treturn fibonacci(n-1) + fibonacci(n-2)
}

func main() {
\tfor i := 0; i < 10; i++ {
\t\tfmt.Printf("fib(%d) = %d\\n", i, fibonacci(i))
\t}
}`,
};

export default function EditorPage({ sessionId }) {
  const {
    ytext,
    awareness,
    yjsReady,
    status,
    userCount,
    language,
    setLanguage,
    user,
  } = useYjsSession(sessionId);

  const editorRef  = useRef(null);
  const monacoRef  = useRef(null);
  const bindingRef = useRef(null);

  // ── Create MonacoBinding once both Monaco and Yjs are ready ──────────────
  const tryBind = useCallback(() => {
    if (!editorRef.current || !monacoRef.current || !ytext || !yjsReady) return;
    if (bindingRef.current) return; // already bound

    // Seed the doc with starter code if empty (only first user triggers this)
    if (ytext.length === 0) {
      ytext.insert(0, STARTER[language] ?? STARTER.javascript);
    }

    // MonacoBinding syncs Y.Text ↔ Monaco model bidirectionally
    // It also renders remote selections/cursors inside Monaco via awareness
    bindingRef.current = new MonacoBinding(
      ytext,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      awareness
    );

    // Broadcast our cursor position on every change
    editorRef.current.onDidChangeCursorSelection((e) => {
      if (!awareness) return;
      const model = editorRef.current.getModel();
      if (!model) return;
      awareness.setLocalStateField("cursor", {
        anchor: model.getOffsetAt(e.selection.getStartPosition()),
        head:   model.getOffsetAt(e.selection.getEndPosition()),
      });
    });
  }, [ytext, awareness, yjsReady, language]);

  useEffect(() => { tryBind(); }, [tryBind]);

  // Cleanup binding on unmount
  useEffect(() => () => { bindingRef.current?.destroy(); }, []);

  // ── Editor mount ──────────────────────────────────────────────────────────
  const handleEditorMount = useCallback((editor, monaco) => {
    editorRef.current  = editor;
    monacoRef.current  = monaco;
    tryBind();
  }, [tryBind]);

  // ── Language change ───────────────────────────────────────────────────────
  const handleLanguageChange = useCallback((lang) => {
    setLanguage(lang);
    // Swap starter code if the editor still has the default content
    if (ytext && editorRef.current) {
      const current = editorRef.current.getValue().trim();
      const isDefault = Object.values(STARTER).some((s) => s.trim() === current);
      if (isDefault) {
        ytext.delete(0, ytext.length);
        ytext.insert(0, STARTER[lang] ?? "");
      }
    }
  }, [setLanguage, ytext]);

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

      <div style={styles.editorWrapper}>
        {/* Connecting overlay */}
        {status === "connecting" && (
          <div style={styles.overlay}>
            <div style={styles.overlayInner}>
              <div style={styles.spinner} />
              <span style={styles.overlayText}>Connecting to session…</span>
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

        {/* Floating name badges above remote cursors */}
        <CursorOverlay
          awareness={awareness}
          editor={editorRef.current}
          selfClientId={user?.clientId}
        />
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
};
