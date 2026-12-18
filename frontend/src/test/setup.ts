import "@testing-library/jest-dom/vitest"
import { afterEach } from "vitest"

// DOM-only setup: library tests run in plain Node and skip this.
if (typeof window !== "undefined") {
  const { cleanup } = await import("@testing-library/react")
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  // jsdom gaps used by Radix UI and the theme hook
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.scrollIntoView ??= () => {}
}
