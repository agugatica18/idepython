import { useEffect, useRef, useState } from 'react';
import './Console.css';

/**
 * Console component — displays output, errors, system messages, and input field.
 *
 * Props:
 *   messages: Array of { text: string, type: 'output' | 'error' | 'system' | 'input-echo' }
 *   waitingForInput: boolean — whether Python is waiting for input()
 *   inputPrompt: string — the prompt text from input("...")
 *   onInputSubmit: (value: string) => void — called when user submits input
 */
function Console({ messages, waitingForInput, inputPrompt, onInputSubmit }) {
  const consoleEndRef = useRef(null);
  const inputRef = useRef(null);
  const [inputValue, setInputValue] = useState('');

  // Auto-scroll to bottom when new messages arrive or input appears
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, waitingForInput]);

  // Auto-focus input field when waiting for input
  useEffect(() => {
    if (waitingForInput && inputRef.current) {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [waitingForInput]);

  const handleInputSubmit = (e) => {
    e.preventDefault();
    if (onInputSubmit) {
      onInputSubmit(inputValue);
    }
    setInputValue('');
  };

  const handleKeyDown = (e) => {
    // Prevent event from bubbling to CodeMirror
    e.stopPropagation();
  };

  return (
    <section className="console" aria-label="Consola">
      <div className="console__header">
        <span className="console__title">Consola</span>
      </div>
      <div className="console__output">
        {messages.length === 0 && !waitingForInput ? (
          <div className="console__empty">
            La salida del programa aparecerá aquí...
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`console__line console__line--${msg.type}`}
            >
              {msg.text}
            </div>
          ))
        )}

        {/* Input field — shown when Python calls input() */}
        {waitingForInput && (
          <form className="console__input-form" onSubmit={handleInputSubmit}>
            <span className="console__input-prompt">
              {inputPrompt}
            </span>
            <span className="console__input-caret">›</span>
            <input
              ref={inputRef}
              type="text"
              className="console__input-field"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe aquí..."
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              aria-label="Entrada de datos"
            />
          </form>
        )}

        <div ref={consoleEndRef} />
      </div>
    </section>
  );
}

export default Console;
