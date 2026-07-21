/**
 * pythonRunner.js — Service for running Python code via Pyodide
 * 
 * Handles:
 * - Loading Pyodide from CDN
 * - Running Python code with stdout/stderr capture
 * - Supporting input() via async code transformation
 * - Error handling and reporting
 */

// ── State ──
let pyodide = null;
let inputResolve = null; // Resolve function for pending input() Promise

// ── Status constants ──
export const PythonStatus = {
  NOT_LOADED: 'not_loaded',
  LOADING: 'loading',
  READY: 'ready',
  ERROR: 'error',
};

/**
 * Initialize Pyodide.
 * @param {function} onOutput - Called with stdout text
 * @param {function} onError - Called with stderr text
 * @returns {Promise<boolean>} - true if loaded successfully
 */
export async function initPython(onOutput, onError) {
  if (pyodide) return true;

  try {
    pyodide = await window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
      stdout: (text) => {
        if (onOutput) onOutput(text);
      },
      stderr: (text) => {
        if (onError) onError(text);
      },
    });

    return true;
  } catch (err) {
    console.error('[pythonRunner] Failed to load Pyodide:', err);
    return false;
  }
}

/**
 * Set up the input bridge between JS and Python.
 * Registers a JS function on globalThis and defines a Python async wrapper.
 */
function setupInputBridge(onInputRequest) {
  // JS side: create a function that returns a Promise
  globalThis.__pylab_request_input = (prompt) => {
    return new Promise((resolve) => {
      inputResolve = resolve;
      if (onInputRequest) {
        onInputRequest(prompt || '');
      }
    });
  };
}

/**
 * Build the Python preamble that wraps user input() calls.
 * 
 * Strategy: We wrap the entire user code inside an async function,
 * with a custom `input` that awaits the JS Promise properly.
 * Then we await the async function.
 */
function wrapCodeForExecution(code) {
  // First, transform the user code to await input() calls
  // This allows the user to write standard synchronous-looking code
  const transformedUserCode = code.replace(/\binput\s*\(/g, 'await input(');

  // Indent all user code by 4 spaces for the async wrapper
  const indentedCode = transformedUserCode
    .split('\n')
    .map((line) => '    ' + line)
    .join('\n');

  return `
import js as __js

async def __pylab_input(__prompt=""):
    """Async input replacement that bridges to JS."""
    __promise = __js.__pylab_request_input(str(__prompt))
    __result = await __promise
    return str(__result)

async def __pylab_main():
    # Make our async input available as 'input' inside user code
    input = __pylab_input
${indentedCode}

await __pylab_main()
`;
}

/**
 * Run Python code.
 * @param {string} code - The Python source code to execute
 * @param {object} callbacks
 *   - onOutput(text): called for each print() line
 *   - onError(text): called for each error line
 *   - onInputRequest(prompt): called when input() is encountered
 *   - onComplete(): called when execution finishes
 */
export async function runCode(code, callbacks = {}) {
  if (!pyodide) {
    if (callbacks.onError) {
      callbacks.onError('Error: Python no está cargado todavía');
    }
    return;
  }

  const { onOutput, onError, onInputRequest, onComplete } = callbacks;

  // Set up stdout/stderr for this run
  pyodide.setStdout({
    batched: (text) => {
      if (onOutput) onOutput(text);
    },
  });

  pyodide.setStderr({
    batched: (text) => {
      if (onError) onError(text);
    },
  });

  // Set up the input bridge
  setupInputBridge(onInputRequest);

  try {
    const wrappedCode = wrapCodeForExecution(code);
    await pyodide.runPythonAsync(wrappedCode);
  } catch (err) {
    const errorMsg = extractPythonError(err);
    if (onError) {
      onError(errorMsg);
    }
  } finally {
    inputResolve = null;
    globalThis.__pylab_request_input = null;
    if (onComplete) onComplete();
  }
}

/**
 * Submit a value for a pending input() call.
 * @param {string} value - The user's input
 */
export function submitInput(value) {
  if (inputResolve) {
    inputResolve(value);
    inputResolve = null;
  }
}

/**
 * Check if Pyodide is loaded and ready.
 */
export function isReady() {
  return pyodide !== null;
}

/**
 * Extract a clean error message from a Pyodide error.
 * Adjusts line numbers to account for the wrapper preamble.
 */
function extractPythonError(err) {
  const msg = err.message || String(err);
  const lines = msg.split('\n').filter((l) => l.trim());

  // Look for common Python error patterns
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (
      line.match(/^(NameError|TypeError|ValueError|SyntaxError|IndentationError|IndexError|KeyError|AttributeError|ZeroDivisionError|FileNotFoundError|ImportError|RuntimeError|StopIteration|OverflowError|RecursionError):/) ||
      line.match(/^\s*(File ".*", line \d+)/)
    ) {
      return lines.slice(i).join('\n');
    }
  }

  return msg;
}
