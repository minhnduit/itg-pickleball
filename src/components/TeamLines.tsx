import type { Team } from '../lib/types'

export function TeamLines({ team, fallback, size, muted = false, bold = false, truncate = false, dark = false }: {
  team: Team | undefined; fallback: string; size: 'sm' | 'md' | 'tv'; muted?: boolean; bold?: boolean; truncate?: boolean; dark?: boolean
}) {
  const tv = size === 'tv'
  const line = `block ${truncate ? 'truncate' : 'break-words'}`
  const mutedText = dark ? 'text-brand-100/50' : 'text-ink-400'
  return (
    <div className="flex min-w-0 flex-1 items-start gap-2">
      {team?.name && (
        <span className={`shrink-0 inline-flex items-center justify-center rounded-md font-bold ${tv ? 'h-10 min-w-14 bg-gold px-2 text-xl text-ink-950' : 'h-6 min-w-8 bg-ink-100 px-1.5 text-xs text-ink-700'} ${muted ? 'opacity-50' : ''}`}>{team.name}</span>
      )}
      <span className={`min-w-0 flex-1 leading-tight ${tv ? 'text-3xl' : size === 'md' ? 'text-base' : 'text-sm'} ${bold ? 'font-bold' : 'font-semibold'} ${muted ? mutedText : ''}`}>
        {team ? <><span className={line}>{team.player1}</span><span className={line}>{team.player2}</span></> : <span className={line}>{fallback}</span>}
      </span>
    </div>
  )
}
