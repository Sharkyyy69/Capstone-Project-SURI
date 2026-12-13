import useThemeStore from '../store/useThemeStore';

export default function ThemeToggle({ className = '' }) {
  const { mode, toggle } = useThemeStore();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
        isDark
          ? 'border-slate-600 bg-slate-700 text-slate-200 hover:bg-slate-600'
          : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
      } ${className}`}
    >
      <span className="text-base">{isDark ? '☀️' : '🌙'}</span>
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
