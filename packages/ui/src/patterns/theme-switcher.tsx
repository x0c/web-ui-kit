import { Monitor, Moon, Sun } from 'lucide-react'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '../primitives/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../primitives/dropdown-menu'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const DEFAULT_STORAGE_KEY = 'x0c_theme'

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function subscribeSystemTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

/** Applies a ThemeMode to document.documentElement via the data-theme attribute. */
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved: ResolvedTheme = mode === 'system' ? getSystemTheme() : mode
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    if (mode === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', mode)
    }
  }
  return resolved
}

export interface UseThemeOptions {
  storageKey?: string
  defaultTheme?: ThemeMode
}

/** Persistent light/dark/system theme hook synchronized with @x0c/tokens data-theme attributes. */
export function useTheme({
  storageKey = DEFAULT_STORAGE_KEY,
  defaultTheme = 'system',
}: UseThemeOptions = {}) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return defaultTheme
    try {
      const stored = window.localStorage.getItem(storageKey)
      if (isThemeMode(stored)) return stored
    } catch {
      // Ignore restricted storage environments.
    }
    return defaultTheme
  })

  const systemTheme = useSyncExternalStore<ResolvedTheme>(
    subscribeSystemTheme,
    getSystemTheme,
    () => 'light',
  )
  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next)
      applyTheme(next)
      try {
        window.localStorage.setItem(storageKey, next)
      } catch {
        // Ignore restricted storage environments.
      }
    },
    [storageKey],
  )

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return { theme, setTheme, resolvedTheme }
}

export interface ThemeLabels {
  label?: string
  light?: string
  dark?: string
  system?: string
}

const DEFAULT_LABELS: Required<ThemeLabels> = {
  label: 'Theme',
  light: 'Light',
  dark: 'Dark',
  system: 'System',
}

/** Compact monochrome theme dropdown for AppTopbar or standalone surfaces. */
export function ThemeSwitcher({
  value,
  onChange,
  labels,
  compactOnMobile = true,
}: {
  value: ThemeMode
  onChange: (value: ThemeMode) => void
  labels?: ThemeLabels
  compactOnMobile?: boolean
}) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const Icon = value === 'light' ? Sun : value === 'dark' ? Moon : Monitor
  const activeLabel = value === 'light' ? t.light : value === 'dark' ? t.dark : t.system

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t.label}
          className="h-8 gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <Icon className="size-3.5" />
          <span className={compactOnMobile ? 'hidden sm:inline' : undefined}>{activeLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[132px]">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => isThemeMode(v) && onChange(v)}>
          <DropdownMenuRadioItem value="light">{t.light}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">{t.dark}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">{t.system}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Radio-group theme selector designed to live inside AppTopbar/AdminShell userMenuExtra. */
export function ThemeMenuGroup({
  value,
  onChange,
  labels,
}: {
  value: ThemeMode
  onChange: (value: ThemeMode) => void
  labels?: ThemeLabels
}) {
  const t = { ...DEFAULT_LABELS, ...labels }
  return (
    <>
      <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground">
        {t.label}
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup value={value} onValueChange={(v) => isThemeMode(v) && onChange(v)}>
        <DropdownMenuRadioItem value="light">{t.light}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="dark">{t.dark}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="system">{t.system}</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </>
  )
}
