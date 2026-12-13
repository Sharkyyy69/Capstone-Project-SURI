import useA11yStore from '../store/useA11yStore';

export default function ColorBlindToggle({ className = '' }) {
  const { colorBlind, toggleColorBlind } = useA11yStore();

  return (
    <button
      type="button"
      onClick={toggleColorBlind}
      aria-label={colorBlind ? 'Disable color blind mode' : 'Enable color blind mode'}
      title="Deuteranopia-safe palette"
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
        colorBlind
          ? 'border-blue-500 bg-blue-100 text-blue-800 hover:bg-blue-200'
          : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'
      } ${className}`}
    >
      <span className="text-base">👁️</span>
      <span>{colorBlind ? 'Color Blind: On' : 'Color Blind'}</span>
    </button>
  );
}
