interface Props {
  title?: string
}

export function TitleBar({ title }: Props): JSX.Element {
  return (
    <div
      className="flex items-center justify-between h-9 px-4 bg-slate-950 border-b border-slate-800/50 flex-shrink-0"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      {/* Titre centré */}
      <span className="text-slate-500 text-xs select-none">
        {title ?? 'CreateXCobblemon Launcher'}
      </span>

      {/* Boutons fenêtre — no-drag pour qu'ils restent cliquables */}
      <div
        className="flex items-center gap-1"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <button
          onClick={() => window.api.window.minimize()}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
          title="Réduire"
        >
          <svg width="10" height="1" viewBox="0 0 10 1" fill="currentColor">
            <rect width="10" height="1" />
          </svg>
        </button>
        <button
          onClick={() => window.api.window.close()}
          className="w-7 h-7 flex items-center justify-center rounded hover:bg-red-600 text-slate-400 hover:text-white transition-colors"
          title="Fermer"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
