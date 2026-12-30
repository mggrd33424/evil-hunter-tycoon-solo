import {
  COLOSSEUM_TIERS,
  DIFFICULTIES,
  EQUIP_SLOTS,
  MAIN_QUESTS,
  getEnhanceRule,
} from '../data/combat'
import {
  HUNTER_CLASSES,
  HUNTER_TRAITS,
  SCROLL_META,
  getMaxHunterLevel,
} from '../data/hunters'
import {
  BUILDINGS,
  ENTRANCE_GATE,
  HUNTING_ZONE_LIST,
  getBuildingUpgradeCost,
  getMaxHunterCapacity,
  getWaitingSlotPos,
  isZoneUnlocked,
} from '../data/world'
import type {
  BuildingId,
  ClassBranch,
  EquipSlot,
  GameState,
  Hunter,
  HunterClass,
  HuntingZoneId,
  ParagonNodes,
  ScrollType,
  SoulMastery,
} from '../types/game'
import { getTodayEvent } from '../data/endgame'
import { findRealColosseumOpponent, formatAiClassTag } from './aiServer'
import { hasSwindlerInTown } from './endgameActions'
import {
  computeHunterStats,
  craftEquipment,
  createHunter,
  getXpToNext,
  nextUid,
} from './hunterFactory'
import { pushFloatText, spawnBossEntity, spawnZoneMonster } from './simulation'

export interface ActionResult {
  ok: boolean
  message: string
  data?: unknown
}

export function upgradeBuilding(state: GameState, buildingId: BuildingId): ActionResult {
  const bState = state.buildings[buildingId]
  const def = BUILDINGS[buildingId]
  const thLevel = state.buildings.town_hall.level

  if (buildingId !== 'town_hall') {
    if (bState.level === 0 && thLevel < def.unlockTownHallLevel) {
      return { ok: false, message: `마을회관 Lv.${def.unlockTownHallLevel} 달성 시 해금됩니다.` }
    }
    if (bState.level >= thLevel && bState.level > 0) {
      return { ok: false, message: `건물 레벨은 마을회관 레벨(Lv.${thLevel})을 초과할 수 없습니다.` }
    }
  }
  if (bState.level >= def.maxLevel) {
    return { ok: false, message: '이미 최대 레벨입니다.' }
  }

  const cost = getBuildingUpgradeCost(buildingId, bState.level)
  if (state.townGold < cost) {
    return { ok: false, message: `마을 골드가 부족합니다. (필요: ${cost.toLocaleString()}G)` }
  }

  state.townGold -= cost
  bState.level += 1
  pushFloatText(
    state,
    def.doorX,
    def.y,
    `${def.shortName} Lv.${bState.level}!`,
    '#fde047',
    1.25
  )
  return { ok: true, message: `${def.name} Lv.${bState.level} 업그레이드 완료!` }
}

export function recruitWaitingHunter(state: GameState, waitingId: string): ActionResult {
  const maxCap = getMaxHunterCapacity(state.buildings.town_hall.level)
  if (state.hunters.length >= maxCap) {
    return { ok: false, message: `헌터 정원이 가득 찼습니다 (${maxCap}명). 마을회관을 업그레이드하세요.` }
  }
  const idx = state.waitingHunters.findIndex((w) => w.id === waitingId && w.status !== 'walking_out')
  if (idx === -1) return { ok: false, message: '헌터 대기소에서 해당 헌터를 찾을 수 없습니다.' }

  const [waiting] = state.waitingHunters.splice(idx, 1)
  const hunter = waiting.hunter
  // Step right down from the 헌터 대기소 into the town plaza!
  hunter.x = ENTRANCE_GATE.enterTownX + (Math.random() - 0.5) * 32
  hunter.y = ENTRANCE_GATE.enterTownY + (Math.random() - 0.5) * 18
  hunter.facing = 'right'
  hunter.aiState = 'idle_town'
  state.hunters.push(hunter)
  state.stats.huntersRecruited += 1
  pushFloatText(state, hunter.x, hunter.y - 12, `${hunter.name} 마을 입성!`, '#4ade80', 1.2)
  return { ok: true, message: `${hunter.name} (${HUNTER_CLASSES[hunter.hunterClass].name}) 영입 완료!` }
}

export function dismissWaitingHunter(state: GameState, waitingId: string): ActionResult {
  const target = state.waitingHunters.find((w) => w.id === waitingId)
  if (!target) return { ok: false, message: '헌터 대기소에서 해당 헌터를 찾을 수 없습니다.' }
  target.status = 'walking_out'
  target.targetX = ENTRANCE_GATE.spawnX
  target.targetY = ENTRANCE_GATE.spawnY - 12
  target.facing = 'left'
  pushFloatText(state, target.x, target.y - 14, '거절됨', '#f87171', 0.9)
  return { ok: true, message: `${target.hunter.name}을(를) 헌터 대기소에서 돌려보냈습니다.` }
}

export function setAutoRejectRankAction(
  state: GameState,
  rank: 'none' | 'rare' | 'superior' | 'heroic'
): ActionResult {
  state.autoRejectBelowRank = rank
  const labels: Record<typeof rank, string> = {
    none: '자동 거절 끄기 (수동)',
    rare: '레어 미만 자동 거절',
    superior: '슈페리어 미만 자동 거절',
    heroic: '히로익 미만 자동 거절',
  }
  return { ok: true, message: `헌터 대기소 필터: ${labels[rank]}` }
}

export function buyScrollWithGems(
  state: GameState,
  scrollType: ScrollType,
  qty = 1
): ActionResult {
  const meta = SCROLL_META[scrollType]
  const totalCost = meta.gemCost * qty
  if (state.gems < totalCost) {
    return { ok: false, message: `보석이 부족합니다. (필요: ${totalCost})` }
  }
  state.gems -= totalCost
  state.scrolls[scrollType] += qty
  return { ok: true, message: `${meta.name} ${qty}장 구매 완료!` }
}

export function summonWithScroll(
  state: GameState,
  scrollType: ScrollType,
  count = 1
): ActionResult {
  if (state.scrolls[scrollType] < count) {
    return { ok: false, message: `${SCROLL_META[scrollType].name}이 부족합니다.` }
  }
  state.scrolls[scrollType] -= count
  const usedNames = new Set([
    ...state.hunters.map((h) => h.name),
    ...state.waitingHunters.map((w) => w.hunter.name),
  ])
  const summoned: Hunter[] = []
  for (let i = 0; i < count; i++) {
    const h = createHunter(scrollType, { usedNames })
    usedNames.add(h.name)
    summoned.push(h)
    const slot = getWaitingSlotPos(Math.min(4, i))
    state.waitingHunters.unshift({
      id: nextUid('wait'),
      hunter: h,
      arrivedAt: state.stats.playTimeSeconds,
      expiresAt: state.stats.playTimeSeconds + 600,
      x: ENTRANCE_GATE.spawnX + 40 + i * 24,
      y: ENTRANCE_GATE.spawnY + 20,
      targetX: slot.x,
      targetY: slot.y,
      status: 'walking_in',
      animPhase: 0,
      facing: 'right',
    })
  }
  if (state.waitingHunters.length > 12) {
    state.waitingHunters = state.waitingHunters.slice(0, 12)
  }
  const dayEv = getTodayEvent(state.dayCount)
  const gainedBooks = count * dayEv.techBookMult
  state.techBooks += gainedBooks
  return {
    ok: true,
    message: `${SCROLL_META[scrollType].name} ${count}회 소환 완료! (+비법서 ${gainedBooks}개)`,
    data: summoned,
  }
}

export function banishHunter(state: GameState, hunterId: string): ActionResult {
  if (state.hunters.length <= 1) {
    return { ok: false, message: '최소 1명의 헌터는 마을에 남아야 합니다.' }
  }
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }

  for (const eqId of Object.values(hunter.equipment)) {
    const item = state.equipmentInventory.find((e) => e.id === eqId)
    if (item) item.equippedBy = undefined
  }
  // Authentic EHT rule: refund slot engravings when banishing hunter!
  const refundedEngraves = Object.values(hunter.slotEngravings ?? {}).filter(Boolean).length
  state.engraveStones += refundedEngraves
  if (hunter.ridingPetId) {
    const pet = state.ranch.pets.find((p) => p.id === hunter.ridingPetId)
    if (pet) pet.mountedByHunterId = undefined
  }

  state.hunters = state.hunters.filter((h) => h.id !== hunterId)
  state.dungeon.currentPartyIds = state.dungeon.currentPartyIds.filter((id) => id !== hunterId)
  state.colosseum.partyIds = state.colosseum.partyIds.filter((id) => id !== hunterId)
  const refund = hunter.rank === 'ultimate' ? 60 : hunter.rank === 'legendary' ? 40 : hunter.rank === 'heroic' ? 20 : 8
  state.gems += refund
  return {
    ok: true,
    message: `${hunter.name} 추방 완료 (보석 +${refund}${refundedEngraves > 0 ? `, 각인석 +${refundedEngraves} 반환` : ''})`,
  }
}

export function assignHunterZone(
  state: GameState,
  hunterId: string,
  zoneId: HuntingZoneId
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  if (!isZoneUnlocked(zoneId, state.difficultyIndex)) {
    return { ok: false, message: '제4·제5사냥터는 [고행] 난이도 진입 후 해금됩니다!' }
  }
  hunter.assignedZone = zoneId
  if (hunter.aiState === 'hunting' || hunter.aiState === 'moving_to_zone') {
    hunter.targetMonsterId = undefined
    hunter.aiState = 'moving_to_zone'
  }
  return { ok: true, message: `${hunter.name} 배치 변경 완료!` }
}

export function rerollHunterTrait(state: GameState, hunterId: string): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  if (state.traitPotions <= 0 && state.gems < 25) {
    return { ok: false, message: '성격 변경 비약 또는 보석 25개가 필요합니다.' }
  }
  if (state.traitPotions > 0) state.traitPotions -= 1
  else state.gems -= 25

  const pool = HUNTER_TRAITS.filter((t) => t.id !== hunter.traitId)
  const next = pool[Math.floor(Math.random() * pool.length)]
  hunter.traitId = next.id
  return { ok: true, message: `${hunter.name}의 성격이 [${next.name}](으)로 변경되었습니다!` }
}

export function upgradeHunterSkill(
  state: GameState,
  hunterId: string,
  skillKey: 'active1Level' | 'active2Level' | 'passiveLevel' | 'transcendLevel'
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }

  if (skillKey === 'transcendLevel') {
    if (hunter.reincarnations < 10) {
      return { ok: false, message: '초월 궁극기는 10환생 달성 시 해금됩니다!' }
    }
    const cur = hunter.skills.transcendLevel ?? 0
    if (cur >= 5) return { ok: false, message: '초월 스킬이 이미 최대 레벨(Lv.5)입니다.' }
    const soulCost = 40 + cur * 35
    if (state.darkSouls < soulCost) {
      return { ok: false, message: `어둠의 영혼이 부족합니다 (필요: ${soulCost}).` }
    }
    state.darkSouls -= soulCost
    hunter.skills.transcendLevel = cur + 1
    return { ok: true, message: `${hunter.name} 초월기 Lv.${cur + 1} 강화 완료!` }
  }

  const academyLvl = Math.max(1, state.buildings.academy.level)
  const curLvl = hunter.skills[skillKey]
  if (curLvl >= academyLvl) {
    return { ok: false, message: `기술학교 레벨(Lv.${academyLvl})까지 배울 수 있습니다.` }
  }
  if (curLvl >= 10) return { ok: false, message: '이미 마스터 레벨입니다.' }

  const cost = Math.floor(150 * Math.pow(1.65, curLvl))
  if (state.townGold < cost) {
    return { ok: false, message: `마을 골드가 부족합니다. (필요: ${cost.toLocaleString()}G)` }
  }
  state.townGold -= cost
  hunter.skills[skillKey] += 1
  return { ok: true, message: `${hunter.name} 스킬 Lv.${hunter.skills[skillKey]} 강화 완료!` }
}

// Authentic 4-Stage EHT Class Advancement:
// 1차 -> 2차 (3갈래 A/B/C 택1) -> 3차 (계열 승급) -> 4차 파라곤 (5환+ & 파라곤 인장)
export function advanceHunterClass(
  state: GameState,
  hunterId: string,
  branch: ClassBranch = 'A'
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  const classDef = HUNTER_CLASSES[hunter.hunterClass]

  if (hunter.advancementTier === 1) {
    if (hunter.level < 35 && hunter.reincarnations === 0) {
      return { ok: false, message: '2차 전직은 Lv.35 이상(또는 1환 이상)부터 가능합니다.' }
    }
    const cost = 800
    if (state.townGold < cost) return { ok: false, message: `골드가 부족합니다 (${cost}G).` }
    const spec = classDef.branches[branch]
    state.townGold -= cost
    hunter.advancementTier = 2
    hunter.advancementBranch = branch
    hunter.advancementName = spec.tier2Name
    pushFloatText(state, hunter.x, hunter.y - 16, `2차 전직: ${spec.tier2Name}!`, '#facc15', 1.3)
    return { ok: true, message: `${hunter.name}이(가) [${spec.tier2Name}](으)로 2차 전직했습니다!` }
  }

  if (hunter.advancementTier === 2) {
    if (hunter.level < 70 && hunter.reincarnations === 0) {
      return { ok: false, message: '3차 전직은 Lv.70 이상(또는 1환 이상)부터 가능합니다.' }
    }
    const cost = 4500
    if (state.townGold < cost) return { ok: false, message: `골드가 부족합니다 (${cost.toLocaleString()}G).` }
    const spec = classDef.branches[hunter.advancementBranch ?? 'A']
    state.townGold -= cost
    hunter.advancementTier = 3
    hunter.advancementName = spec.tier3Name
    pushFloatText(state, hunter.x, hunter.y - 16, `3차 전직: ${spec.tier3Name}!`, '#fb923c', 1.35)
    return { ok: true, message: `${hunter.name}이(가) [${spec.tier3Name}](으)로 3차 승급했습니다!` }
  }

  if (hunter.advancementTier === 3) {
    if (hunter.reincarnations < 5) {
      return { ok: false, message: '4차 파라곤 전직은 5환생 이상 달성 시 해금됩니다!' }
    }
    const sealCost = 3
    const goldCost = 25000
    if (state.paragonSeals < sealCost) {
      return { ok: false, message: `파라곤 인장이 부족합니다 (${state.paragonSeals}/${sealCost}). 태초의 격전지·연합 레이드·월드보스에서 획득하세요!` }
    }
    if (state.townGold < goldCost) {
      return { ok: false, message: `골드가 부족합니다 (${goldCost.toLocaleString()}G).` }
    }
    state.paragonSeals -= sealCost
    state.townGold -= goldCost
    hunter.advancementTier = 4
    hunter.advancementName = `${classDef.branches[hunter.advancementBranch ?? 'A'].tier3Name} · 파라곤`
    pushFloatText(state, hunter.x, hunter.y - 20, `★ 4차 파라곤 각성!`, '#fde047', 1.45)
    return { ok: true, message: `${hunter.name}이(가) [${classDef.paragonTitle}] 4차 파라곤에 도달했습니다!` }
  }

  return { ok: false, message: '이미 최종 4차 파라곤 각성을 완료했습니다.' }
}

export function upgradeParagonNode(
  state: GameState,
  hunterId: string,
  nodeKey: keyof ParagonNodes
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  if (hunter.advancementTier < 4) {
    return { ok: false, message: '4차 파라곤 전직을 먼저 완료하세요!' }
  }
  const maxLvl = nodeKey === 'skillMod1' || nodeKey === 'skillMod2' ? 5 : 10
  const cur = hunter.paragon[nodeKey] ?? 0
  if (cur >= maxLvl) return { ok: false, message: '이미 최대 레벨입니다.' }

  const sealCost = 1 + Math.floor(cur / 2)
  if (state.paragonSeals < sealCost) {
    return { ok: false, message: `파라곤 인장이 부족합니다 (필요: ${sealCost}개).` }
  }
  state.paragonSeals -= sealCost
  hunter.paragon[nodeKey] = cur + 1
  return { ok: true, message: `${hunter.name} 파라곤 노드 Lv.${cur + 1} 강화 완료!` }
}

// Infinite Reincarnation (0..5: MaxLv 100 | 6..10: +5 | 11..20: +2 | 21+: +1)
export function reincarnateHunter(state: GameState, hunterId: string): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }

  const reqLv = getMaxHunterLevel(hunter.reincarnations)
  if (hunter.level < reqLv) {
    return { ok: false, message: `환생은 현재 최대 레벨(Lv.${reqLv}) 달성 후 가능합니다.` }
  }

  const cost =
    hunter.reincarnations < 5
      ? Math.floor(3000 * Math.pow(2.4, hunter.reincarnations))
      : Math.floor(150000 * Math.pow(1.22, hunter.reincarnations - 5))

  if (state.townGold < cost) {
    return { ok: false, message: `환생 비용이 부족합니다 (${cost.toLocaleString()}G).` }
  }

  state.townGold -= cost
  hunter.reincarnations += 1
  hunter.level = 1
  hunter.xp = 0
  hunter.xpToNext = getXpToNext(1, hunter.reincarnations)

  // Auto-unlock 10-reincarnation Transcend Skill at Lv.1!
  let milestoneNote = ''
  if (hunter.reincarnations === 5) {
    milestoneNote = ' [5환 마일스톤: 무한 환생 개방 & 불멸의 투지!]'
  } else if (hunter.reincarnations === 10) {
    hunter.skills.transcendLevel = Math.max(1, hunter.skills.transcendLevel ?? 0)
    milestoneNote = ` [10환 대초월: ${HUNTER_CLASSES[hunter.hunterClass].transcendSkill.name} 해금!]`
  } else if (hunter.reincarnations === 15) {
    milestoneNote = ' [15환 마일스톤: 쿨감 -8% & 재료 드랍 +10%!]'
  } else if (hunter.reincarnations === 20) {
    milestoneNote = ' [20환 신화 각성: 불사의 의지 해금!]'
  }

  const soulReward = hunter.reincarnations >= 5 ? 18 + hunter.reincarnations * 4 : 8
  state.darkSouls += soulReward
  state.gems += 30
  state.stats.reincarnationsDone += 1

  const newStats = computeHunterStats(hunter, state)
  hunter.maxHp = newStats.maxHp
  hunter.hp = hunter.maxHp
  const nextMaxLv = getMaxHunterLevel(hunter.reincarnations)

  pushFloatText(
    state,
    hunter.x,
    hunter.y - 18,
    `${hunter.reincarnations}환생! (최대 Lv.${nextMaxLv})`,
    '#fde047',
    1.4
  )
  return {
    ok: true,
    message: `${hunter.name} ${hunter.reincarnations}환생 성공! 최대 Lv.${nextMaxLv} 확장 (+30 보석, +${soulReward} 어둠의 영혼)${milestoneNote}`,
  }
}

export function upgradeSoulMastery(
  state: GameState,
  key: keyof SoulMastery
): ActionResult {
  const cur = state.soulMastery[key] ?? 0
  if (cur >= 50) return { ok: false, message: '이미 최대 레벨(Lv.50)입니다.' }
  const cost = Math.round(15 + cur * 12)
  if (state.darkSouls < cost) {
    return { ok: false, message: `어둠의 영혼이 부족합니다 (필요: ${cost}).` }
  }
  state.darkSouls -= cost
  state.soulMastery[key] = cur + 1
  return { ok: true, message: `어둠의 영혼 내실 Lv.${cur + 1} 강화 완료!` }
}

export function craftItemAction(
  state: GameState,
  slot: EquipSlot,
  tierIndex: number,
  targetClass?: HunterClass
): ActionResult {
  const diff = DIFFICULTIES[tierIndex]
  const slotDef = EQUIP_SLOTS[slot]
  if (!diff || !slotDef) return { ok: false, message: '잘못된 제작 레시피입니다.' }

  const matA = diff.materials.find((m) => m.kind === slotDef.matAKind)!
  const matB = slotDef.matBKind
    ? diff.materials.find((m) => m.kind === slotDef.matBKind)
    : undefined
  const goldCost = Math.round(slotDef.goldCostBase * diff.goldScale)

  if ((state.materials[matA.id] ?? 0) < slotDef.matACount) {
    return { ok: false, message: `${matA.name}이(가) 부족합니다. (${state.materials[matA.id] ?? 0}/${slotDef.matACount})` }
  }
  if (matB && slotDef.matBCount && (state.materials[matB.id] ?? 0) < slotDef.matBCount) {
    return { ok: false, message: `${matB.name}이(가) 부족합니다. (${state.materials[matB.id] ?? 0}/${slotDef.matBCount})` }
  }
  if (state.townGold < goldCost) {
    return { ok: false, message: `마을 골드가 부족합니다. (필요: ${goldCost.toLocaleString()}G)` }
  }

  state.materials[matA.id] -= slotDef.matACount
  if (matB && slotDef.matBCount) {
    state.materials[matB.id] -= slotDef.matBCount
  }
  state.townGold -= goldCost

  const item = craftEquipment(
    slot,
    tierIndex,
    Math.max(1, state.buildings.forge.level),
    targetClass
  )
  state.equipmentInventory.unshift(item)
  state.stats.itemsCrafted += 1

  return {
    ok: true,
    message: `[${item.rarity.toUpperCase()}] ${item.name} 제작 성공!`,
    data: item,
  }
}

export function equipItemAction(
  state: GameState,
  hunterId: string,
  itemId: string
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (!hunter || !item) return { ok: false, message: '헌터 또는 장비를 찾을 수 없습니다.' }
  if (item.allowedClass !== 'all' && item.allowedClass !== hunter.hunterClass) {
    return { ok: false, message: '해당 직업이 장착할 수 없는 무기입니다.' }
  }

  // Authentic EHT rule: Max 2 Unique items equipped per hunter!
  if (item.isUnique) {
    const prevIdInSlot = hunter.equipment[item.slot]
    const currentUniques = Object.entries(hunter.equipment)
      .filter(([s, id]) => s !== item.slot && id && id !== prevIdInSlot)
      .map(([, id]) => state.equipmentInventory.find((e) => e.id === id))
      .filter((e) => e?.isUnique).length
    if (currentUniques >= 2) {
      return { ok: false, message: '유니크 장비는 헌터당 최대 2개까지만 장착할 수 있습니다 (원본 규칙)!' }
    }
  }

  if (item.equippedBy && item.equippedBy !== hunterId) {
    const prevOwner = state.hunters.find((h) => h.id === item.equippedBy)
    if (prevOwner && prevOwner.equipment[item.slot] === item.id) {
      delete prevOwner.equipment[item.slot]
    }
  }

  const prevItemId = hunter.equipment[item.slot]
  if (prevItemId) {
    const prevItem = state.equipmentInventory.find((e) => e.id === prevItemId)
    if (prevItem) prevItem.equippedBy = undefined
  }

  hunter.equipment[item.slot] = item.id
  item.equippedBy = hunter.id
  return { ok: true, message: `${hunter.name}에게 ${item.name} 장착 완료!` }
}

export function unequipItemAction(
  state: GameState,
  hunterId: string,
  slot: EquipSlot
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  const itemId = hunter.equipment[slot]
  if (!itemId) return { ok: false, message: '장착된 장비가 없습니다.' }
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (item) item.equippedBy = undefined
  delete hunter.equipment[slot]
  return { ok: true, message: '장비를 해제했습니다.' }
}

export function sellEquipmentAction(state: GameState, itemId: string): ActionResult {
  const idx = state.equipmentInventory.findIndex((e) => e.id === itemId)
  if (idx === -1) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  const item = state.equipmentInventory[idx]
  if (item.equippedBy) return { ok: false, message: '장착 중인 장비는 판매할 수 없습니다.' }

  state.equipmentInventory.splice(idx, 1)
  const sellGold = Math.round(item.value * (1 + item.enhanceLevel * 0.2))
  state.townGold += sellGold
  state.enhanceStones += item.rarity === 'legendary' || item.rarity === 'ancient' ? 3 : 1
  return { ok: true, message: `${item.name} 분해/판매 완료 (+${sellGold.toLocaleString()}G, +강화석)` }
}

export function enhanceItemAction(
  state: GameState,
  itemId: string,
  useBlessing: boolean
): ActionResult {
  if (state.buildings.anvil.level < 1) {
    return { ok: false, message: '먼저 타운홀 Lv.2 달성 후 강화소를 건설하세요!' }
  }
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (!item) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  if (item.enhanceLevel >= 20) return { ok: false, message: '이미 +20 최대 강화입니다!' }

  const rule = getEnhanceRule(item.enhanceLevel, state.buildings.anvil.level)
  const dayEv = getTodayEvent(state.dayCount)
  const swindlerBonus = hasSwindlerInTown(state) ? 0.05 : 0
  const stoneCost = Math.max(1, rule.stoneCost - (dayEv.enhanceBonus > 0 ? 1 : 0))
  const finalRate = Math.min(0.99, rule.successRate + dayEv.enhanceBonus + swindlerBonus)

  if (state.enhanceStones < stoneCost) {
    return { ok: false, message: `강화석이 부족합니다. (${state.enhanceStones}/${stoneCost})` }
  }
  if (state.townGold < rule.goldCost) {
    return { ok: false, message: `골드가 부족합니다. (${rule.goldCost.toLocaleString()}G)` }
  }
  if (useBlessing && state.blessingStones <= 0) {
    return { ok: false, message: '축복의 돌이 부족합니다.' }
  }

  state.enhanceStones -= stoneCost
  state.townGold -= rule.goldCost
  if (useBlessing) state.blessingStones -= 1

  const roll = Math.random()
  if (roll <= finalRate) {
    item.enhanceLevel += 1
    state.stats.enhancementsSucceeded += 1
    return { ok: true, message: `강화 대성공! ${item.name} +${item.enhanceLevel}` }
  }

  if (rule.canDowngrade && !useBlessing) {
    item.enhanceLevel = Math.max(10, item.enhanceLevel - 1)
    return { ok: false, message: `강화 실패... +${item.enhanceLevel}(으)로 하락했습니다.` }
  }
  return {
    ok: false,
    message: useBlessing
      ? `강화 실패! 축복의 돌로 +${item.enhanceLevel} 단계를 보호했습니다.`
      : `강화 실패 (+${item.enhanceLevel} 유지)`,
  }
}

export function summonFieldBoss(state: GameState): ActionResult {
  if (state.bossRaidActive && state.activeBossId) {
    return { ok: false, message: '이미 필드 보스가 출현 중입니다!' }
  }
  if (state.bossHorns < 1) {
    return { ok: false, message: '보스 소환 뿔피리가 부족합니다. (제3사냥터 파멸의 땅에서 집중 드랍)' }
  }
  state.bossHorns -= 1
  const boss = spawnBossEntity(state.difficultyIndex)
  state.monsters.push(boss)
  state.activeBossId = boss.id
  state.bossRaidActive = true

  for (const h of state.hunters) {
    if (h.aiState !== 'dead' && h.hp / h.maxHp >= 0.45) {
      h.aiState = 'boss_raid'
    }
  }
  pushFloatText(state, boss.x, boss.y - 36, `경고! ${boss.name} 출현!`, '#fef08a', 1.35)
  return { ok: true, message: `${boss.name}이(가) 필드 보스 제단에 소환되었습니다! 전 헌터 집결!` }
}

export function changeDifficulty(state: GameState, targetIndex: number): ActionResult {
  if (targetIndex < 0 || targetIndex >= DIFFICULTIES.length) {
    return { ok: false, message: '유효하지 않은 난이도입니다.' }
  }
  const target = DIFFICULTIES[targetIndex]
  if (targetIndex > state.highestDifficultyUnlocked) {
    return {
      ok: false,
      message: `이전 난이도의 필드 보스를 먼저 토벌해야 [${target.name}]이 해금됩니다.`,
    }
  }
  if (state.buildings.town_hall.level < target.reqTownHallLevel) {
    return {
      ok: false,
      message: `[${target.name}] 진입에는 마을회관 Lv.${target.reqTownHallLevel} 이상이 필요합니다.`,
    }
  }

  state.difficultyIndex = targetIndex
  state.bossRaidActive = false
  state.activeBossId = null
  state.monsters = []
  for (const z of HUNTING_ZONE_LIST) {
    if (!isZoneUnlocked(z.id, targetIndex)) continue
    for (let i = 0; i < z.maxMonsters; i++) {
      state.monsters.push(spawnZoneMonster(z.id, targetIndex))
    }
  }
  for (const h of state.hunters) {
    if (h.aiState === 'boss_raid') h.aiState = 'moving_to_zone'
    if (!isZoneUnlocked(h.assignedZone, targetIndex)) h.assignedZone = 'zone_1'
  }
  const zoneNotice =
    targetIndex >= 4 ? ' ★ IV. 심연의 틈 & V. 태초의 격전지 개방 + 특화 활성!' : ''
  return {
    ok: true,
    message: `마을 난이도가 [${target.name}](으)로 변경되었습니다!${zoneNotice}`,
  }
}

export function runDungeonFloor(state: GameState, floor: number): ActionResult {
  if (state.buildings.dungeon_gate.level < 1) {
    return { ok: false, message: '마을회관 Lv.2 달성 후 지하던전 입구를 먼저 건설하세요!' }
  }
  const party = state.hunters.filter((h) => state.dungeon.currentPartyIds.includes(h.id))
  const activeParty = party.length > 0 ? party.slice(0, 5) : state.hunters.slice(0, 5)
  if (activeParty.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const floorPower = Math.round(420 * Math.pow(1.068, floor - 1))
  let enemyHp = Math.round(650 * Math.pow(1.072, floor - 1))
  const enemyAtk = Math.round(28 * Math.pow(1.058, floor - 1))
  const enemyName =
    floor % 10 === 0
      ? `[층 보스] 지하 미궁 수호자 ${floor}F`
      : `지하 미궁 마물 무리 (${floor}층)`

  const partyStates = activeParty.map((h) => {
    const s = computeHunterStats(h, state)
    return { hunter: h, stats: s, hp: s.maxHp }
  })

  const logs: string[] = [
    `=== 지하 던전 ${floor}층 도전 (권장 전투력 ${floorPower.toLocaleString()}) ===`,
    `출전 파티: ${partyStates.map((p) => `${p.hunter.name}(Lv.${p.hunter.level})`).join(', ')}`,
  ]

  let victory = false
  for (let round = 1; round <= 14; round++) {
    let roundDmg = 0
    for (const p of partyStates) {
      if (p.hp <= 0) continue
      const crit = Math.random() < p.stats.critChance ? p.stats.critDmg : 1
      const dmg = Math.round(p.stats.atk * p.stats.atkSpd * 1.45 * crit)
      roundDmg += dmg
      if (p.stats.lifesteal > 0) {
        p.hp = Math.min(p.stats.maxHp, p.hp + Math.round(dmg * p.stats.lifesteal))
      }
    }
    enemyHp -= roundDmg
    if (round <= 4 || enemyHp <= 0) {
      logs.push(`[${round}턴] 아군 총공격! ${enemyName}에게 ${roundDmg.toLocaleString()} 피해!`)
    }
    if (enemyHp <= 0) {
      victory = true
      break
    }

    const alive = partyStates.filter((p) => p.hp > 0)
    if (alive.length === 0) break
    const victim = alive[Math.floor(Math.random() * alive.length)]
    const taken = Math.max(
      1,
      Math.round((enemyAtk - victim.stats.def * 0.45) * (1 - victim.stats.dmgReduction))
    )
    victim.hp -= taken
    if (victim.hp <= 0) {
      logs.push(`[${round}턴] ${victim.hunter.name}이(가) 쓰러졌습니다!`)
    }
  }

  if (victory) {
    const isFirstClear = floor > state.dungeon.highestFloor
    if (isFirstClear) state.dungeon.highestFloor = Math.min(350, floor)
    state.dungeon.totalClears += 1

    const gemReward = (isFirstClear ? 22 : 6) + Math.floor(floor * 0.9)
    const stoneReward = 3 + Math.floor(floor * 0.5)
    const featherReward = 2 + Math.floor(floor * 0.25)
    const goldReward = Math.round(350 * Math.pow(1.06, Math.min(200, floor - 1)))
    const gotBlessing = floor % 5 === 0 || Math.random() < 0.2
    const gotSeal = floor % 10 === 0

    state.gems += gemReward
    state.enhanceStones += stoneReward
    state.phoenixFeathers += featherReward
    state.townGold += goldReward
    if (gotBlessing) state.blessingStones += 1
    if (gotSeal) state.paragonSeals += 1

    // Authentic Helmet Farming Floors (126F Ancient, 176F Primal, 276F Origin, 326F Chaos)!
    let helmNote = ''
    if (floor >= 126 && (floor === 126 || floor === 176 || floor === 276 || floor === 326 || Math.random() < 0.25)) {
      const helmTier = floor >= 326 ? 6 : floor >= 276 ? 5 : floor >= 176 ? 4 : 3
      const helm = craftEquipment('helm', helmTier, Math.max(8, state.buildings.forge.level), undefined, 'heroic')
      state.equipmentInventory.unshift(helm)
      helmNote = `, 투구 [${helm.name}] 획득!`
    }

    logs.push(
      `★ ${floor}층 클리어! +${goldReward.toLocaleString()}G, +${gemReward} 보석, +${featherReward} 피닉스 깃털, +${stoneReward} 강화석${gotSeal ? ', +1 파라곤 인장' : ''}${helmNote}`
    )
    state.dungeon.lastBattleLog = logs.slice(-8)
    return { ok: true, message: `던전 ${floor}층 클리어! (+${featherReward} 깃털, +${gemReward} 보석${helmNote})` }
  }

  logs.push(`✕ ${floor}층 공략 실패... 장비를 강화하거나 헌터를 성장시켜 재도전하세요.`)
  state.dungeon.lastBattleLog = logs.slice(-8)
  return { ok: false, message: `던전 ${floor}층 공략에 실패했습니다.` }
}

// Real-Match Colosseum against the 1,000-AI Player Server!
export function runColosseumMatch(state: GameState): ActionResult {
  if (state.buildings.colosseum.level < 1) {
    return { ok: false, message: '타운홀 Lv.2 달성 후 콜로세움을 먼저 건설하세요!' }
  }
  const party = state.hunters.filter((h) => state.colosseum.partyIds.includes(h.id))
  const activeParty = party.length > 0 ? party.slice(0, 5) : state.hunters.slice(0, 5)
  if (activeParty.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const tier = COLOSSEUM_TIERS[state.colosseum.tierIndex]
  const myPower = activeParty.reduce((sum, h) => sum + computeHunterStats(h, state).combatPower, 0)
  const opponent = findRealColosseumOpponent(state)
  const oppGuild = opponent.guildId
    ? state.server.guilds.find((g) => g.id === opponent.guildId)
    : undefined
  const enemyPower = Math.round(opponent.townPower * (0.85 + Math.random() * 0.25))

  const myRoll = myPower * (0.9 + Math.random() * 0.24)
  const win = myRoll >= enemyPower

  const oppTag = oppGuild ? `[${oppGuild.name}] ` : ''
  const log = [
    `=== [${tier.name}] VS ${oppTag}${opponent.name} (${opponent.townName}) ===`,
    `상대 에이스: ${formatAiClassTag(opponent)} · 상대 레이팅 ${opponent.colosseumRating}`,
    `아군 전투력 ${myPower.toLocaleString()} vs 상대 전투력 ${enemyPower.toLocaleString()}`,
  ]

  if (win) {
    state.colosseum.wins += 1
    state.colosseum.rating += 32
    opponent.colosseumRating = Math.max(800, opponent.colosseumRating - 18)
    state.colosseum.coins += tier.coinReward
    state.gems += tier.gemReward
    log.push(`★ 승리! +${tier.gemReward} 보석, +${tier.coinReward} 코인 (내 레이팅 ${state.colosseum.rating})`)

    if (
      state.colosseum.tierIndex < COLOSSEUM_TIERS.length - 1 &&
      state.colosseum.wins % 3 === 0
    ) {
      state.colosseum.tierIndex += 1
      const nextTier = COLOSSEUM_TIERS[state.colosseum.tierIndex]
      log.push(`▲ 승급! [${nextTier.name}] 달성 (전 헌터 공격력 +${nextTier.atkBuffPct}%)`)
    }
    state.colosseum.lastLog = log
    return { ok: true, message: `${opponent.name} 촌장에게 승리! (+${tier.gemReward} 보석)` }
  } else {
    state.colosseum.losses += 1
    state.colosseum.rating = Math.max(800, state.colosseum.rating - 15)
    opponent.colosseumRating += 20
    state.colosseum.coins += Math.floor(tier.coinReward * 0.3)
    log.push(`✕ 패배... 참가 보상 +${Math.floor(tier.coinReward * 0.3)} 코인`)
    state.colosseum.lastLog = log
    return { ok: false, message: `${opponent.name} 촌장에게 패배했습니다.` }
  }
}

export function isQuestCompleted(state: GameState, questId: string): boolean {
  switch (questId) {
    case 'q_recruit_4':
      return state.hunters.length >= 4
    case 'q_kill_30':
      return state.stats.totalKills >= 30
    case 'q_craft_5':
      return state.stats.itemsCrafted >= 5
    case 'q_townhall_3':
      return state.buildings.town_hall.level >= 3
    case 'q_boss_1':
      return state.stats.bossesSlain >= 1
    case 'q_enhance_10':
      return state.stats.enhancementsSucceeded >= 10
    case 'q_diff_normal':
      return state.highestDifficultyUnlocked >= 1
    case 'q_dungeon_10':
      return state.dungeon.highestFloor >= 10
    case 'q_reincarnate_1':
      return state.stats.reincarnationsDone >= 1
    case 'q_diff_torment':
      return state.highestDifficultyUnlocked >= 4
    default:
      return false
  }
}

export function claimQuestAction(state: GameState, questId: string): ActionResult {
  if (state.questsClaimed[questId]) return { ok: false, message: '이미 보상을 수령했습니다.' }
  const q = MAIN_QUESTS.find((x) => x.id === questId)
  if (!q) return { ok: false, message: '퀘스트를 찾을 수 없습니다.' }
  if (!isQuestCompleted(state, questId)) {
    return { ok: false, message: '아직 퀘스트 조건을 달성하지 못했습니다.' }
  }
  state.questsClaimed[questId] = true
  state.townGold += q.rewardGold
  state.gems += q.rewardGems
  if (q.rewardStones) state.enhanceStones += q.rewardStones
  if (q.rewardScroll) {
    state.scrolls[q.rewardScroll.type] += q.rewardScroll.count
  }
  return { ok: true, message: `[${q.title}] 보상 수령 완료!` }
}

export function claimRepeatableBounty(state: GameState): ActionResult {
  const claimed = state.repeatableClaimCount['hunt_50'] ?? 0
  const needed = (claimed + 1) * 50
  if (state.stats.totalKills < needed) {
    return { ok: false, message: `몬스터 ${needed - state.stats.totalKills}마리 더 처치하세요!` }
  }
  state.repeatableClaimCount['hunt_50'] = claimed + 1
  state.gems += 45
  state.scrolls.advanced += 1
  state.enhanceStones += 5
  state.bossHornFragments += 3
  if (state.bossHornFragments >= 10) {
    state.bossHornFragments -= 10
    state.bossHorns += 1
  }
  return { ok: true, message: '솔로 현상금 수령! (+45 보석, 고급 초대장 1, 강화석 5, 보스 뿔 조각 3)' }
}

export function sandboxAction(
  state: GameState,
  kind:
    | 'gold'
    | 'gems'
    | 'materials'
    | 'scrolls'
    | 'legendary_hunter'
    | 'heal_all'
    | 'level_up_all'
    | 'boss_horn'
    | 'souls_paragon'
    | 'unlock_torment'
    | 'spawn_gunner'
    | 'spawn_dark_knight'
    | 'endgame_pack'
): ActionResult {
  const diff = DIFFICULTIES[state.difficultyIndex]
  switch (kind) {
    case 'gold':
      state.townGold += Math.round(50000 * diff.goldScale)
      return { ok: true, message: '마을 골드 대량 지급 완료!' }
    case 'gems':
      state.gems += 1000
      state.enhanceStones += 100
      state.blessingStones += 20
      state.traitPotions += 10
      return { ok: true, message: '보석 1,000 + 강화석 100 + 축복석 20 + 성격비약 10 지급!' }
    case 'materials':
      for (const m of diff.materials) {
        state.materials[m.id] = (state.materials[m.id] ?? 0) + 50
      }
      return { ok: true, message: `[${diff.name}] 티어 전 재료 50개씩 지급!` }
    case 'scrolls':
      state.scrolls.advanced += 5
      state.scrolls.arcane += 5
      state.scrolls.legendary += 3
      return { ok: true, message: '초대장 패키지 지급 완료!' }
    case 'legendary_hunter': {
      const usedNames = new Set(state.hunters.map((h) => h.name))
      const leg = createHunter('legendary', { forceLegendary: true, usedNames })
      const slot = getWaitingSlotPos(0)
      state.waitingHunters.unshift({
        id: nextUid('wait'),
        hunter: leg,
        arrivedAt: state.stats.playTimeSeconds,
        expiresAt: state.stats.playTimeSeconds + 999,
        x: ENTRANCE_GATE.spawnX + 60,
        y: ENTRANCE_GATE.spawnY + 35,
        targetX: slot.x,
        targetY: slot.y,
        status: 'walking_in',
        animPhase: 0,
        facing: 'right',
      })
      return { ok: true, message: `올보라 레전더리 헌터 [${leg.name}]이(가) 헌터 대기소로 걸어오고 있습니다!` }
    }
    case 'spawn_gunner': {
      const usedNames = new Set(state.hunters.map((h) => h.name))
      const leg = createHunter('legendary', { forcedClass: 'gunner', forceLegendary: true, usedNames })
      const slot = getWaitingSlotPos(0)
      state.waitingHunters.unshift({
        id: nextUid('wait'),
        hunter: leg,
        arrivedAt: state.stats.playTimeSeconds,
        expiresAt: state.stats.playTimeSeconds + 999,
        x: ENTRANCE_GATE.spawnX + 60,
        y: ENTRANCE_GATE.spawnY + 35,
        targetX: slot.x,
        targetY: slot.y,
        status: 'walking_in',
        animPhase: 0,
        facing: 'right',
      })
      return { ok: true, message: `올보라 레전더리 거너 [${leg.name}]이(가) 헌터 대기소로 걸어오고 있습니다!` }
    }
    case 'spawn_dark_knight': {
      const usedNames = new Set(state.hunters.map((h) => h.name))
      const leg = createHunter('legendary', { forcedClass: 'dark_knight', forceLegendary: true, usedNames })
      const slot = getWaitingSlotPos(0)
      state.waitingHunters.unshift({
        id: nextUid('wait'),
        hunter: leg,
        arrivedAt: state.stats.playTimeSeconds,
        expiresAt: state.stats.playTimeSeconds + 999,
        x: ENTRANCE_GATE.spawnX + 60,
        y: ENTRANCE_GATE.spawnY + 35,
        targetX: slot.x,
        targetY: slot.y,
        status: 'walking_in',
        animPhase: 0,
        facing: 'right',
      })
      return { ok: true, message: `올보라 레전더리 다크나이트 [${leg.name}]이(가) 헌터 대기소로 걸어오고 있습니다!` }
    }
    case 'heal_all':
      for (const h of state.hunters) {
        h.hp = h.maxHp
        h.satiety = 100
        h.mood = 100
        h.stamina = 100
        if (h.aiState === 'dead') h.aiState = 'idle_town'
      }
      return { ok: true, message: '모든 헌터 상태 완전 회복!' }
    case 'level_up_all':
      for (const h of state.hunters) {
        const maxLv = getMaxHunterLevel(h.reincarnations)
        h.level = Math.min(maxLv, h.level + 25)
        h.xp = 0
        h.xpToNext = getXpToNext(h.level, h.reincarnations)
        const s = computeHunterStats(h, state)
        h.maxHp = s.maxHp
        h.hp = s.maxHp
      }
      return { ok: true, message: '모든 헌터 레벨 +25 상승!' }
    case 'boss_horn':
      state.bossHorns += 3
      return { ok: true, message: '보스 뿔피리 +3 지급!' }
    case 'souls_paragon':
      state.darkSouls += 500
      state.paragonSeals += 25
      return { ok: true, message: '어둠의 영혼 +500 & 파라곤 인장 +25 지급!' }
    case 'unlock_torment':
      state.highestDifficultyUnlocked = Math.max(state.highestDifficultyUnlocked, 4)
      state.buildings.town_hall.level = Math.max(state.buildings.town_hall.level, 9)
      return { ok: true, message: '고행 난이도 & 타운홀 Lv.9 해금 완료! [사냥/보스]에서 고행으로 이동하면 5대 사냥터가 열립니다!' }
    case 'endgame_pack':
      state.phoenixFeathers += 120
      state.sacredStones += 30
      state.shiningSacredStones += 10
      state.chaosSouls += 250
      state.awakeningStones += 12
      state.engraveStones += 12
      state.techBooks += 50
      state.shinyEggs += 10
      state.petGrowthStones += 30
      state.ranch.soulCrystals += 150
      state.outpost.tokens += 120
      state.colosseum.coins += 400
      state.runeInventory.atk += 3
      state.runeInventory.crit += 3
      state.runeInventory.dmg_red += 3
      state.runeInventory.boss += 3
      return { ok: true, message: 'v2.0 엔드게임 종합 패키지 지급 완료! (깃털·신성돌·혼돈영혼·각성석·각인석·알·룬·토큰)' }
  }
}
