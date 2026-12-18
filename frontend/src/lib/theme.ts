import { useCallback, useEffect, useSyncExternalStore } from "react"

export type ThemePref = "light" | "dark" | "system"
const KEY = "memelend.theme"
const media = () => window.matchMedia("(prefers-color-scheme: dark)")

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function readPref(): ThemePref {
  const v = localStorage.getItem(KEY)
  return v === "light" || v === "dark" ? v : "system"
}

function resolve(pref: ThemePref): "light" | "dark" {
  return pref === "system" ? (media().matches ? "dark" : "light") : pref
}

function apply() {
  document.documentElement.classList.toggle("dark", resolve(readPref()) === "dark")
}

function subscribe(l: () => void) {
  listeners.add(l)
  const mq = media()
  const onSystem = () => {
    apply()
    emit()
  }
  const onStorage = (e: StorageEvent) => e.key === KEY && onSystem()
  mq.addEventListener("change", onSystem)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(l)
    mq.removeEventListener("change", onSystem)
    window.removeEventListener("storage", onStorage)
  }
}

const snapshot = () => `${readPref()}:${resolve(readPref())}`

export function useTheme() {
  const snap = useSyncExternalStore(subscribe, snapshot)
  const [pref, resolved] = snap.split(":") as [ThemePref, "light" | "dark"]

  useEffect(apply, [snap])

  const setTheme = useCallback((next: ThemePref) => {
    if (next === "system") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, next)
    apply()
    emit()
  }, [])

  const toggle = useCallback(() => setTheme(resolve(readPref()) === "dark" ? "light" : "dark"), [setTheme])

  return { theme: pref, resolved, setTheme, toggle }
}
