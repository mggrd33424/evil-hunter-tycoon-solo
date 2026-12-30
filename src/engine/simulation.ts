import { ALL_MATERIALS, DIFFICULTIES, EQUIP_SLOT_LIST } from '../data/combat'
import { createInitialBounties, getTodayEvent } from '../data/endgame'
import { HUNTER_CLASSES, TRAIT_MAP, getMaxHunterLevel } from '../data/hunters'
import {
  BOSS_ARENA,
  BUILDINGS,
  BUILDING_LIST,
  DEMON_CASTLE_PORTAL,
  ENTRANCE_GATE,
  HUNTING_ZONES,
  HUNTING_ZONE_LIST,
  MAX_WAITING_QUEUE,
  WAITING_SPAWN_INTERVAL_SEC,
  getServicePrice,
  getServiceRestoreAmount,
  getWaitingSlotPos,
  getZoneXpPenaltyMultiplier,
  isZoneSpecialtyActive,
  isZoneUnlocked,
} from '../data/world'
import type {
  BuildingId,
  BuildingState,
  FloatingText,
  GameState,
  Hunter,
  HuntingZoneId,
  MonsterEntity,
  ProjectileEntity,
} from '../types/game'
import { createInitialServerEcosystem, getPlayerGuildBuffs, tickAiServer } from './aiServer'
import { tickDarkWorldExpeditions } from './endgameActions'
import {
  computeHunterStats,
  craftEquipment,
  createHunter,
  getItemPowerScore,
  getXpToNext,
  nextUid,
} from './hunterFactory'

export interface SimEvents {
  onHit?: () => void
  onCrit?: () => void
  onKill?: () => void
  onCoin?: () => void
  onLevelUp?: () => void
  onBossDefeated?: () => void
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1)
}

function moveToward(
  entity: { x: number; y: number; facing?: 'left' | 'right' },
  tx: number,
  ty: number,
  speed: number,
  dt: number
): boolean {
  const dx = tx - entity.x
  const dy = ty - entity.y
  const d = Math.hypot(dx, dy)
  if (Math.abs(dx) > 1 && entity.facing) {
    entity.facing = dx >= 0 ? 'right' : 'left'
  }
  if (d <= speed * dt + 2) {
    entity.x = tx
    entity.y = ty
    return true
  }
  entity.x += (dx / d) * speed * dt
  entity.y += (dy / d) * speed * dt
  return false
}

export function spawnZoneMonster(
  zoneId: HuntingZoneId,
  difficultyIndex: number
): MonsterEntity {
  const zone = HUNTING_ZONES[zoneId]
  const diff = DIFFICULTIES[difficultyIndex] ?? DIFFICULTIES[0]
  const baseIdx = Math.min(2, zone.index)
  const tpl = diff.zoneMonsters[baseIdx]
  const mat = diff.materials[Math.min(2, zone.index)]

  let x = zone.x + 48 + Math.random() * (zone.w - 96)
  let y = zone.y + 52 + Math.random() * (zone.h - 96)

  // Keep Demon Castle Portal inside Zone 2 unobstructed
  if (zoneId === 'zone_2' && Math.hypot(x - DEMON_CASTLE_PORTAL.x, y - DEMON_CASTLE_PORTAL.y) < 76) {
    x = x < DEMON_CASTLE_PORTAL.x ? DEMON_CASTLE_PORTAL.x - 90 : DEMON_CASTLE_PORTAL.x + 90
  }

  const isZone4 = zoneId === 'zone_4'
  const isZone5 = zoneId === 'zone_5'
  const specialtyOn = isZoneSpecialtyActive(difficultyIndex)

  const zoneHpMult = isZone5 ? 2.4 : isZone4 ? 1.55 : 1.0
  const zoneAtkMult = isZone5 ? 2.1 : isZone4 ? 1.45 : 1.0
  const zoneDefMult = isZone5 ? 1.85 : isZone4 ? 1.5 : 1.0

  const maxHp = Math.round(95 * diff.monsterScale * tpl.hpMult * zoneHpMult)
  const atk = Math.round(13 * diff.monsterScale * tpl.atkMult * zoneAtkMult)
  const def = Math.round(4 * diff.monsterScale * tpl.defMult * zoneDefMult)
  const effXpMult = specialtyOn ? zone.xpMult : 1.0
  const effGoldMult = specialtyOn ? zone.goldMult : 1.0

  return {
    id: nextUid('mob'),
    templateId: tpl.id,
    name: isZone5 ? `[정예] 태초의 ${tpl.name}` : isZone4 ? `심연의 ${tpl.name}` : tpl.name,
    zoneId,
    isBoss: false,
    isElite: isZone5,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: maxHp,
    maxHp,
    atk,
    def,
    atkSpd: tpl.atkSpd,
    attackCooldown: 0.6 + Math.random() * 0.6,
    xpReward: Math.round((24 + zone.index * 13) * diff.xpScale * effXpMult),
    goldReward: Math.round((10 + zone.index * 6) * diff.goldScale * effGoldMult),
    dropMaterialId: mat.id,
    spriteType: isZone5 ? 'golem' : isZone4 ? 'demon' : tpl.spriteType,
    color: isZone5 ? '#d97706' : isZone4 ? '#0284c7' : tpl.color,
    accentColor: isZone5 ? '#fef08a' : isZone4 ? '#7dd3fc' : tpl.accentColor,
    size: isZone5 ? tpl.size * 1.32 : isZone4 ? tpl.size * 1.1 : tpl.size,
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
  }
}

export function spawnBossEntity(difficultyIndex: number): MonsterEntity {
  const diff = DIFFICULTIES[difficultyIndex] ?? DIFFICULTIES[0]
  const tpl = diff.boss
  const mat = diff.materials[3]
  const maxHp = Math.round(150 * diff.monsterScale * tpl.hpMult)
  const atk = Math.round(15 * diff.monsterScale * tpl.atkMult)
  const def = Math.round(6 * diff.monsterScale * tpl.defMult)

  return {
    id: nextUid('boss'),
    templateId: tpl.id,
    name: `[BOSS] ${tpl.name}`,
    zoneId: 'boss_arena',
    isBoss: true,
    x: BOSS_ARENA.spawnX,
    y: BOSS_ARENA.spawnY,
    homeX: BOSS_ARENA.spawnX,
    homeY: BOSS_ARENA.spawnY,
    hp: maxHp,
    maxHp,
    atk,
    def,
    atkSpd: tpl.atkSpd,
    attackCooldown: 1.0,
    xpReward: Math.round(280 * diff.xpScale),
    goldReward: Math.round(320 * diff.goldScale),
    dropMaterialId: mat.id,
    spriteType: tpl.spriteType,
    color: tpl.color,
    accentColor: tpl.accentColor,
    size: tpl.size,
    hitFlash: 0,
    animPhase: 0,
  }
}

export function createInitialGameState(): GameState {
  const buildings = {} as Record<BuildingId, BuildingState>
  for (const b of BUILDING_LIST) {
    buildings[b.id] = {
      id: b.id,
      level: b.unlockTownHallLevel <= 1 ? 1 : 0,
      occupiedBy: [],
      totalRevenue: 0,
    }
  }

  const usedNames = new Set<string>()
  // Showcase classic + Dark Knight + new Gunner right from Day 1!
  const starterClasses: ('berserker' | 'paladin' | 'dark_knight' | 'gunner')[] = [
    'berserker',
    'paladin',
    'dark_knight',
    'gunner',
  ]
  const starterZones: HuntingZoneId[] = ['zone_1', 'zone_1', 'zone_2', 'zone_2']

  const hunters: Hunter[] = starterClasses.map((cls, i) => {
    const h = createHunter('advanced', { forcedClass: cls, usedNames })
    usedNames.add(h.name)
    h.assignedZone = starterZones[i]
    h.x = 980 + i * 78
    h.y = 355 + (i % 2) * 34
    return h
  })

  const waiting1 = createHunter('advanced', { forcedClass: 'ranger', usedNames })
  usedNames.add(waiting1.name)
  const waiting2 = createHunter('advanced', { forcedClass: 'sorcerer', usedNames })
  usedNames.add(waiting2.name)
  const slot0 = getWaitingSlotPos(0)
  const slot1 = getWaitingSlotPos(1)

  const monsters: MonsterEntity[] = []
  for (const z of HUNTING_ZONE_LIST) {
    if (!isZoneUnlocked(z.id, 0)) continue
    for (let i = 0; i < z.maxMonsters; i++) {
      monsters.push(spawnZoneMonster(z.id, 0))
    }
  }

  return {
    version: 5,
    townName: '새벽의 헌터 마을',
    difficultyIndex: 0,
    highestDifficultyUnlocked: 0,
    dayTime: 0.28,
    dayCount: 1,
    townGold: 2200,
    gems: 360,
    enhanceStones: 24,
    blessingStones: 5,
    bossHorns: 1,
    bossHornFragments: 3,
    traitPotions: 3,
    darkSouls: 20,
    paragonSeals: 0,
    phoenixFeathers: 12,
    sacredStones: 6,
    shiningSacredStones: 1,
    chaosSouls: 20,
    awakeningStones: 2,
    engraveStones: 2,
    techBooks: 10,
    shinyEggs: 2,
    petGrowthStones: 4,
    runeInventory: {
      atk: 1,
      aspd: 1,
      crit: 0,
      eva: 0,
      lifesteal: 0,
      dmg_red: 1,
      boss: 0,
      skill: 0,
    },
    soulMastery: {
      atkLvl: 0,
      defHpLvl: 0,
      xpLvl: 0,
      goldLvl: 0,
      dropLvl: 0,
    },
    townBuffs: {
      bank: 0,
      fountainHp: 0,
      fountainDef: 0,
      monumentAtk: 0,
      monumentCrit: 0,
      libraryDrop: 0,
    },
    bounties: createInitialBounties(),
    merchant: {
      lastRefreshDay: 1,
      boughtToday: {},
    },
    demonCastle: {
      frontYardStage: 0,
      frontYardMilestonesClaimed: [],
      molarStage: 1,
      wisdomStage: 1,
      creatures: {
        hellhound: { id: 'hellhound', unlocked: false, level: 0 },
        gargoyle: { id: 'gargoyle', unlocked: false, level: 0 },
        lich_pet: { id: 'lich_pet', unlocked: false, level: 0 },
        bone_dragon: { id: 'bone_dragon', unlocked: false, level: 0 },
      },
      lastLog: ['마왕성 앞뜰과 사천왕(어금니 · 사랑니)에 도전하여 벨트·룬·혼돈의 영혼을 획득하세요!'],
    },
    darkWorld: {
      activeExpeditions: [],
      totalCompleted: 0,
      lastLog: ['다크월드 탐험대를 파견하여 신성의 돌, 비법서, 각성석, 펫 성장석을 수급하세요!'],
    },
    ranch: {
      pets: [],
      ridingGear: [],
      corruptedStage: 0,
      soulCrystals: 10,
      partyIds: hunters.slice(0, 3).map((h) => h.id),
      lastLog: ['반짝이는 알로 탈것 펫을 소환하고 타락한 목장 30단계에서 편자·안장·고삐를 파밍하세요!'],
    },
    outpost: {
      highestStage: 0,
      guardianTowerLvl: 1,
      ascensionTowerLvl: 1,
      spiritTowerLvl: 1,
      soulsStored: 0,
      memoryFragments: 0,
      tokens: 0,
      defenderIds: hunters.slice(0, 2).map((h) => h.id),
      dealerIds: hunters.slice(2, 4).map((h) => h.id),
      lastLog: ['2라인 탱커와 수호·승급·정령 타워로 전초기지를 지켜내세요! (Lv.11 타워 화력 급증)'],
    },
    scrolls: {
      normal: 3,
      advanced: 2,
      arcane: 1,
      legendary: 0,
    },
    materials: {
      mat_0_a: 10,
      mat_0_b: 8,
      mat_0_c: 5,
    },
    buildings,
    hunters,
    waitingHunters: [
      {
        id: nextUid('wait'),
        hunter: waiting1,
        arrivedAt: 0,
        expiresAt: 180,
        x: slot0.x,
        y: slot0.y,
        targetX: slot0.x,
        targetY: slot0.y,
        status: 'waiting',
        animPhase: 0,
        facing: 'right',
      },
      {
        id: nextUid('wait'),
        hunter: waiting2,
        arrivedAt: 0,
        expiresAt: 220,
        x: ENTRANCE_GATE.spawnX + 70,
        y: ENTRANCE_GATE.spawnY + 42,
        targetX: slot1.x,
        targetY: slot1.y,
        status: 'walking_in',
        animPhase: 0,
        facing: 'right',
      },
    ],
    waitingNextSpawnSec: WAITING_SPAWN_INTERVAL_SEC,
    autoRejectBelowRank: 'none',
    monsters,
    equipmentInventory: [],
    projectiles: [],
    floatingTexts: [],
    activeBossId: null,
    bossRaidActive: false,
    bossDefeatedAtDifficulty: [],
    dungeon: {
      highestFloor: 0,
      currentPartyIds: hunters.map((h) => h.id),
      lastBattleLog: ['지하 던전 1층에 도전하여 보석과 강화석을 획득하세요!'],
      totalClears: 0,
    },
    colosseum: {
      tierIndex: 0,
      rating: 1000,
      wins: 0,
      losses: 0,
      coins: 0,
      partyIds: hunters.map((h) => h.id),
      lastLog: ['1,000명 AI 촌장들과 5대5 콜로세움 랭킹전을 펼치세요!'],
    },
    server: createInitialServerEcosystem(),
    questsClaimed: {},
    repeatableClaimCount: {},
    stats: {
      totalKills: 0,
      bossesSlain: 0,
      totalGoldEarned: 0,
      itemsCrafted: 0,
      enhancementsSucceeded: 0,
      huntersRecruited: 4,
      reincarnationsDone: 0,
      playTimeSeconds: 0,
    },
    gameSpeed: 1,
    soundEnabled: true,
    autoCraftLowTier: false,
    autoEquipBetter: true,
    sandboxUnlocked: false,
  }
}

export function pushFloatText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
) {
  if (state.floatingTexts.length > 75) {
    state.floatingTexts.shift()
  }
  const ft: FloatingText = {
    id: nextUid('ft'),
    x: x + (Math.random() - 0.5) * 18,
    y: y - 18,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
    scale,
  }
  state.floatingTexts.push(ft)
}

function pushProjectile(state: GameState, proj: Omit<ProjectileEntity, 'id'>) {
  if (state.projectiles.length > 65) state.projectiles.shift()
  state.projectiles.push({ id: nextUid('pr'), ...proj })
}

function countBagItems(bag: Record<string, number>): number {
  return Object.values(bag).reduce((s, v) => s + v, 0)
}

function tryAutoEquipForHunter(hunter: Hunter, state: GameState) {
  const unequipped = state.equipmentInventory.filter(
    (eq) =>
      !eq.equippedBy &&
      (eq.allowedClass === 'all' || eq.allowedClass === hunter.hunterClass)
  )
  if (unequipped.length === 0) return

  for (const item of unequipped) {
    const currentId = hunter.equipment[item.slot]
    const currentItem = currentId
      ? state.equipmentInventory.find((e) => e.id === currentId)
      : undefined
    const currScore = currentItem ? getItemPowerScore(currentItem) : -1
    const newScore = getItemPowerScore(item)
    if (newScore > currScore) {
      if (currentItem) currentItem.equippedBy = undefined
      hunter.equipment[item.slot] = item.id
      item.equippedBy = hunter.id
    }
  }
}

function chooseNeededBuilding(hunter: Hunter): BuildingId | null {
  const trait = TRAIT_MAP[hunter.traitId]
  const hpThreshold = trait?.fleeHpThreshold ?? 0.5
  const hpRatio = hunter.hp / Math.max(1, hunter.maxHp)

  if (countBagItems(hunter.bag) >= 1 && hpRatio > 0.35) {
    return 'trading_post'
  }
  if (hpRatio < hpThreshold) return 'infirmary'
  if (hunter.satiety < 38) return 'restaurant'
  if (hunter.mood < 38) return 'tavern'
  if (hunter.stamina < 38) return 'inn'
  if (countBagItems(hunter.bag) >= 1) return 'trading_post'
  return null
}

function applyBuildingService(hunter: Hunter, bId: BuildingId, state: GameState, events?: SimEvents) {
  const bState = state.buildings[bId]
  const level = Math.max(1, bState.level)
  const thBonus = 1 + (state.buildings.town_hall.level - 1) * 0.08
  const guildBuffs = getPlayerGuildBuffs(state)
  const goldMult = (1 + (state.soulMastery?.goldLvl ?? 0) * 0.03) * (1 + guildBuffs.goldPct / 100)

  if (bId === 'trading_post') {
    const entries = Object.entries(hunter.bag)
    let totalPaid = 0
    let totalItems = 0
    const bonusMatChance =
      Math.min(0.75, (level - 1) * 0.05 + (state.soulMastery?.dropLvl ?? 0) * 0.02 + (hunter.reincarnations >= 15 ? 0.1 : 0))

    for (const [matId, qty] of entries) {
      if (qty <= 0) continue
      const matDef = ALL_MATERIALS[matId]
      const unitPrice = matDef ? matDef.basePrice : 15
      const extra = Math.random() < bonusMatChance ? 1 : 0
      state.materials[matId] = (state.materials[matId] ?? 0) + qty + extra
      totalPaid += Math.round(unitPrice * qty * 0.85)
      totalItems += qty
    }
    hunter.bag = {}
    if (totalItems > 0) {
      hunter.gold += totalPaid
      const taxGold = Math.round(totalPaid * 0.25 * thBonus * goldMult)
      state.townGold += taxGold
      state.stats.totalGoldEarned += taxGold
      bState.totalRevenue += taxGold
      pushFloatText(state, hunter.x, hunter.y, `재료 ${totalItems}개 판매!`, '#facc15', 0.95)
      events?.onCoin?.()
    }
    return
  }

  const price = getServicePrice(bId, level, state.difficultyIndex)
  const restore = getServiceRestoreAmount(bId, level)
  const actualPay = Math.min(hunter.gold, price)
  hunter.gold -= actualPay
  const townIncome = Math.round(Math.max(actualPay, Math.floor(price * 0.45)) * thBonus * goldMult)
  state.townGold += townIncome
  state.stats.totalGoldEarned += townIncome
  bState.totalRevenue += townIncome

  if (bId === 'infirmary') {
    const heal = Math.round(hunter.maxHp * (restore / 100))
    hunter.hp = Math.min(hunter.maxHp, hunter.hp + heal)
    pushFloatText(state, hunter.x, hunter.y, `+${heal} HP`, '#4ade80', 0.95)
  } else if (bId === 'restaurant') {
    hunter.satiety = Math.min(100, hunter.satiety + restore)
    pushFloatText(state, hunter.x, hunter.y, `만복 +${restore}`, '#fb923c', 0.9)
  } else if (bId === 'tavern') {
    hunter.mood = Math.min(100, hunter.mood + restore)
    pushFloatText(state, hunter.x, hunter.y, `기분 +${restore}`, '#facc15', 0.9)
  } else if (bId === 'inn') {
    hunter.stamina = Math.min(100, hunter.stamina + restore)
    hunter.hp = Math.min(hunter.maxHp, hunter.hp + Math.round(hunter.maxHp * 0.25))
    pushFloatText(state, hunter.x, hunter.y, `기력 +${restore}`, '#60a5fa', 0.9)
  }
  events?.onCoin?.()
}

function awardHunterXp(hunter: Hunter, rawXp: number, state: GameState, events?: SimEvents) {
  const maxLv = getMaxHunterLevel(hunter.reincarnations)
  const trait = TRAIT_MAP[hunter.traitId]
  const trainingLvl = Math.max(1, state.buildings.training.level)
  const guildBuffs = getPlayerGuildBuffs(state)
  const soulXp = 1 + (state.soulMastery?.xpLvl ?? 0) * 0.03
  const xpMult =
    (trait?.xpMult ?? 1) * (1 + (trainingLvl - 1) * 0.14) * soulXp * (1 + guildBuffs.xpPct / 100)

  // At max level with 5+ reincarnations, excess XP converts into Dark Souls (어둠의 영혼)!
  if (hunter.level >= maxLv) {
    if (hunter.reincarnations >= 5 && Math.random() < 0.35) {
      const gained = 1 + Math.floor(state.difficultyIndex * 0.6)
      state.darkSouls += gained
    }
    return
  }

  hunter.xp += Math.round(rawXp * xpMult)

  while (hunter.level < maxLv && hunter.xp >= hunter.xpToNext) {
    hunter.xp -= hunter.xpToNext
    hunter.level += 1
    hunter.xpToNext = getXpToNext(hunter.level, hunter.reincarnations)
    const newStats = computeHunterStats(hunter, state)
    hunter.maxHp = newStats.maxHp
    hunter.hp = hunter.maxHp
    pushFloatText(state, hunter.x, hunter.y - 12, `LEVEL UP! Lv.${hunter.level}`, '#fde047', 1.25)
    events?.onLevelUp?.()
  }
}

function handleMonsterDeath(
  monster: MonsterEntity,
  killer: Hunter,
  state: GameState,
  events?: SimEvents
) {
  killer.kills += 1
  state.stats.totalKills += 1
  const guildBuffs = getPlayerGuildBuffs(state)
  const bankMult = 1 + (state.townBuffs?.bank ?? 0) * 0.06
  const rankGoldMult = killer.rank === 'ultimate' ? 1.3 : killer.rank === 'legendary' ? 1.2 : 1.0
  const goldMult =
    (1 + (state.soulMastery?.goldLvl ?? 0) * 0.03) *
    (1 + guildBuffs.goldPct / 100) *
    bankMult *
    rankGoldMult
  const earnedGold = Math.round(monster.goldReward * goldMult)
  killer.gold += earnedGold
  const townBounty = Math.round(earnedGold * 0.4)
  state.townGold += townBounty
  state.stats.totalGoldEarned += townBounty

  const xpPenalty = monster.isBoss
    ? 1.0
    : getZoneXpPenaltyMultiplier(killer.level, monster.zoneId as HuntingZoneId, state.difficultyIndex)
  awardHunterXp(killer, Math.max(1, Math.round(monster.xpReward * xpPenalty)), state, events)
  if (xpPenalty < 1.0 && Math.random() < 0.25) {
    pushFloatText(
      state,
      killer.x,
      killer.y - 22,
      `레벨초과 EXP ${Math.round(xpPenalty * 100)}%`,
      '#94a3b8',
      0.82
    )
  }

  const dayEv = getTodayEvent(state.dayCount)
  const libDrop = (state.townBuffs?.libraryDrop ?? 0) * 0.03
  const rankMatMult = killer.rank === 'ultimate' ? 2 : killer.rank === 'legendary' ? 1.5 : 1
  const dropBonus = (state.soulMastery?.dropLvl ?? 0) * 0.02 + libDrop + (killer.reincarnations >= 15 ? 0.1 : 0)
  const baseDrop = monster.isBoss ? 5 : 1 + (Math.random() < 0.28 + dropBonus ? 1 : 0)
  const dropQty = Math.max(1, Math.round(baseDrop * dayEv.dropMult * rankMatMult))

  const killerStats = computeHunterStats(killer, state)
  if (killerStats.hasGuardCaptainNecklace) {
    // Authentic Guard Captain's Necklace: materials go straight into Town Storage!
    state.materials[monster.dropMaterialId] =
      (state.materials[monster.dropMaterialId] ?? 0) + dropQty
  } else {
    killer.bag[monster.dropMaterialId] = (killer.bag[monster.dropMaterialId] ?? 0) + dropQty
  }

  if (!monster.isBoss) {
    const zoneDef = HUNTING_ZONES[monster.zoneId as HuntingZoneId]
    const specialtyOn = isZoneSpecialtyActive(state.difficultyIndex)

    // Horn fragments (Torment+ concentrates heavily in Zone 3 파멸의 땅)
    const hornChance = 0.12 * (specialtyOn ? (zoneDef?.hornDropMult ?? 1) : 1.0)
    if (Math.random() < hornChance) {
      state.bossHornFragments += 1
      if (state.bossHornFragments >= 10) {
        state.bossHornFragments -= 10
        state.bossHorns += 1
        pushFloatText(state, monster.x, monster.y - 14, '보스 뿔피리 완성!', '#f97316', 1.2)
      }
    }

    // Enhancement Stones (Torment+ gives 2x rate in Zone 2 망자의 땅)
    const stoneChance = 0.085 * (specialtyOn ? (zoneDef?.stoneDropMult ?? 1) : 1.0)
    if (Math.random() < stoneChance) {
      state.enhanceStones += 1
      pushFloatText(state, monster.x, monster.y - 6, '+강화석', '#38bdf8', 0.9)
    }

    // Zone 4 (심연의 틈): Dark Souls + rare Gems / Blessing Stones / Trait Potions
    if (monster.zoneId === 'zone_4') {
      const souls = 2 + Math.floor(Math.random() * 3) + Math.max(0, state.difficultyIndex - 3)
      state.darkSouls += souls
      if (Math.random() < 0.35) {
        pushFloatText(state, monster.x, monster.y - 10, `+${souls} 영혼`, '#a78bfa', 0.95)
      }
      if (Math.random() < 0.04) {
        state.blessingStones += 1
        pushFloatText(state, monster.x, monster.y - 18, '+축복의 돌!', '#fde047', 1.05)
      } else if (Math.random() < 0.03) {
        state.traitPotions += 1
        pushFloatText(state, monster.x, monster.y - 18, '+성격 비약!', '#2dd4bf', 1.05)
      }
    }

    // Zone 5 (태초의 격전지): Paragon Seals + Boss Material + Rare Finished Gear (0.8%~1.5%)
    if (monster.zoneId === 'zone_5') {
      if (Math.random() < 0.28) {
        state.paragonSeals += 1
        pushFloatText(state, monster.x, monster.y - 14, '+파라곤 인장!', '#facc15', 1.1)
      }
      const diff = DIFFICULTIES[state.difficultyIndex] ?? DIFFICULTIES[0]
      if (Math.random() < 0.14) {
        const bossMatId = diff.materials[3].id
        state.materials[bossMatId] = (state.materials[bossMatId] ?? 0) + 1
      }
      // Deliberately restrained rare finished gear drop: 0.8% at Torment up to 1.5% at Boost III
      const gearDropChance = Math.min(0.015, 0.008 + Math.max(0, state.difficultyIndex - 4) * 0.0023)
      if (Math.random() < gearDropChance) {
        const slot = EQUIP_SLOT_LIST[Math.floor(Math.random() * EQUIP_SLOT_LIST.length)]
        const dropped = craftEquipment(
          slot,
          state.difficultyIndex,
          Math.max(1, state.buildings.forge.level),
          killer.hunterClass,
          'heroic'
        )
        state.equipmentInventory.unshift(dropped)
        pushFloatText(
          state,
          monster.x,
          monster.y - 26,
          `★ 완제품 드랍! [${dropped.name}]`,
          '#facc15',
          1.35
        )
      }
    }

    // Occasional Gem Drop (higher in Zone 4)
    const gemChance = monster.zoneId === 'zone_4' ? 0.075 : 0.025
    if (Math.random() < gemChance) {
      const gemDrop = 2 + state.difficultyIndex
      state.gems += gemDrop
      pushFloatText(state, monster.x, monster.y - 16, `+${gemDrop} 보석`, '#60a5fa', 1.05)
    }
    events?.onKill?.()
  } else {
    // FIELD BOSS DEFEATED!
    state.stats.bossesSlain += 1
    state.bossRaidActive = false
    state.activeBossId = null
    const diffIdx = state.difficultyIndex
    const gemBonus = 35 + diffIdx * 22
    const stoneBonus = 8 + diffIdx * 5
    const goldBonus = Math.round(500 * DIFFICULTIES[diffIdx].goldScale)
    state.gems += gemBonus
    state.enhanceStones += stoneBonus
    state.blessingStones += 1
    if (diffIdx >= 4) state.paragonSeals += 2
    state.townGold += goldBonus
    state.stats.totalGoldEarned += goldBonus
    state.materials[monster.dropMaterialId] =
      (state.materials[monster.dropMaterialId] ?? 0) + 4

    for (const h of state.hunters) {
      if (h.aiState !== 'dead') {
        awardHunterXp(h, Math.round(monster.xpReward * 0.65), state, events)
        if (h.aiState === 'boss_raid') {
          h.aiState = 'idle_town'
        }
      }
    }

    if (!state.bossDefeatedAtDifficulty.includes(diffIdx)) {
      state.bossDefeatedAtDifficulty.push(diffIdx)
    }
    if (diffIdx + 1 < DIFFICULTIES.length && state.highestDifficultyUnlocked < diffIdx + 1) {
      state.highestDifficultyUnlocked = diffIdx + 1
    }

    pushFloatText(
      state,
      monster.x,
      monster.y - 24,
      `보스 토벌! +${gemBonus}보석`,
      '#facc15',
      1.45
    )
    events?.onBossDefeated?.()
  }
}

function dealHunterDamage(
  hunter: Hunter,
  target: MonsterEntity,
  powerMult: number,
  state: GameState,
  events?: SimEvents,
  isSkillLabel?: string
) {
  const stats = computeHunterStats(hunter, state)
  const isCrit = Math.random() < stats.critChance

  // Dark Knight Shade Javelin executes low-HP targets for bonus damage
  const lowHpBonus =
    hunter.hunterClass === 'dark_knight' && target.hp / Math.max(1, target.maxHp) < 0.4 ? 1.25 : 1.0

  const raw =
    stats.atk *
    powerMult *
    lowHpBonus *
    (target.isBoss ? stats.bossDmgMult : 1) *
    (0.92 + Math.random() * 0.16)

  const effectiveDef = target.def * (1 - stats.armorPen)
  const mitigated = Math.max(Math.round(raw * 0.22), Math.round(raw - effectiveDef * 0.45))
  const finalDmg = Math.max(1, Math.round(isCrit ? mitigated * stats.critDmg : mitigated))

  target.hp -= finalDmg
  target.hitFlash = 0.14
  hunter.totalDamage += finalDmg

  if (stats.lifesteal > 0) {
    const heal = Math.max(1, Math.round(finalDmg * stats.lifesteal))
    hunter.hp = Math.min(stats.maxHp, hunter.hp + heal)
  }

  if (isSkillLabel) {
    pushFloatText(state, target.x, target.y - 20, `${isSkillLabel} ${finalDmg}`, '#fde047', 1.2)
  } else {
    pushFloatText(
      state,
      target.x,
      target.y,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#fb923c' : '#f8fafc',
      isCrit ? 1.18 : 0.95
    )
  }

  if (isCrit) events?.onCrit?.()
  else events?.onHit?.()

  if (target.hp <= 0) {
    handleMonsterDeath(target, hunter, state, events)
  }
}

let autoEquipAccum = 0

export function tickSimulation(state: GameState, rawDt: number, events?: SimEvents) {
  if (state.gameSpeed === 0) return
  const dt = Math.min(0.12, rawDt) * state.gameSpeed
  state.stats.playTimeSeconds += dt

  // Advance 1,000 AI Players & 40 Guilds + Dark World Expeditions!
  tickAiServer(state, dt)
  tickDarkWorldExpeditions(state, dt)

  // Day/night progression (~95s per in-game day at 1x)
  const prevDay = state.dayTime
  state.dayTime = (state.dayTime + dt / 95) % 1
  if (state.dayTime < prevDay) {
    state.dayCount += 1
    const dailyGems = 12 + state.difficultyIndex * 5
    state.gems += dailyGems
    state.bossHornFragments += 2
    if (state.bossHornFragments >= 10) {
      state.bossHornFragments -= 10
      state.bossHorns += 1
    }
    pushFloatText(
      state,
      BUILDINGS.town_hall.doorX,
      BUILDINGS.town_hall.y,
      `DAY ${state.dayCount} 보너스 +${dailyGems}보석`,
      '#38bdf8',
      1.2
    )
  }

  // Periodic wandering hunter arrival & walking animation at Town Entrance Gate
  const activeWaiting = state.waitingHunters.filter((w) => w.status !== 'walking_out')
  if (activeWaiting.length < MAX_WAITING_QUEUE) {
    state.waitingNextSpawnSec = Math.max(0, (state.waitingNextSpawnSec ?? WAITING_SPAWN_INTERVAL_SEC) - dt)
    if (state.waitingNextSpawnSec <= 0) {
      state.waitingNextSpawnSec = WAITING_SPAWN_INTERVAL_SEC
      const used = new Set([
        ...state.hunters.map((h) => h.name),
        ...state.waitingHunters.map((w) => w.hunter.name),
      ])
      const rollType =
        Math.random() < 0.08
          ? 'arcane'
          : Math.random() < 0.36
            ? 'advanced'
            : 'normal'
      const newcomer = createHunter(rollType, { usedNames: used })
      const slot = getWaitingSlotPos(activeWaiting.length)
      state.waitingHunters.push({
        id: nextUid('wait'),
        hunter: newcomer,
        arrivedAt: state.stats.playTimeSeconds,
        expiresAt: state.stats.playTimeSeconds + 300,
        x: ENTRANCE_GATE.spawnX,
        y: ENTRANCE_GATE.spawnY,
        targetX: slot.x,
        targetY: slot.y,
        status: 'walking_in',
        animPhase: 0,
        facing: 'right',
      })
    }
  }

  // Re-index queue slots cleanly & animate walking_in / walking_out
  const RANK_ORDER: Record<string, number> = {
    normal: 0,
    rare: 1,
    superior: 2,
    heroic: 3,
    legendary: 4,
    ultimate: 5,
  }
  const minFilterRank =
    state.autoRejectBelowRank && state.autoRejectBelowRank !== 'none'
      ? (RANK_ORDER[state.autoRejectBelowRank] ?? 0)
      : -1

  let slotIdx = 0
  for (const w of state.waitingHunters) {
    if (w.status !== 'walking_out') {
      const slot = getWaitingSlotPos(Math.min(MAX_WAITING_QUEUE - 1, slotIdx))
      w.targetX = slot.x
      w.targetY = slot.y
      slotIdx += 1
    }
    if (w.status === 'walking_in') {
      w.animPhase += dt * 9
      const arrived = moveToward(w, w.targetX, w.targetY, 72, dt)
      if (arrived) {
        w.facing = 'right'
        if (minFilterRank >= 0 && (RANK_ORDER[w.hunter.rank] ?? 0) < minFilterRank) {
          w.status = 'walking_out'
          w.targetX = ENTRANCE_GATE.spawnX
          w.targetY = ENTRANCE_GATE.spawnY - 12
          pushFloatText(state, w.x, w.y - 18, '자동 거절', '#94a3b8', 0.85)
        } else {
          w.status = 'waiting'
          if (w.hunter.rank === 'legendary') {
            pushFloatText(state, w.x, w.y - 24, '★ 레전더리 헌터 도착! ★', '#fde047', 1.25)
          }
        }
      }
    } else if (w.status === 'waiting') {
      w.animPhase += dt * 2.2
      // Smoothly slide forward if someone in front got recruited/rejected
      if (dist(w.x, w.y, w.targetX, w.targetY) > 4) {
        w.animPhase += dt * 7
        moveToward(w, w.targetX, w.targetY, 68, dt)
      } else {
        w.facing = 'right'
      }
    } else if (w.status === 'walking_out') {
      w.animPhase += dt * 10
      w.facing = 'left'
      moveToward(w, w.targetX, w.targetY, 92, dt)
    }
  }
  state.waitingHunters = state.waitingHunters.filter(
    (w) => !(w.status === 'walking_out' && w.y <= ENTRANCE_GATE.spawnY + 8)
  )

  // Auto-equip check every 2.5 sim seconds
  if (state.autoEquipBetter) {
    autoEquipAccum += dt
    if (autoEquipAccum >= 2.5) {
      autoEquipAccum = 0
      for (const h of state.hunters) {
        tryAutoEquipForHunter(h, state)
      }
    }
  }

  // Spawn monsters in all unlocked hunting zones
  for (const z of HUNTING_ZONE_LIST) {
    if (!isZoneUnlocked(z.id, state.difficultyIndex)) continue
    const aliveInZone = state.monsters.filter((m) => !m.isBoss && m.zoneId === z.id && m.hp > 0)
    if (aliveInZone.length < z.maxMonsters && Math.random() < dt * 1.45) {
      state.monsters.push(spawnZoneMonster(z.id, state.difficultyIndex))
    }
  }

  state.monsters = state.monsters.filter((m) => m.hp > 0)

  for (const b of BUILDING_LIST) {
    state.buildings[b.id].occupiedBy = []
  }

  // Update Hunters AI & Combat
  for (const hunter of state.hunters) {
    // Ensure assigned zone is unlocked (fallback to zone_1 if difficulty dropped below Torment)
    if (!isZoneUnlocked(hunter.assignedZone, state.difficultyIndex)) {
      hunter.assignedZone = 'zone_1'
    }

    const stats = computeHunterStats(hunter, state)
    hunter.maxHp = stats.maxHp
    if (hunter.hp > hunter.maxHp) hunter.hp = hunter.maxHp

    hunter.animPhase += dt * 7
    if (hunter.attackCooldown > 0) hunter.attackCooldown -= dt
    if (hunter.skill1Cooldown > 0) hunter.skill1Cooldown -= dt
    if (hunter.skill2Cooldown > 0) hunter.skill2Cooldown -= dt
    if (hunter.transcendCooldown > 0) hunter.transcendCooldown -= dt
    if (hunter.undyingCooldown > 0) hunter.undyingCooldown -= dt
    if (hunter.attackSwingTimer > 0) hunter.attackSwingTimer -= dt

    const trait = TRAIT_MAP[hunter.traitId]
    const decayMult = (trait?.needDecayMult ?? 1) * (hunter.reincarnations >= 5 ? 0.9 : 1.0)

    if (hunter.aiState === 'dead') {
      hunter.x = BUILDINGS.sanctuary.doorX
      hunter.y = BUILDINGS.sanctuary.doorY
      hunter.reviveTimer -= dt
      if (hunter.reviveTimer <= 0) {
        hunter.hp = hunter.maxHp
        hunter.satiety = Math.max(hunter.satiety, 65)
        hunter.mood = Math.max(hunter.mood, 65)
        hunter.stamina = Math.max(hunter.stamina, 65)
        hunter.aiState = 'idle_town'
        pushFloatText(state, hunter.x, hunter.y, '부활!', '#fde047', 1.1)
      }
      continue
    }

    if (hunter.aiState === 'using_building' && hunter.targetBuilding) {
      const bId = hunter.targetBuilding
      state.buildings[bId].occupiedBy.push(hunter.id)
      hunter.serviceTimer -= dt
      if (hunter.serviceTimer <= 0) {
        applyBuildingService(hunter, bId, state, events)
        hunter.targetBuilding = undefined
        hunter.aiState = 'idle_town'
      }
      continue
    }

    if (hunter.aiState === 'moving_to_building' && hunter.targetBuilding) {
      const bDef = BUILDINGS[hunter.targetBuilding]
      const arrived = moveToward(hunter, bDef.doorX, bDef.doorY, stats.moveSpd, dt)
      if (arrived) {
        hunter.aiState = 'using_building'
        hunter.serviceTimer = bDef.serviceDurationSec ?? 2.0
      }
      continue
    }

    if (hunter.aiState === 'idle_town') {
      const needed = chooseNeededBuilding(hunter)
      if (needed) {
        hunter.targetBuilding = needed
        hunter.aiState = 'moving_to_building'
        continue
      }
      if (state.bossRaidActive && state.activeBossId) {
        hunter.aiState = 'boss_raid'
      } else {
        hunter.aiState = 'moving_to_zone'
      }
      continue
    }

    if (
      state.bossRaidActive &&
      state.activeBossId &&
      (hunter.aiState === 'hunting' || hunter.aiState === 'moving_to_zone') &&
      hunter.hp / hunter.maxHp > 0.45
    ) {
      hunter.aiState = 'boss_raid'
    }

    if (hunter.aiState === 'moving_to_zone') {
      const zone = HUNTING_ZONES[hunter.assignedZone]
      const tx = zone.x + zone.w * 0.5
      const ty = zone.y + zone.h * 0.5
      const arrived = moveToward(hunter, tx, ty, stats.moveSpd, dt)
      if (arrived || dist(hunter.x, hunter.y, tx, ty) < 120) {
        hunter.aiState = 'hunting'
      }
      continue
    }

    if (hunter.aiState === 'hunting' || hunter.aiState === 'boss_raid') {
      hunter.satiety = Math.max(0, hunter.satiety - dt * 1.15 * decayMult)
      hunter.mood = Math.max(0, hunter.mood - dt * 0.9 * decayMult)
      hunter.stamina = Math.max(0, hunter.stamina - dt * 1.05 * decayMult)

      const fleeThreshold = trait?.fleeHpThreshold ?? 0.3
      const criticalNeed =
        hunter.hp / hunter.maxHp < fleeThreshold ||
        hunter.satiety < 18 ||
        hunter.mood < 18 ||
        hunter.stamina < 18 ||
        (hunter.aiState === 'hunting' && countBagItems(hunter.bag) >= 6)

      if (criticalNeed) {
        hunter.targetMonsterId = undefined
        hunter.aiState = 'idle_town'
        continue
      }

      let target: MonsterEntity | undefined
      if (hunter.aiState === 'boss_raid') {
        target = state.monsters.find((m) => m.id === state.activeBossId && m.hp > 0)
        if (!target) {
          hunter.aiState = 'moving_to_zone'
          continue
        }
      } else {
        target = state.monsters.find(
          (m) => m.id === hunter.targetMonsterId && m.zoneId === hunter.assignedZone && m.hp > 0
        )
        if (!target) {
          let bestDist = Infinity
          for (const m of state.monsters) {
            if (m.zoneId !== hunter.assignedZone || m.hp <= 0) continue
            const d = dist(hunter.x, hunter.y, m.x, m.y)
            if (d < bestDist) {
              bestDist = d
              target = m
            }
          }
          hunter.targetMonsterId = target?.id
        }
      }

      if (!target) continue

      const classDef = HUNTER_CLASSES[hunter.hunterClass]
      const branchSpec =
        hunter.advancementTier >= 2 && hunter.advancementBranch
          ? classDef.branches[hunter.advancementBranch]
          : undefined
      const desiredRange = stats.attackRange + (target.isBoss ? 26 : 0)
      const d = dist(hunter.x, hunter.y, target.x, target.y)

      if (d > desiredRange) {
        moveToward(hunter, target.x, target.y, stats.moveSpd, dt)
      } else if (hunter.attackCooldown <= 0) {
        hunter.facing = target.x >= hunter.x ? 'right' : 'left'
        hunter.attackCooldown = 1 / stats.atkSpd
        hunter.attackSwingTimer = 0.24
        const cdrMult = 1 - stats.cdr
        const paragonSkillBoost = 1 + (hunter.paragon?.skillMod1 ?? 0) * 0.15

        const canUseTranscend =
          hunter.reincarnations >= 10 &&
          (hunter.skills.transcendLevel ?? 0) > 0 &&
          hunter.transcendCooldown <= 0
        const canUseSkill2 = hunter.skills.active2Level > 0 && hunter.skill2Cooldown <= 0
        const canUseSkill1 = hunter.skills.active1Level > 0 && hunter.skill1Cooldown <= 0

        if (canUseTranscend) {
          const sk = classDef.transcendSkill
          hunter.transcendCooldown = sk.cooldown * cdrMult
          const mult = (sk.basePower + (hunter.skills.transcendLevel - 1) * sk.perLevel) * paragonSkillBoost
          if (hunter.hunterClass === 'paladin') {
            hunter.hp = Math.min(stats.maxHp, hunter.hp + Math.round(stats.maxHp * 0.25))
          }
          pushProjectile(state, {
            x: hunter.x,
            y: hunter.y,
            targetX: target.x,
            targetY: target.y,
            color: '#fde047',
            kind:
              hunter.hunterClass === 'gunner'
                ? 'cannon'
                : hunter.hunterClass === 'dark_knight'
                  ? 'shadow_spear'
                  : 'meteor',
            life: 0.42,
            maxLife: 0.42,
            radius: 115,
          })
          const victims = state.monsters.filter(
            (m) => m.hp > 0 && dist(m.x, m.y, target!.x, target!.y) <= 135
          )
          for (const v of victims) {
            dealHunterDamage(hunter, v, mult, state, events, `★${sk.name}`)
          }
        } else if (canUseSkill2) {
          const sk = classDef.active2
          hunter.skill2Cooldown = sk.cooldown * cdrMult
          const mult = (sk.basePower + (hunter.skills.active2Level - 1) * sk.perLevel) * paragonSkillBoost

          if (hunter.hunterClass === 'paladin') {
            hunter.hp = Math.min(stats.maxHp, hunter.hp + Math.round(stats.maxHp * 0.18))
            pushFloatText(state, hunter.x, hunter.y - 20, '성역 치유!', '#4ade80', 1.1)
          } else if (hunter.hunterClass === 'dark_knight') {
            hunter.hp = Math.min(stats.maxHp, hunter.hp + Math.round(stats.maxHp * 0.1))
          }

          pushProjectile(state, {
            x: hunter.x,
            y: hunter.y,
            targetX: target.x,
            targetY: target.y,
            color: classDef.accentColor,
            kind:
              hunter.hunterClass === 'sorcerer'
                ? 'meteor'
                : hunter.hunterClass === 'paladin'
                  ? 'holy'
                  : hunter.hunterClass === 'ranger'
                    ? 'arrow'
                    : hunter.hunterClass === 'dark_knight'
                      ? 'shadow_spear'
                      : hunter.hunterClass === 'gunner'
                        ? 'cannon'
                        : 'slash',
            life: 0.36,
            maxLife: 0.36,
            radius: sk.isAoe ? 92 : 34,
          })

          if (sk.isAoe) {
            const victims = state.monsters.filter(
              (m) => m.hp > 0 && dist(m.x, m.y, target!.x, target!.y) <= 115
            )
            for (const v of victims) {
              dealHunterDamage(hunter, v, mult, state, events, sk.name)
            }
          } else {
            dealHunterDamage(hunter, target, mult, state, events, sk.name)
          }
        } else if (canUseSkill1) {
          const sk = classDef.active1
          hunter.skill1Cooldown = sk.cooldown * cdrMult
          const mult = (sk.basePower + (hunter.skills.active1Level - 1) * sk.perLevel) * paragonSkillBoost

          pushProjectile(state, {
            x: hunter.x,
            y: hunter.y,
            targetX: target.x,
            targetY: target.y,
            color: classDef.color,
            kind:
              hunter.hunterClass === 'sorcerer'
                ? 'blizzard'
                : hunter.hunterClass === 'paladin'
                  ? 'holy'
                  : hunter.hunterClass === 'ranger'
                    ? 'arrow'
                    : hunter.hunterClass === 'dark_knight'
                      ? 'shadow_spear'
                      : hunter.hunterClass === 'gunner'
                        ? branchSpec?.gunStyle === 'sniper'
                          ? 'sniper'
                          : 'bullet'
                        : 'slash',
            life: 0.3,
            maxLife: 0.3,
            radius: sk.isAoe ? 75 : 28,
          })

          if (sk.isAoe) {
            const victims = state.monsters.filter(
              (m) => m.hp > 0 && dist(m.x, m.y, target!.x, target!.y) <= 95
            )
            for (const v of victims) {
              dealHunterDamage(hunter, v, mult, state, events, sk.name)
            }
          } else {
            dealHunterDamage(hunter, target, mult, state, events, sk.name)
          }
        } else {
          // Normal Attack (with Gunner 3-gun mechanics!)
          const gunStyle = hunter.hunterClass === 'gunner' ? branchSpec?.gunStyle : undefined
          const projKind: ProjectileEntity['kind'] =
            hunter.hunterClass === 'ranger'
              ? 'arrow'
              : hunter.hunterClass === 'sorcerer'
                ? 'fireball'
                : hunter.hunterClass === 'dark_knight'
                  ? 'shadow_spear'
                  : hunter.hunterClass === 'gunner'
                    ? gunStyle === 'sniper'
                      ? 'sniper'
                      : gunStyle === 'cannon'
                        ? 'cannon'
                        : 'bullet'
                    : 'slash'

          pushProjectile(state, {
            x: hunter.x,
            y: hunter.y,
            targetX: target.x,
            targetY: target.y,
            color: gunStyle === 'sniper' ? '#ef4444' : classDef.accentColor,
            kind: projKind,
            life: gunStyle === 'cannon' ? 0.28 : 0.2,
            maxLife: gunStyle === 'cannon' ? 0.28 : 0.2,
            radius: gunStyle === 'cannon' ? 68 : undefined,
          })

          if (branchSpec?.splashRadius && gunStyle === 'cannon') {
            // Heavy Gunner / Siege Cannon AoE basic attack splash!
            const victims = state.monsters.filter(
              (m) => m.hp > 0 && dist(m.x, m.y, target!.x, target!.y) <= branchSpec.splashRadius!
            )
            for (const v of victims) {
              dealHunterDamage(hunter, v, v.id === target.id ? 1.0 : 0.72, state, events)
            }
          } else {
            dealHunterDamage(hunter, target, 1.0, state, events)
            // Desperado / Gun-Kata Master double-shot passive!
            if (
              branchSpec?.extraShotChance &&
              target.hp > 0 &&
              Math.random() < branchSpec.extraShotChance
            ) {
              pushProjectile(state, {
                x: hunter.x + 6,
                y: hunter.y - 4,
                targetX: target.x,
                targetY: target.y,
                color: '#fde047',
                kind: 'bullet',
                life: 0.18,
                maxLife: 0.18,
              })
              dealHunterDamage(hunter, target, 0.75, state, events)
            }
          }
        }
      }
    }
  }

  // Update Monsters AI & Retaliation
  for (const mob of state.monsters) {
    if (mob.hp <= 0) continue
    mob.animPhase += dt * 4.5
    if (mob.hitFlash > 0) mob.hitFlash -= dt
    if (mob.attackCooldown > 0) mob.attackCooldown -= dt

    let nearest: Hunter | undefined
    let bestD = mob.isBoss ? 290 : 195
    for (const h of state.hunters) {
      if (h.aiState !== 'hunting' && h.aiState !== 'boss_raid') continue
      const d = dist(mob.x, mob.y, h.x, h.y)
      if (d < bestD) {
        bestD = d
        nearest = h
      }
    }

    if (nearest) {
      const strikeDist = mob.isBoss ? 72 : 46
      if (bestD > strikeDist) {
        moveToward(mob, nearest.x, nearest.y, mob.isBoss ? 68 : 74, dt)
      } else if (mob.attackCooldown <= 0) {
        mob.attackCooldown = 1 / mob.atkSpd
        const hStats = computeHunterStats(nearest, state)
        if (Math.random() < hStats.evaChance) {
          pushFloatText(state, nearest.x, nearest.y, 'MISS', '#94a3b8', 0.85)
        } else {
          const baseTaken = Math.max(
            1,
            Math.round(mob.atk * (0.9 + Math.random() * 0.2) - hStats.def * 0.55)
          )
          const dmg = Math.max(1, Math.round(baseTaken * (1 - hStats.dmgReduction)))
          nearest.hp -= dmg
          pushFloatText(state, nearest.x, nearest.y, `-${dmg}`, '#f87171', 0.85)

          if (nearest.hp <= 0) {
            // 20-Reincarnation Undying Will (불사의 의지): cheat death once per 90s!
            if (nearest.reincarnations >= 20 && nearest.undyingCooldown <= 0) {
              nearest.hp = Math.round(hStats.maxHp * 0.3)
              nearest.undyingCooldown = 90
              pushFloatText(state, nearest.x, nearest.y - 16, '★ 불사의 의지!', '#fde047', 1.25)
            } else {
              nearest.hp = 0
              nearest.aiState = 'dead'
              const sanctLvl = Math.max(1, state.buildings.sanctuary.level)
              nearest.reviveTimer = Math.max(2.5, 10 - (sanctLvl - 1) * 0.7)
              pushFloatText(state, nearest.x, nearest.y - 10, '전투 불능!', '#ef4444', 1.15)
            }
          }
        }
      }
    } else if (dist(mob.x, mob.y, mob.homeX, mob.homeY) > 16) {
      moveToward(mob, mob.homeX, mob.homeY, 44, dt)
    }
  }

  for (const p of state.projectiles) p.life -= dt
  state.projectiles = state.projectiles.filter((p) => p.life > 0)

  for (const ft of state.floatingTexts) {
    ft.life -= dt
    ft.y -= dt * 32
  }
  state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0)
}
