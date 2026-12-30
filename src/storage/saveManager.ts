import type { GameState } from '../types/game'
import { createInitialServerEcosystem } from '../engine/aiServer'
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
    const migratedHunters = parsed.hunters.map((h) => ({
      ...h,
      transcendCooldown: h.transcendCooldown ?? 6,
      undyingCooldown: h.undyingCooldown ?? 0,
      skills: {
        active1Level: h.skills?.active1Level ?? 1,
        active2Level: h.skills?.active2Level ?? 0,
        passiveLevel: h.skills?.passiveLevel ?? 1,
        transcendLevel: h.skills?.transcendLevel ?? (h.reincarnations >= 10 ? 1 : 0),
      },
      paragon: {
        atkNode: h.paragon?.atkNode ?? 0,
        hpNode: h.paragon?.hpNode ?? 0,
        critDmgNode: h.paragon?.critDmgNode ?? 0,
        dmgRedNode: h.paragon?.dmgRedNode ?? 0,
        skillMod1: h.paragon?.skillMod1 ?? 0,
        skillMod2: h.paragon?.skillMod2 ?? 0,
      },
    }))

    const migratedServer =
      parsed.server?.initialized && Array.isArray(parsed.server.players) && parsed.server.players.length >= 100
        ? parsed.server
        : createInitialServerEcosystem()

    return {
      ...base,
      ...parsed,
      version: 2,
      darkSouls: parsed.darkSouls ?? 0,
      paragonSeals: parsed.paragonSeals ?? 0,
      soulMastery: { ...base.soulMastery, ...(parsed.soulMastery ?? {}) },
      buildings: { ...base.buildings, ...(parsed.buildings ?? {}) },
      scrolls: { ...base.scrolls, ...(parsed.scrolls ?? {}) },
      dungeon: { ...base.dungeon, ...(parsed.dungeon ?? {}) },
      colosseum: { ...base.colosseum, ...(parsed.colosseum ?? {}) },
      server: migratedServer,
      hunters: migratedHunters,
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
