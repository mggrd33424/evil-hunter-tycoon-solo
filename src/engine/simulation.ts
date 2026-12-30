import { DIFFICULTIES, ALL_MATERIALS } from '../data/combat'
import { HUNTER_CLASSES, TRAIT_MAP } from '../data/hunters'
import {
  BOSS_ARENA,
  BUILDINGS,
  BUILDING_LIST,
  HUNTING_ZONES,
  HUNTING_ZONE_LIST,
  WAITING_GATE_POS,
  getServicePrice,
  getServiceRestoreAmount,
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
import {
  computeHunterStats,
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
  const tpl = diff.zoneMonsters[zone.index]
  const mat = diff.materials[zone.index]

  const x = zone.x + 42 + Math.random() * (zone.w - 84)
  const y = zone.y + 42 + Math.random() * (zone.h - 84)

  const maxHp = Math.round(95 * diff.monsterScale * tpl.hpMult)
  const atk = Math.round(13 * diff.monsterScale * tpl.atkMult)
  const def = Math.round(4 * diff.monsterScale * tpl.defMult)

  return {
    id: nextUid('mob'),
    templateId: tpl.id,
    name: tpl.name,
    zoneId,
    isBoss: false,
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
    xpReward: Math.round((24 + zone.index * 14) * diff.xpScale),
    goldReward: Math.round((10 + zone.index * 6) * diff.goldScale),
    dropMaterialId: mat.id,
    spriteType: tpl.spriteType,
    color: tpl.color,
    accentColor: tpl.accentColor,
    size: tpl.size,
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
  const starterClasses: ('berserker' | 'paladin' | 'ranger' | 'sorcerer')[] = [
    'berserker',
    'paladin',
    'ranger',
    'sorcerer',
  ]
  const starterZones: HuntingZoneId[] = ['zone_1', 'zone_1', 'zone_2', 'zone_2']

  const hunters: Hunter[] = starterClasses.map((cls, i) => {
    const h = createHunter('advanced', { forcedClass: cls, usedNames })
    usedNames.add(h.name)
    h.assignedZone = starterZones[i]
    h.x = 920 + i * 52
    h.y = 620 + (i % 2) * 38
    return h
  })

  const waiting1 = createHunter('normal', { usedNames })
  usedNames.add(waiting1.name)
  const waiting2 = createHunter('advanced', { usedNames })
  usedNames.add(waiting2.name)

  const monsters: MonsterEntity[] = []
  for (const z of HUNTING_ZONE_LIST) {
    for (let i = 0; i < z.maxMonsters; i++) {
      monsters.push(spawnZoneMonster(z.id, 0))
    }
  }

  return {
    version: 1,
    townName: '새벽의 헌터 마을',
    difficultyIndex: 0,
    highestDifficultyUnlocked: 0,
    dayTime: 0.28,
    dayCount: 1,
    townGold: 1200,
    gems: 260,
    enhanceStones: 18,
    blessingStones: 4,
    bossHorns: 1,
    bossHornFragments: 3,
    traitPotions: 3,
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
      { id: nextUid('wait'), hunter: waiting1, arrivedAt: 0, expiresAt: 180 },
      { id: nextUid('wait'), hunter: waiting2, arrivedAt: 0, expiresAt: 220 },
    ],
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
      lastLog: ['콜로세움에서 AI 라이벌 길드와 5대5 대결을 펼치세요!'],
    },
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
  if (state.projectiles.length > 60) state.projectiles.shift()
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

function chooseNeededBuilding(hunter: Hunter, state: GameState): BuildingId | null {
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

  if (bId === 'trading_post') {
    const entries = Object.entries(hunter.bag)
    let totalPaid = 0
    let totalItems = 0
    const bonusMatChance = Math.min(0.6, (level - 1) * 0.05)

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
      // Town gets small brokerage commission + valuable crafting materials
      const taxGold = Math.round(totalPaid * 0.25 * thBonus)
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
  // Town earns service price (plus guaranteed small subsidy if hunter was newly spawned/broke)
  const townIncome = Math.round(Math.max(actualPay, Math.floor(price * 0.45)) * thBonus)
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
  if (hunter.level >= 100) return
  const trait = TRAIT_MAP[hunter.traitId]
  const trainingLvl = Math.max(1, state.buildings.training.level)
  const xpMult = (trait?.xpMult ?? 1) * (1 + (trainingLvl - 1) * 0.14)
  hunter.xp += Math.round(rawXp * xpMult)

  while (hunter.level < 100 && hunter.xp >= hunter.xpToNext) {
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
  killer.gold += monster.goldReward
  // Direct town hunt bounty tax
  const townBounty = Math.round(monster.goldReward * 0.4)
  state.townGold += townBounty
  state.stats.totalGoldEarned += townBounty

  awardHunterXp(killer, monster.xpReward, state, events)

  // Material loot goes into hunter's bag (authentic EHT Trading Post loop)
  const dropQty = monster.isBoss ? 5 : 1 + (Math.random() < 0.28 ? 1 : 0)
  killer.bag[monster.dropMaterialId] = (killer.bag[monster.dropMaterialId] ?? 0) + dropQty

  // Zone 3 drops Boss Horn Fragments & occasional Enhance Stones
  if (!monster.isBoss) {
    if (monster.zoneId === 'zone_3' && Math.random() < 0.24) {
      state.bossHornFragments += 1
      if (state.bossHornFragments >= 10) {
        state.bossHornFragments -= 10
        state.bossHorns += 1
        pushFloatText(state, monster.x, monster.y - 14, '보스 뿔피리 완성!', '#f97316', 1.2)
      }
    }
    if (Math.random() < 0.09) {
      state.enhanceStones += 1
      pushFloatText(state, monster.x, monster.y - 6, '+강화석', '#38bdf8', 0.9)
    }
    if (Math.random() < 0.025) {
      const gemDrop = 2 + state.difficultyIndex
      state.gems += gemDrop
      pushFloatText(state, monster.x, monster.y - 16, `+${gemDrop} 보석`, '#60a5fa', 1.05)
    }
    events?.onKill?.()
  } else {
    // BOSS DEFEATED!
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
    state.townGold += goldBonus
    state.stats.totalGoldEarned += goldBonus
    state.materials[monster.dropMaterialId] =
      (state.materials[monster.dropMaterialId] ?? 0) + 4

    // Share bonus XP to all alive hunters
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
  const raw =
    stats.atk *
    powerMult *
    (target.isBoss ? stats.bossDmgMult : 1) *
    (0.92 + Math.random() * 0.16)
  const mitigated = Math.max(Math.round(raw * 0.2), Math.round(raw - target.def * 0.45))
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

let waitingSpawnAccum = 0
let autoEquipAccum = 0

export function tickSimulation(state: GameState, rawDt: number, events?: SimEvents) {
  if (state.gameSpeed === 0) return
  const dt = Math.min(0.12, rawDt) * state.gameSpeed
  state.stats.playTimeSeconds += dt

  // Day/night progression (~90s per in-game day at 1x)
  const prevDay = state.dayTime
  state.dayTime = (state.dayTime + dt / 95) % 1
  if (state.dayTime < prevDay) {
    state.dayCount += 1
    // Daily solo reward: Gems + Boss Horn fragment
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

  // Periodic wandering hunter arrival at Waiting Gate
  waitingSpawnAccum += dt
  if (waitingSpawnAccum >= 22) {
    waitingSpawnAccum = 0
    if (state.waitingHunters.length < 4) {
      const used = new Set(state.hunters.map((h) => h.name))
      const rollType =
        Math.random() < 0.08
          ? 'arcane'
          : Math.random() < 0.35
            ? 'advanced'
            : 'normal'
      const newcomer = createHunter(rollType, { usedNames: used })
      state.waitingHunters.push({
        id: nextUid('wait'),
        hunter: newcomer,
        arrivedAt: state.stats.playTimeSeconds,
        expiresAt: state.stats.playTimeSeconds + 240,
      })
    }
  }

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

  // Ensure monsters populated in all 3 hunting zones
  for (const z of HUNTING_ZONE_LIST) {
    const aliveInZone = state.monsters.filter((m) => !m.isBoss && m.zoneId === z.id && m.hp > 0)
    if (aliveInZone.length < z.maxMonsters && Math.random() < dt * 1.4) {
      state.monsters.push(spawnZoneMonster(z.id, state.difficultyIndex))
    }
  }

  // Remove dead monsters
  state.monsters = state.monsters.filter((m) => m.hp > 0)

  // Reset building occupancy tracking
  for (const b of BUILDING_LIST) {
    state.buildings[b.id].occupiedBy = []
  }

  // Update Hunters AI & Combat
  for (const hunter of state.hunters) {
    const stats = computeHunterStats(hunter, state)
    hunter.maxHp = stats.maxHp
    if (hunter.hp > hunter.maxHp) hunter.hp = hunter.maxHp

    hunter.animPhase += dt * 7
    if (hunter.attackCooldown > 0) hunter.attackCooldown -= dt
    if (hunter.skill1Cooldown > 0) hunter.skill1Cooldown -= dt
    if (hunter.skill2Cooldown > 0) hunter.skill2Cooldown -= dt
    if (hunter.attackSwingTimer > 0) hunter.attackSwingTimer -= dt

    const trait = TRAIT_MAP[hunter.traitId]
    const decayMult = trait?.needDecayMult ?? 1

    // 1. Dead state -> wait at Sanctuary to resurrect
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

    // 2. Using a town building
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

    // 3. Walking to a town building
    if (hunter.aiState === 'moving_to_building' && hunter.targetBuilding) {
      const bDef = BUILDINGS[hunter.targetBuilding]
      const arrived = moveToward(hunter, bDef.doorX, bDef.doorY, stats.moveSpd, dt)
      if (arrived) {
        hunter.aiState = 'using_building'
        hunter.serviceTimer = bDef.serviceDurationSec ?? 2.0
      }
      continue
    }

    // 4. Town idle decision
    if (hunter.aiState === 'idle_town') {
      const needed = chooseNeededBuilding(hunter, state)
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

    // If a Boss Raid begins while hunting/moving, rally to Boss!
    if (
      state.bossRaidActive &&
      state.activeBossId &&
      (hunter.aiState === 'hunting' || hunter.aiState === 'moving_to_zone') &&
      hunter.hp / hunter.maxHp > 0.45
    ) {
      hunter.aiState = 'boss_raid'
    }

    // 5. Moving to hunting zone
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

    // 6. Hunting or Boss Raid
    if (hunter.aiState === 'hunting' || hunter.aiState === 'boss_raid') {
      // Decay needs gradually while fighting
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

      // Find target monster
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
      const desiredRange = classDef.range + (target.isBoss ? 26 : 0)
      const d = dist(hunter.x, hunter.y, target.x, target.y)

      if (d > desiredRange) {
        moveToward(hunter, target.x, target.y, stats.moveSpd, dt)
      } else if (hunter.attackCooldown <= 0) {
        hunter.facing = target.x >= hunter.x ? 'right' : 'left'
        hunter.attackCooldown = 1 / stats.atkSpd
        hunter.attackSwingTimer = 0.24

        // Check Active Skill 2 -> Active Skill 1 -> Normal Attack
        const canUseSkill2 = hunter.skills.active2Level > 0 && hunter.skill2Cooldown <= 0
        const canUseSkill1 = hunter.skills.active1Level > 0 && hunter.skill1Cooldown <= 0

        if (canUseSkill2) {
          const sk = classDef.active2
          hunter.skill2Cooldown = sk.cooldown
          const mult = sk.basePower + (hunter.skills.active2Level - 1) * sk.perLevel

          if (hunter.hunterClass === 'paladin') {
            hunter.hp = Math.min(stats.maxHp, hunter.hp + Math.round(stats.maxHp * 0.18))
            pushFloatText(state, hunter.x, hunter.y - 20, '성역 치유!', '#4ade80', 1.1)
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
                    : 'slash',
            life: 0.36,
            maxLife: 0.36,
            radius: sk.isAoe ? 90 : 34,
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
          hunter.skill1Cooldown = sk.cooldown
          const mult = sk.basePower + (hunter.skills.active1Level - 1) * sk.perLevel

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
          // Normal attack
          pushProjectile(state, {
            x: hunter.x,
            y: hunter.y,
            targetX: target.x,
            targetY: target.y,
            color: classDef.accentColor,
            kind:
              hunter.hunterClass === 'ranger'
                ? 'arrow'
                : hunter.hunterClass === 'sorcerer'
                  ? 'fireball'
                  : 'slash',
            life: 0.2,
            maxLife: 0.2,
          })
          dealHunterDamage(hunter, target, 1.0, state, events)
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

    // Find nearest fighting hunter in range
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
          const dmg = Math.max(
            1,
            Math.round(mob.atk * (0.9 + Math.random() * 0.2) - hStats.def * 0.55)
          )
          nearest.hp -= dmg
          pushFloatText(state, nearest.x, nearest.y, `-${dmg}`, '#f87171', 0.85)

          if (nearest.hp <= 0) {
            nearest.hp = 0
            nearest.aiState = 'dead'
            const sanctLvl = Math.max(1, state.buildings.sanctuary.level)
            nearest.reviveTimer = Math.max(2.5, 10 - (sanctLvl - 1) * 0.7)
            pushFloatText(state, nearest.x, nearest.y - 10, '전투 불능!', '#ef4444', 1.15)
          }
        }
      }
    } else if (dist(mob.x, mob.y, mob.homeX, mob.homeY) > 16) {
      moveToward(mob, mob.homeX, mob.homeY, 44, dt)
    }
  }

  // Update visual projectiles & floating texts
  for (const p of state.projectiles) p.life -= dt
  state.projectiles = state.projectiles.filter((p) => p.life > 0)

  for (const ft of state.floatingTexts) {
    ft.life -= dt
    ft.y -= dt * 32
  }
  state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0)
}
