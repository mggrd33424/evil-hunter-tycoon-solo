import type { GameState } from '../types/game'
import {
  BUILDINGS,
  HUNTING_ZONE_LIST,
  WAITING_SPAWN_INTERVAL_SEC,
  getWaitingSlotPos,
  isZoneUnlocked,
} from '../data/world'
import { createInitialServerEcosystem } from '../engine/aiServer'
import { createInitialGameState, spawnZoneMonster } from '../engine/simulation'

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
    const isPreV5Map = (parsed.version ?? 1) < 5
    const diffIdx = parsed.difficultyIndex ?? 0

    const migratedHunters = parsed.hunters.map((h, i) => ({
      ...h,
      x: isPreV5Map ? BUILDINGS.town_hall.doorX - 180 + (i % 5) * 65 : h.x,
      y: isPreV5Map ? BUILDINGS.town_hall.doorY + 45 + Math.floor(i / 5) * 32 : h.y,
      awakeningCount: h.awakeningCount ?? 0,
      slotEngravings: h.slotEngravings ?? {},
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

    const migratedWaiting = (parsed.waitingHunters ?? base.waitingHunters).map((w, i) => {
      const slot = getWaitingSlotPos(Math.min(4, i))
      return {
        ...w,
        x: typeof w.x === 'number' && !isPreV5Map ? w.x : slot.x,
        y: typeof w.y === 'number' && !isPreV5Map ? w.y : slot.y,
        targetX: typeof w.targetX === 'number' && !isPreV5Map ? w.targetX : slot.x,
        targetY: typeof w.targetY === 'number' && !isPreV5Map ? w.targetY : slot.y,
        status: w.status ?? ('waiting' as const),
        animPhase: w.animPhase ?? 0,
        facing: w.facing ?? ('right' as const),
      }
    })

    const migratedMonsters = isPreV5Map
      ? HUNTING_ZONE_LIST.filter((z) => isZoneUnlocked(z.id, diffIdx)).flatMap((z) =>
          Array.from({ length: z.maxMonsters }, () => spawnZoneMonster(z.id, diffIdx))
        )
      : (parsed.monsters ?? base.monsters)

    const migratedServer =
      parsed.server?.initialized && Array.isArray(parsed.server.players) && parsed.server.players.length >= 100
        ? parsed.server
        : createInitialServerEcosystem()

    return {
      ...base,
      ...parsed,
      version: 5,
      darkSouls: parsed.darkSouls ?? 0,
      paragonSeals: parsed.paragonSeals ?? 0,
      phoenixFeathers: parsed.phoenixFeathers ?? base.phoenixFeathers,
      sacredStones: parsed.sacredStones ?? base.sacredStones,
      shiningSacredStones: parsed.shiningSacredStones ?? base.shiningSacredStones,
      chaosSouls: parsed.chaosSouls ?? base.chaosSouls,
      awakeningStones: parsed.awakeningStones ?? base.awakeningStones,
      engraveStones: parsed.engraveStones ?? base.engraveStones,
      techBooks: parsed.techBooks ?? base.techBooks,
      shinyEggs: parsed.shinyEggs ?? base.shinyEggs,
      petGrowthStones: parsed.petGrowthStones ?? base.petGrowthStones,
      runeInventory: { ...base.runeInventory, ...(parsed.runeInventory ?? {}) },
      soulMastery: { ...base.soulMastery, ...(parsed.soulMastery ?? {}) },
      townBuffs: { ...base.townBuffs, ...(parsed.townBuffs ?? {}) },
      bounties: Array.isArray(parsed.bounties) && parsed.bounties.length > 0 ? parsed.bounties : base.bounties,
      merchant: { ...base.merchant, ...(parsed.merchant ?? {}) },
      demonCastle: {
        ...base.demonCastle,
        ...(parsed.demonCastle ?? {}),
        creatures: { ...base.demonCastle.creatures, ...(parsed.demonCastle?.creatures ?? {}) },
      },
      darkWorld: { ...base.darkWorld, ...(parsed.darkWorld ?? {}) },
      ranch: { ...base.ranch, ...(parsed.ranch ?? {}) },
      outpost: { ...base.outpost, ...(parsed.outpost ?? {}) },
      buildings: { ...base.buildings, ...(parsed.buildings ?? {}) },
      scrolls: { ...base.scrolls, ...(parsed.scrolls ?? {}) },
      dungeon: { ...base.dungeon, ...(parsed.dungeon ?? {}) },
      colosseum: { ...base.colosseum, ...(parsed.colosseum ?? {}) },
      server: migratedServer,
      hunters: migratedHunters,
      waitingHunters: migratedWaiting,
      waitingNextSpawnSec: parsed.waitingNextSpawnSec ?? WAITING_SPAWN_INTERVAL_SEC,
      autoRejectBelowRank: parsed.autoRejectBelowRank ?? 'none',
      monsters: migratedMonsters,
      activeBossId: isPreV5Map ? null : (parsed.activeBossId ?? null),
      bossRaidActive: isPreV5Map ? false : (parsed.bossRaidActive ?? false),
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
