import './Toolbar.css';

function Toolbar({ onRun, onClear, isReady, isRunning }) {
  return (
    <div className="toolbar" role="toolbar" aria-label="Acciones">
      <button
        className={`toolbar__btn toolbar__btn--run ${isRunning ? 'toolbar__btn--running' : ''}`}
        onClick={onRun}
        disabled={!isReady || isRunning}
        title={
          !isReady
            ? 'Python cargando...'
            : isRunning
            ? 'Ejecutando...'
            : 'Ejecutar código'
        }
      >
        <span className="toolbar__btn-icon">
          {isRunning ? '⏳' : '▶'}
        </span>
        <span className="toolbar__btn-label">
          {isRunning ? 'Ejecutando...' : 'Ejecutar'}
        </span>
      </button>

      <button
        className="toolbar__btn toolbar__btn--clear"
        onClick={onClear}
        title="Limpiar consola"
      >
        <span className="toolbar__btn-icon">🗑</span>
        <span className="toolbar__btn-label">Limpiar</span>
      </button>
    </div>
  );
}

export default Toolbar;
