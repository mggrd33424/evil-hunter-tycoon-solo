import type { GameState } from '../types/game'
import { createInitialGameState } from '../engine/simulation'

const LOCAL_STORAGE_KEY = 'evil_hunter_tycoon_solo_v1'

declare global {
  interface Window {
    ehtDesktop?: {
      isDesktop: boolean
      readSave: () => Promise<string | null>
      writeSave: (payload: string) => Promise<boolean>
    }
  }
}

export function serializeGameState(state: GameState): string {
  const clean: GameState = {
    ...state,
    projectiles: [],
    floatingTexts: [],
  }
  return JSON.stringify(clean)
}

export function parseGameState(raw: string | null): GameState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>
    if (!parsed || typeof parsed.townGold !== 'number' || !Array.isArray(parsed.hunters)) {
      return null
    }
    const base = createInitialGameState()
    return {
      ...base,
      ...parsed,
      buildings: { ...base.buildings, ...(parsed.buildings ?? {}) },
      scrolls: { ...base.scrolls, ...(parsed.scrolls ?? {}) },
      dungeon: { ...base.dungeon, ...(parsed.dungeon ?? {}) },
      colosseum: { ...base.colosseum, ...(parsed.colosseum ?? {}) },
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      projectiles: [],
      floatingTexts: [],
    }
  } catch {
    return null
  }
}

export async function loadSavedGame(): Promise<GameState> {
  try {
    if (window.ehtDesktop?.readSave) {
      const desktopRaw = await window.ehtDesktop.readSave()
      const parsed = parseGameState(desktopRaw)
      if (parsed) return parsed
    }
    const localRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    const parsed = parseGameState(localRaw)
    if (parsed) return parsed
  } catch {
    // ignore storage errors
  }
  return createInitialGameState()
}

export async function saveGameState(state: GameState): Promise<void> {
  try {
    const payload = serializeGameState(state)
    window.localStorage.setItem(LOCAL_STORAGE_KEY, payload)
    if (window.ehtDesktop?.writeSave) {
      await window.ehtDesktop.writeSave(payload)
    }
  } catch {
    // ignore quota errors
  }
}

export function clearSavedGame(): void {
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY)
  } catch {
    // ignore
  }
}
