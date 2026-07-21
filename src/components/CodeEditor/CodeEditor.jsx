import { useEffect, useRef } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { defaultKeymap, indentWithTab, history, historyKeymap } from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle, indentOnInput, bracketMatching } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import './CodeEditor.css';

const DEFAULT_CODE = `# 🐍 ¡Bienvenido a Python Lab!
# Escribe tu código Python aquí

nombre = "Mundo"
print("¡Hola", nombre + "!")

for i in range(1, 6):
    print("Número:", i)
`;

function CodeEditor({ onCodeChange }) {
  const editorRef = useRef(null);
  const viewRef = useRef(null);

  useEffect(() => {
    if (editorRef.current && !viewRef.current) {
      const state = EditorState.create({
        doc: DEFAULT_CODE,
        extensions: [
          // Core
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          history(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),

          // Keymaps
          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
            ...closeBracketsKeymap,
            indentWithTab,
          ]),

          // Language
          python(),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),

          // Theme
          oneDark,

          // Tab size
          EditorState.tabSize.of(4),

          // Update listener — notify parent of code changes
          EditorView.updateListener.of((update) => {
            if (update.docChanged && onCodeChange) {
              onCodeChange(update.state.doc.toString());
            }
          }),

          // Custom theme overrides for mobile comfort
          EditorView.theme({
            '&': {
              fontSize: '14px',
              height: '100%',
            },
            '.cm-scroller': {
              fontFamily: "var(--font-mono)",
              lineHeight: '1.6',
              overflow: 'auto',
            },
            '.cm-gutters': {
              backgroundColor: 'transparent',
              borderRight: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)',
              minWidth: '40px',
            },
            '.cm-activeLineGutter': {
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
            },
            '.cm-content': {
              padding: '8px 0',
              caretColor: 'var(--accent-blue)',
            },
            '.cm-cursor': {
              borderLeftColor: 'var(--accent-blue)',
              borderLeftWidth: '2px',
            },
            '.cm-activeLine': {
              backgroundColor: 'rgba(88, 166, 255, 0.06)',
            },
          }),
        ],
      });

      const view = new EditorView({
        state,
        parent: editorRef.current,
      });

      viewRef.current = view;

      // Notify parent of initial code
      if (onCodeChange) {
        onCodeChange(DEFAULT_CODE);
      }
    }

    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="code-editor" aria-label="Editor de código Python">
      <div className="code-editor__container" ref={editorRef} />
    </section>
  );
}

export default CodeEditor;
