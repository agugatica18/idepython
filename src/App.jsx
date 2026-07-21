import { useState, useCallback, useEffect, useRef } from 'react';
import CodeEditor from './components/CodeEditor/CodeEditor';
import Toolbar from './components/Toolbar/Toolbar';
import Console from './components/Console/Console';
import { initPython, runCode, submitInput, PythonStatus } from './services/pythonRunner';
import './App.css';

function App() {
  const [code, setCode] = useState('');
  const [consoleMessages, setConsoleMessages] = useState([]);
  const [pythonStatus, setPythonStatus] = useState(PythonStatus.NOT_LOADED);
  const [isRunning, setIsRunning] = useState(false);
  const [waitingForInput, setWaitingForInput] = useState(false);
  const [inputPrompt, setInputPrompt] = useState('');

  // Ref to keep latest consoleMessages for callbacks
  const messagesRef = useRef(consoleMessages);
  messagesRef.current = consoleMessages;

  // Helper to add a message to the console
  const addMessage = useCallback((text, type) => {
    setConsoleMessages((prev) => [...prev, { text, type }]);
  }, []);

  // ── Initialize Pyodide on mount ──
  useEffect(() => {
    let cancelled = false;

    async function loadPython() {
      setPythonStatus(PythonStatus.LOADING);
      addMessage('⏳ Preparando Python...', 'system');

      const success = await initPython(
        // Suppress stdout/stderr during loading (Pyodide internal noise)
        () => {},
        () => {}
      );

      if (cancelled) return;

      if (success) {
        setPythonStatus(PythonStatus.READY);
        addMessage('✅ Python listo', 'system');
      } else {
        setPythonStatus(PythonStatus.ERROR);
        addMessage('❌ Error al cargar Python', 'error');
      }
    }

    loadPython();

    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handle code changes from editor ──
  const handleCodeChange = useCallback((newCode) => {
    setCode(newCode);
  }, []);

  // ── Run code ──
  const handleRun = useCallback(() => {
    if (isRunning || pythonStatus !== PythonStatus.READY) return;

    setIsRunning(true);
    setWaitingForInput(false);

    // Add separator
    addMessage('── Ejecutando ──', 'system');

    runCode(code, {
      onOutput: (text) => {
        addMessage(text, 'output');
      },
      onError: (text) => {
        addMessage(text, 'error');
      },
      onInputRequest: (prompt) => {
        // Show the prompt in the console and activate input field
        if (prompt) {
          addMessage(prompt, 'output');
        }
        setWaitingForInput(true);
        setInputPrompt('');
      },
      onComplete: () => {
        setIsRunning(false);
        setWaitingForInput(false);
        addMessage('── Finalizado ──', 'system');
      },
    });
  }, [code, isRunning, pythonStatus, addMessage]);

  // ── Handle input submission ──
  const handleInputSubmit = useCallback((value) => {
    // Echo what the user typed
    addMessage(`› ${value}`, 'input-echo');
    setWaitingForInput(false);
    setInputPrompt('');

    // Send the value to Pyodide
    submitInput(value);
  }, [addMessage]);

  // ── Clear console ──
  const handleClear = useCallback(() => {
    setConsoleMessages([]);
  }, []);

  const pythonReady = pythonStatus === PythonStatus.READY;
  const statusText =
    pythonStatus === PythonStatus.LOADING
      ? 'Preparando Python...'
      : pythonStatus === PythonStatus.READY
      ? 'Python listo'
      : pythonStatus === PythonStatus.ERROR
      ? 'Error al cargar'
      : 'Cargando...';

  return (
    <div className="app">
      {/* Header */}
      <header className="app__header">
        <div className="app__header-brand">
          <span className="app__header-icon">🐍</span>
          <h1 className="app__header-title">PYTHON LAB</h1>
        </div>
        <div className={`app__status ${pythonReady ? 'app__status--ready' : ''} ${pythonStatus === PythonStatus.LOADING ? 'app__status--loading' : ''}`}>
          <span className="app__status-dot" />
          <span className="app__status-text">{statusText}</span>
        </div>
      </header>

      {/* Editor */}
      <CodeEditor onCodeChange={handleCodeChange} />

      {/* Toolbar */}
      <Toolbar
        onRun={handleRun}
        onClear={handleClear}
        isReady={pythonReady}
        isRunning={isRunning}
      />

      {/* Console */}
      <Console
        messages={consoleMessages}
        waitingForInput={waitingForInput}
        inputPrompt={inputPrompt}
        onInputSubmit={handleInputSubmit}
      />
    </div>
  );
}

export default App;
