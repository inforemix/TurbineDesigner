import { useState } from 'react'
import { useTurbineStore } from '../../stores/turbineStore'
import { useThemeStore } from '../../stores/themeStore'
import { Badge } from './badge'
import { Button } from './button'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'
import { Sun, Moon } from 'lucide-react'
import SavePanel from './SavePanel'

export default function Header() {
  const { mode, setMode, savedDesigns } = useTurbineStore()
  const [showSave, setShowSave] = useState(false)
  const { theme, toggleTheme } = useThemeStore()

  return (
    <header
      className="h-14 shrink-0 flex items-center justify-between px-2 sm:px-6 border-b border-border bg-card backdrop-blur-md z-40"
    >
      {/* ── Logo ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-teal via-teal-glow to-bloom-violet flex items-center justify-center shadow-md">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        </div>
        <span className="text-base font-bold tracking-tight text-foreground hidden md:block">
          Turbine<span className="text-teal">Designer</span>
        </span>
        <Badge
          variant="outline"
          className="text-xs px-2 h-6 border-teal/30 text-teal bg-teal/10 font-semibold hidden lg:flex"
        >
          v1.5
        </Badge>
      </div>

      <nav aria-label="Design views" className="flex items-center gap-0.5 rounded-lg border border-border bg-background p-0.5 sm:p-1">
        {([
          ['draw', 'Draw'],
          ['core', 'Core'],
          ['studio', 'Studio'],
          ['view', '3D'],
        ] as const).map(([value, label]) => (
          <Button
            key={value}
            variant="ghost"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className="h-8 px-2 text-xs text-muted-foreground aria-pressed:bg-teal/15 aria-pressed:text-teal aria-pressed:hover:bg-teal/25 sm:px-3 sm:text-sm"
          >
            {label}
          </Button>
        ))}
      </nav>

      {/* ── Right controls ────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 relative">
        {/* Save button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-label="Save and load designs"
              aria-expanded={showSave}
              onClick={() => setShowSave(v => !v)}
              className={`h-10 px-3 text-sm font-semibold border-border bg-background transition-colors ${
                showSave ? 'text-teal border-teal/40 bg-teal/5' : 'text-muted-foreground hover:text-teal hover:border-teal/40'
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span className="hidden md:inline ml-1.5">Save</span>
              {savedDesigns.length > 0 && (
                <Badge className="ml-1.5 text-xs h-5 px-1.5 bg-teal/20 text-teal border-teal/30 font-bold">
                  {savedDesigns.length}
                </Badge>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Save & load designs</TooltipContent>
        </Tooltip>

        {/* Save dropdown panel */}
        {showSave && <SavePanel onClose={() => setShowSave(false)} />}

        {/* Theme toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
              className="border-border bg-background text-muted-foreground hover:text-foreground hover:border-teal/30"
            >
              {theme === 'dark'
                ? <Sun size={20} />
                : <Moon size={20} />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  )
}
