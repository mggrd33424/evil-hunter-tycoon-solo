import { DIFFICULTIES, EQUIP_SLOTS } from '../data/combat'
import {
  CASTLE_CREATURES,
  IMPROVEMENT_META,
  RIDING_GEAR_SET_META,
  RIDING_GEAR_SLOT_NAMES,
  RIDING_PET_NAMES,
  RIDING_PET_ROLES,
  RUNE_LIST,
  RUNE_META,
  UNIQUE_BLUEPRINTS,
  getTodayEvent,
} from '../data/endgame'
import { HUNTER_CLASSES } from '../data/hunters'
import type {
  DemonCastleCreature,
  EquipSlot,
  EquipmentImprovement,
  EquipmentItem,
  GameState,
  RidingGearItem,
  RidingGearSet,
  RidingGearSlot,
  RidingPetRole,
  RidingPetTier,
  RuneType,
  StatGrade,
  StatGrades,
  TownBuffBuildings,
} from '../types/game'
import type { ActionResult } from './actions'
import {
  calculateHunterRank,
  computeHunterStats,
  craftEquipment,
  nextUid,
} from './hunterFactory'

// ---------------------------------------------------------------------------
// 1. Town 4 Buff Buildings, Bounties, Wandering Merchant
// ---------------------------------------------------------------------------
export function upgradeTownBuffAction(
  state: GameState,
  key: keyof TownBuffBuildings
): ActionResult {
  const cur = state.townBuffs[key] ?? 0
  if (cur >= 20) return { ok: false, message: '이미 최대 레벨(Lv.20)입니다.' }
  const goldCost = Math.floor(600 * Math.pow(1.48, cur))
  const featherCost = 2 + Math.floor(cur * 1.4)
  if (state.townGold < goldCost) {
    return { ok: false, message: `골드 부족 (필요: ${goldCost.toLocaleString()}G)` }
  }
  if (state.phoenixFeathers < featherCost) {
    return { ok: false, message: `피닉스의 깃털 부족 (${state.phoenixFeathers}/${featherCost} · 지하 던전/어금니 획득)` }
  }
  state.townGold -= goldCost
  state.phoenixFeathers -= featherCost
  state.townBuffs[key] = cur + 1
  return { ok: true, message: `마을 버프 건물 Lv.${cur + 1} 강화 완료!` }
}

export function claimBountyAction(state: GameState, bountyId: string): ActionResult {
  const b = state.bounties.find((x) => x.id === bountyId)
  if (!b) return { ok: false, message: '의뢰를 찾을 수 없습니다.' }
  const progress = state.stats.totalKills - b.startKills
  if (progress < b.targetKills) {
    return { ok: false, message: `처치 수 부족 (${progress}/${b.targetKills})` }
  }
  const diffScale = DIFFICULTIES[state.difficultyIndex]?.goldScale ?? 1
  const gold = Math.round(b.rewardGold * diffScale)
  state.townGold += gold
  state.gems += b.rewardGems
  state.phoenixFeathers += b.rewardFeathers
  b.claimedCount += 1
  b.startKills = state.stats.totalKills
  return {
    ok: true,
    message: `[${b.title}] 완료! +${gold.toLocaleString()}G, +${b.rewardGems} 보석, +${b.rewardFeathers} 피닉스 깃털`,
  }
}

export const MERCHANT_OFFERS = [
  { id: 'm_books', name: '비법서 묶음 (x5)', costGold: 1800, desc: '스킬/전직/각성 핵심 재화' },
  { id: 'm_awaken', name: '각성석 (x1)', costGold: 4500, desc: '헌터 잠재력 1단계 승급 (→울티메이트)' },
  { id: 'm_sacred', name: '신성의 돌 (x3)', costGold: 3200, desc: '장비 신성 강화 (+1~+4) 재료' },
  { id: 'm_shining', name: '빛나는 신성의 돌 (x1)', costGold: 7500, desc: '장비 5신성 강화 전용 재료' },
  { id: 'm_engrave', name: '슬롯 각인석 (x1)', costGold: 5500, desc: '헌터 장비 슬롯 +7% 영구 각인' },
  { id: 'm_egg', name: '반짝이는 알 (x2)', costGold: 4200, desc: '목장 탈것 펫 2회 소환' },
]

export function merchantBuyOfferAction(state: GameState, offerId: string): ActionResult {
  if (state.merchant.lastRefreshDay !== state.dayCount) {
    state.merchant.lastRefreshDay = state.dayCount
    state.merchant.boughtToday = {}
  }
  if (state.merchant.boughtToday[offerId]) {
    return { ok: false, message: `오늘(DAY ${state.dayCount}) 이미 구매한 품목입니다. 다음 날 갱신됩니다!` }
  }
  const offer = MERCHANT_OFFERS.find((o) => o.id === offerId)
  if (!offer) return { ok: false, message: '품목을 찾을 수 없습니다.' }
  const diffScale = Math.max(1, Math.pow(1.45, state.difficultyIndex))
  const price = Math.round(offer.costGold * diffScale)
  if (state.townGold < price) {
    return { ok: false, message: `골드가 부족합니다 (필요: ${price.toLocaleString()}G)` }
  }
  state.townGold -= price
  state.merchant.boughtToday[offerId] = true

  if (offerId === 'm_books') state.techBooks += 5
  else if (offerId === 'm_awaken') state.awakeningStones += 1
  else if (offerId === 'm_sacred') state.sacredStones += 3
  else if (offerId === 'm_shining') state.shiningSacredStones += 1
  else if (offerId === 'm_engrave') state.engraveStones += 1
  else if (offerId === 'm_egg') state.shinyEggs += 2

  return { ok: true, message: `떠돌이 상인에게 [${offer.name}] 구매 완료!` }
}

export function merchantSellOldMaterialsAction(state: GameState): ActionResult {
  let soldCount = 0
  let totalGold = 0
  for (const [matId, qty] of Object.entries(state.materials)) {
    if (qty <= 15) continue
    // Sell excess materials above 15 for high merchant payout!
    const sellQty = qty - 15
    const tierMatch = matId.match(/mat_(\d+)_/)
    const tierIdx = tierMatch ? Number(tierMatch[1]) : 0
    if (tierIdx >= state.difficultyIndex && qty <= 40) continue
    const unit = Math.round(28 * Math.pow(2.1, tierIdx))
    state.materials[matId] = qty - sellQty
    soldCount += sellQty
    totalGold += sellQty * unit
  }
  if (soldCount === 0) {
    return { ok: false, message: '처분할 잉여 재료(하위 티어 15개 초과분)가 없습니다.' }
  }
  state.townGold += totalGold
  state.stats.totalGoldEarned += totalGold
  return { ok: true, message: `잉여 재료 ${soldCount}개를 떠돌이 상인에게 매각 (+${totalGold.toLocaleString()}G)!` }
}

// ---------------------------------------------------------------------------
// 2. Awakening Stone -> Ultimate Rank
// ---------------------------------------------------------------------------
const NEXT_GRADE: Record<StatGrade, StatGrade | null> = {
  normal: 'blue',
  blue: 'orange',
  orange: 'purple',
  purple: null,
}

export function awakenHunterStatAction(
  state: GameState,
  hunterId: string,
  statKey: keyof StatGrades
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  if ((hunter.awakeningCount ?? 0) >= 4) {
    return { ok: false, message: '헌터당 각성석은 최대 4회까지 사용할 수 있습니다.' }
  }
  const next = NEXT_GRADE[hunter.grades[statKey]]
  if (!next) return { ok: false, message: '이미 최고 등급(보라)입니다!' }
  if (state.awakeningStones < 1) {
    return { ok: false, message: '각성석이 부족합니다 (떠돌이 상인·다크월드·전초기지에서 획득).' }
  }

  state.awakeningStones -= 1
  hunter.grades[statKey] = next
  hunter.awakeningCount = (hunter.awakeningCount ?? 0) + 1
  const { rank } = calculateHunterRank(hunter.grades)
  hunter.rank = rank

  return {
    ok: true,
    message: `${hunter.name} 잠재력 각성 성공! (${hunter.awakeningCount}/4회 · 현재 등급: ${rank.toUpperCase()})`,
  }
}

// ---------------------------------------------------------------------------
// 3. Deep Equipment: Sacred Enhance (+5), Improvement, Slot Engraving, Runes,
//    Chaos Cube Inheritance, Unique & Special Weapon Crafting
// ---------------------------------------------------------------------------
export function hasSwindlerInTown(state: GameState): boolean {
  return state.hunters.some((h) => h.traitId === 'swindler')
}

export function sacredEnhanceItemAction(state: GameState, itemId: string): ActionResult {
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (!item) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  const cur = item.sacredLevel ?? 0
  if (cur >= 5) return { ok: false, message: '이미 최고 5신성 강화 완료!' }

  const isFifth = cur === 4
  if (isFifth) {
    if (state.shiningSacredStones < 1) {
      return { ok: false, message: '5신성 강화에는 [빛나는 신성의 돌] 1개가 필요합니다!' }
    }
  } else if (state.sacredStones < 1 + cur) {
    return { ok: false, message: `신성의 돌 부족 (${state.sacredStones}/${1 + cur})` }
  }

  const goldCost = Math.round(1200 * Math.pow(2.1, cur))
  if (state.townGold < goldCost) {
    return { ok: false, message: `골드 부족 (${goldCost.toLocaleString()}G)` }
  }

  state.townGold -= goldCost
  if (isFifth) state.shiningSacredStones -= 1
  else state.sacredStones -= 1 + cur

  const dayEv = getTodayEvent(state.dayCount)
  const swindlerBonus = hasSwindlerInTown(state) ? 0.05 : 0
  const baseRate = isFifth ? 0.42 : 0.78 - cur * 0.1
  const rate = Math.min(0.95, baseRate + dayEv.enhanceBonus + swindlerBonus)

  if (Math.random() <= rate) {
    item.sacredLevel = cur + 1
    return {
      ok: true,
      message: `★ 신성 강화 대성공! ${item.name} [${item.sacredLevel}신성]`,
    }
  }
  return { ok: false, message: `신성 강화 실패... (${cur}신성 유지, 확률 ${Math.round(rate * 100)}%)` }
}

export function rollEquipmentImprovementAction(
  state: GameState,
  itemId: string,
  target: EquipmentImprovement
): ActionResult {
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (!item) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  const dayEv = getTodayEvent(state.dayCount)
  const cost = Math.round(800 * Math.pow(1.4, item.tierIndex) * dayEv.improveDiscount)
  if (state.townGold < cost) return { ok: false, message: `개량 비용 부족 (${cost.toLocaleString()}G)` }
  state.townGold -= cost
  item.improvement = target
  return { ok: true, message: `${item.name}에 [${IMPROVEMENT_META[target].name}] 개량 완료!` }
}

export function engraveHunterSlotAction(
  state: GameState,
  hunterId: string,
  slot: EquipSlot
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  if (!hunter) return { ok: false, message: '헌터를 찾을 수 없습니다.' }
  if (hunter.slotEngravings?.[slot]) return { ok: false, message: '이미 각인된 슬롯입니다.' }
  if (state.engraveStones < 1) {
    return { ok: false, message: '슬롯 각인석이 부족합니다 (떠돌이 상인·사랑니·전초기지 획득).' }
  }
  state.engraveStones -= 1
  if (!hunter.slotEngravings) hunter.slotEngravings = {}
  hunter.slotEngravings[slot] = true
  return { ok: true, message: `${hunter.name}의 [${EQUIP_SLOTS[slot].name}] 슬롯 영구 각인 완료 (+7%)!` }
}

export function socketRuneAction(
  state: GameState,
  itemId: string,
  rune: RuneType
): ActionResult {
  const item = state.equipmentInventory.find((e) => e.id === itemId)
  if (!item) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  if ((state.runeInventory[rune] ?? 0) < 1) {
    return { ok: false, message: `${RUNE_META[rune].name}이 부족합니다 (마왕성 앞뜰·사천왕 획득).` }
  }
  // Return old rune if present
  if (item.rune) {
    state.runeInventory[item.rune] = (state.runeInventory[item.rune] ?? 0) + 1
  }
  state.runeInventory[rune] -= 1
  item.rune = rune
  return { ok: true, message: `${item.name}에 [${RUNE_META[rune].name}] 장착 완료!` }
}

export function inheritEquipmentChaosCubeAction(
  state: GameState,
  donorId: string,
  targetId: string
): ActionResult {
  if (donorId === targetId) return { ok: false, message: '서로 다른 장비를 선택하세요.' }
  const donor = state.equipmentInventory.find((e) => e.id === donorId)
  const target = state.equipmentInventory.find((e) => e.id === targetId)
  if (!donor || !target) return { ok: false, message: '장비를 찾을 수 없습니다.' }
  if (donor.isUnique || target.isUnique) {
    return { ok: false, message: '유니크 장비는 계승할 수 없습니다 (원본 규칙).' }
  }
  if (donor.slot !== target.slot) {
    return { ok: false, message: '같은 부위의 장비끼리만 계승할 수 있습니다.' }
  }
  if (donor.equippedBy) {
    return { ok: false, message: '재료(원본) 장비의 장착을 먼저 해제하세요.' }
  }
  if (state.chaosSouls < 35) {
    return { ok: false, message: `혼돈의 영혼 35개가 필요합니다 (보유: ${state.chaosSouls}).` }
  }

  state.chaosSouls -= 35
  target.rarity = donor.rarity
  target.bonuses = donor.bonuses.map((b) => ({ ...b }))
  if (donor.rune) target.rune = donor.rune
  if (donor.sacredLevel && donor.sacredLevel > (target.sacredLevel ?? 0)) {
    target.sacredLevel = donor.sacredLevel
  }
  if (donor.improvement && donor.improvement !== 'none') {
    target.improvement = donor.improvement
  }
  state.equipmentInventory = state.equipmentInventory.filter((e) => e.id !== donor.id)
  return {
    ok: true,
    message: `★ 카오스 큐브 계승 완료! [${donor.name}]의 등급·옵션·룬·신성이 [${target.name}]에 계승되었습니다!`,
  }
}

export function craftUniqueOrSpecialAction(state: GameState, blueprintId: string): ActionResult {
  const bp = UNIQUE_BLUEPRINTS.find((b) => b.id === blueprintId)
  if (!bp) return { ok: false, message: '도면을 찾을 수 없습니다.' }
  if (state.townGold < bp.costGold) return { ok: false, message: `골드 부족 (${bp.costGold.toLocaleString()}G)` }
  if (state.chaosSouls < bp.costChaosSouls) return { ok: false, message: `혼돈의 영혼 부족 (${state.chaosSouls}/${bp.costChaosSouls})` }
  if (state.phoenixFeathers < bp.costFeathers) return { ok: false, message: `피닉스 깃털 부족 (${state.phoenixFeathers}/${bp.costFeathers})` }
  if (bp.costColosseumCoins && state.colosseum.coins < bp.costColosseumCoins) {
    return { ok: false, message: `콜로세움 코인 부족 (${state.colosseum.coins}/${bp.costColosseumCoins})` }
  }

  state.townGold -= bp.costGold
  state.chaosSouls -= bp.costChaosSouls
  state.phoenixFeathers -= bp.costFeathers
  if (bp.costColosseumCoins) state.colosseum.coins -= bp.costColosseumCoins

  const tierIdx = Math.max(bp.minTier, state.difficultyIndex)
  const item = craftEquipment(
    bp.slot,
    tierIdx,
    Math.max(8, state.buildings.forge.level),
    bp.allowedClass === 'all' ? undefined : bp.allowedClass,
    'heroic'
  )
  item.name = bp.name
  item.isUnique = bp.isUnique
  item.uniqueId = bp.isUnique ? bp.id : undefined
  item.specialWeaponId = bp.specialWeapon ? bp.id : undefined
  item.rarity = 'ancient'
  item.baseAtk = Math.round(item.baseAtk * 1.28)
  item.baseDef = Math.round(item.baseDef * 1.25)
  item.baseHp = Math.round(item.baseHp * 1.32)

  state.equipmentInventory.unshift(item)
  state.stats.itemsCrafted += 1
  return { ok: true, message: `★ [${bp.name}] 제작 대성공! 대장간 보관함을 확인하세요!` }
}

// ---------------------------------------------------------------------------
// 4. Demon Castle (마왕성: 앞뜰 + 사천왕 어금니/사랑니 + 크리처 4종)
// ---------------------------------------------------------------------------
export function unlockOrUpgradeCreatureAction(
  state: GameState,
  creatureId: DemonCastleCreature['id']
): ActionResult {
  const c = state.demonCastle.creatures[creatureId]
  const meta = CASTLE_CREATURES[creatureId]
  if (!c.unlocked) {
    if (state.gems < meta.unlockGems) {
      return { ok: false, message: `보석 ${meta.unlockGems}개가 필요합니다.` }
    }
    state.gems -= meta.unlockGems
    c.unlocked = true
    c.level = 1
    return { ok: true, message: `마왕성 크리처 [${meta.name}] 해금 완료!` }
  }
  if (c.level >= 20) return { ok: false, message: '이미 최대 레벨(Lv.20)입니다.' }
  const featherCost = 4 + c.level * 2
  const goldCost = Math.round(1200 * Math.pow(1.42, c.level))
  if (state.phoenixFeathers < featherCost || state.townGold < goldCost) {
    return { ok: false, message: `비용 부족 (깃털 ${featherCost}, ${goldCost.toLocaleString()}G)` }
  }
  state.phoenixFeathers -= featherCost
  state.townGold -= goldCost
  c.level += 1
  return { ok: true, message: `[${meta.name}] Lv.${c.level} 성장 완료!` }
}

function getCastlePowerMultiplier(state: GameState): { atkMult: number; rewardMult: number } {
  const c = state.demonCastle.creatures
  const atkBonus = (c.hellhound.unlocked ? c.hellhound.level * 0.08 : 0) + (c.gargoyle.unlocked ? c.gargoyle.level * 0.06 : 0)
  const rewBonus = (c.lich_pet.unlocked ? c.lich_pet.level * 0.06 : 0)
  const dayMult = getTodayEvent(state.dayCount).castleRewardMult
  return { atkMult: 1 + atkBonus, rewardMult: (1 + rewBonus) * dayMult }
}

export function runFrontYardStageAction(state: GameState, targetStage: number): ActionResult {
  const stage = Math.max(1, Math.min(130, targetStage))
  const party = [...state.hunters]
    .sort((a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower)
    .slice(0, 5)
  if (party.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const { atkMult, rewardMult } = getCastlePowerMultiplier(state)
  const myPower = party.reduce((s, h) => s + computeHunterStats(h, state).combatPower, 0) * atkMult
  const reqPower = Math.round(1200 * Math.pow(1.13, stage - 1))

  if (myPower * (0.92 + Math.random() * 0.18) >= reqPower) {
    const first = stage > state.demonCastle.frontYardStage
    if (first) state.demonCastle.frontYardStage = stage
    const feathers = Math.round((3 + stage * 0.35) * rewardMult)
    const chaos = Math.round((2 + stage * 0.28) * rewardMult)
    state.phoenixFeathers += feathers
    state.chaosSouls += chaos

    let bonusMsg = ''
    // Key authentic Front Yard clear milestones (60, 70, 90, 100) + 101+ Skill Rune drops!
    for (const ms of [60, 70, 90, 100]) {
      if (stage >= ms && !state.demonCastle.frontYardMilestonesClaimed.includes(ms)) {
        state.demonCastle.frontYardMilestonesClaimed.push(ms)
        if (ms === 60) {
          state.scrolls.legendary += 1
          bonusMsg += ' [60단계 돌파: 전설 초대장 +1!]'
        } else if (ms === 70) {
          state.awakeningStones += 2
          bonusMsg += ' [70단계 돌파: 각성석 +2!]'
        } else if (ms === 90) {
          state.shiningSacredStones += 2
          bonusMsg += ' [90단계 돌파: 빛나는 신성의 돌 +2!]'
        } else if (ms === 100) {
          state.shinyEggs += 3
          bonusMsg += ' [100단계 돌파: 반짝이는 알 +3!]'
        }
      }
    }

    if (stage >= 20 || stage >= 101) {
      const runeChance = stage >= 101 ? 0.85 : 0.32
      if (Math.random() < runeChance) {
        const droppedRune = RUNE_LIST[Math.floor(Math.random() * RUNE_LIST.length)]
        state.runeInventory[droppedRune] = (state.runeInventory[droppedRune] ?? 0) + 1
        bonusMsg += ` +[${RUNE_META[droppedRune].name}]`
      }
    }

    const msg = `★ 마왕성 앞뜰 ${stage}단계 클리어! 깃털 +${feathers}, 혼돈영혼 +${chaos}${bonusMsg}`
    state.demonCastle.lastLog.unshift(msg)
    if (state.demonCastle.lastLog.length > 8) state.demonCastle.lastLog.length = 8
    return { ok: true, message: msg }
  }

  const fail = `✕ 마왕성 앞뜰 ${stage}단계 패배 (내 마왕성 전투력 ${Math.round(myPower).toLocaleString()} / 권장 ${reqPower.toLocaleString()})`
  state.demonCastle.lastLog.unshift(fail)
  if (state.demonCastle.lastLog.length > 8) state.demonCastle.lastLog.length = 8
  return { ok: false, message: fail }
}

export function runFourKingsAction(state: GameState, boss: 'molar' | 'wisdom'): ActionResult {
  const isMolar = boss === 'molar'
  const stage = isMolar ? state.demonCastle.molarStage : state.demonCastle.wisdomStage
  const party = [...state.hunters]
    .sort((a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower)
    .slice(0, 5)
  if (party.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const { atkMult, rewardMult } = getCastlePowerMultiplier(state)
  const myPower = party.reduce((s, h) => s + computeHunterStats(h, state).combatPower, 0) * atkMult
  const reqPower = isMolar
    ? Math.round(2800 * Math.pow(1.48, stage - 1))
    : Math.round(14000 * Math.pow(1.56, stage - 1))

  if (myPower * (0.94 + Math.random() * 0.16) >= reqPower) {
    if (isMolar) {
      const feathers = Math.round((8 + stage * 4) * rewardMult)
      const books = Math.round((2 + stage) * rewardMult)
      state.phoenixFeathers += feathers
      state.techBooks += books
      state.sacredStones += 2
      // Molar signature drop: Belt!
      const belt = craftEquipment(
        'belt',
        Math.min(7, Math.max(state.difficultyIndex, Math.floor(stage / 3))),
        Math.max(5, state.buildings.forge.level),
        undefined,
        stage >= 5 ? 'heroic' : undefined
      )
      state.equipmentInventory.unshift(belt)
      if (state.demonCastle.molarStage < 20) state.demonCastle.molarStage += 1
      const msg = `★ 사천왕 [어금니 ${stage}단계] 토벌! [${belt.name}] + 깃털 ${feathers} + 신성돌 2 + 비법서 ${books}`
      state.demonCastle.lastLog.unshift(msg)
      return { ok: true, message: msg }
    } else {
      const chaos = Math.round((16 + stage * 8) * rewardMult)
      state.chaosSouls += chaos
      state.shiningSacredStones += 1
      state.paragonSeals += 1 + Math.floor(stage / 4)
      if (Math.random() < 0.45) state.engraveStones += 1
      const rune = RUNE_LIST[Math.floor(Math.random() * RUNE_LIST.length)]
      state.runeInventory[rune] = (state.runeInventory[rune] ?? 0) + 1
      if (state.demonCastle.wisdomStage < 20) state.demonCastle.wisdomStage += 1
      const msg = `★ 사천왕 [사랑니 ${stage}단계] 토벌! 혼돈영혼 +${chaos}, 빛나는 신성돌 +1, 파라곤 인장, [${RUNE_META[rune].name}]!`
      state.demonCastle.lastLog.unshift(msg)
      return { ok: true, message: msg }
    }
  }

  const name = isMolar ? `어금니 ${stage}단계` : `사랑니 ${stage}단계`
  const fail = `✕ 사천왕 [${name}] 공략 실패 (권장 마왕성 전투력 ${reqPower.toLocaleString()})`
  state.demonCastle.lastLog.unshift(fail)
  return { ok: false, message: fail }
}

// ---------------------------------------------------------------------------
// 5. Dark World Expedition (다크월드 탐험)
// ---------------------------------------------------------------------------
export function startDarkWorldExpeditionAction(
  state: GameState,
  tier: 'short' | 'standard' | 'long'
): ActionResult {
  if (state.darkWorld.activeExpeditions.length >= 2) {
    return { ok: false, message: '동시에 최대 2개의 다크월드 탐험대만 파견할 수 있습니다.' }
  }
  const durationSec = tier === 'short' ? 30 : tier === 'standard' ? 90 : 180
  const ids = state.hunters.slice(0, 4).map((h) => h.id)
  state.darkWorld.activeExpeditions.push({
    id: nextUid('exp'),
    tier,
    hunterIds: ids,
    durationSec,
    elapsedSec: 0,
    completed: false,
  })
  return { ok: true, message: `다크월드 탐험대 출발! (${durationSec}초 후 보상 수령 가능)` }
}

export function tickDarkWorldExpeditions(state: GameState, dt: number) {
  for (const exp of state.darkWorld.activeExpeditions) {
    if (exp.completed) continue
    exp.elapsedSec += dt
    if (exp.elapsedSec >= exp.durationSec) {
      exp.elapsedSec = exp.durationSec
      exp.completed = true
    }
  }
}

export function claimDarkWorldExpeditionAction(state: GameState, expId: string): ActionResult {
  const idx = state.darkWorld.activeExpeditions.findIndex((e) => e.id === expId)
  if (idx === -1) return { ok: false, message: '탐험을 찾을 수 없습니다.' }
  const exp = state.darkWorld.activeExpeditions[idx]
  if (!exp.completed) return { ok: false, message: '아직 탐험 진행 중입니다!' }

  state.darkWorld.activeExpeditions.splice(idx, 1)
  state.darkWorld.totalCompleted += 1
  const mult = exp.tier === 'short' ? 1 : exp.tier === 'standard' ? 2.6 : 5.2
  const diffScale = 1 + state.difficultyIndex * 0.45

  const sacred = Math.max(1, Math.round(1.5 * mult))
  const books = Math.max(2, Math.round(3 * mult))
  const souls = Math.round(10 * mult * diffScale)
  const petStones = Math.max(1, Math.round(1.2 * mult))
  const gotAwaken = exp.tier === 'long' || Math.random() < 0.25 * mult

  state.sacredStones += sacred
  state.techBooks += books
  state.darkSouls += souls
  state.petGrowthStones += petStones
  if (gotAwaken) state.awakeningStones += 1

  const msg = `★ 다크월드 탐험 완료! 신성돌 +${sacred}, 비법서 +${books}, 어둠의 영혼 +${souls}, 펫 성장석 +${petStones}${gotAwaken ? ', 각성석 +1!' : ''}`
  state.darkWorld.lastLog.unshift(msg)
  if (state.darkWorld.lastLog.length > 8) state.darkWorld.lastLog.length = 8
  return { ok: true, message: msg }
}

// ---------------------------------------------------------------------------
// 6. Ranch (목장 · 탈것 펫) & Corrupted Ranch 30F (타락한 목장)
// ---------------------------------------------------------------------------
export function summonRidingPetAction(state: GameState, useGems: boolean): ActionResult {
  if (useGems) {
    if (state.gems < 50) return { ok: false, message: '보석 50개가 필요합니다.' }
    state.gems -= 50
  } else {
    if (state.shinyEggs < 1) return { ok: false, message: '반짝이는 알이 부족합니다.' }
    state.shinyEggs -= 1
  }

  const r = Math.random()
  const tier: RidingPetTier = r < 0.08 ? 'S' : r < 0.38 ? 'A' : 'B'
  const roles: RidingPetRole[] = ['dealer', 'tank', 'farmer']
  const role = roles[Math.floor(Math.random() * roles.length)]
  const names = RIDING_PET_NAMES[tier]
  const name = names[Math.floor(Math.random() * names.length)]

  state.ranch.pets.unshift({
    id: nextUid('pet'),
    name,
    tier,
    role,
    stars: 1,
    traitLevel: 1,
    gear: {},
  })
  return {
    ok: true,
    message: `★ [${tier}등급] 탈것 펫 [${name}] (${RIDING_PET_ROLES[role].name}) 소환!`,
  }
}

export function growRidingPetAction(state: GameState, petId: string): ActionResult {
  const pet = state.ranch.pets.find((p) => p.id === petId)
  if (!pet) return { ok: false, message: '펫을 찾을 수 없습니다.' }
  if (pet.stars >= 5) return { ok: false, message: '이미 최대 5성입니다.' }
  const stoneCost = Math.pow(2, pet.stars - 1) // 1, 2, 4, 8 (authentic EHT rule!)
  if (state.petGrowthStones < stoneCost) {
    return { ok: false, message: `펫 성장석 부족 (${state.petGrowthStones}/${stoneCost})` }
  }
  state.petGrowthStones -= stoneCost
  pet.stars += 1
  return { ok: true, message: `[${pet.name}] ${pet.stars}성 승급 완료!` }
}

export function upgradeRidingPetTraitAction(state: GameState, petId: string): ActionResult {
  const pet = state.ranch.pets.find((p) => p.id === petId)
  if (!pet) return { ok: false, message: '펫을 찾을 수 없습니다.' }
  if (pet.traitLevel >= 20) return { ok: false, message: '이미 최대 특성 Lv.20입니다.' }
  const cost = 3 + pet.traitLevel * 2
  if (state.ranch.soulCrystals < cost) {
    return { ok: false, message: `영혼 결정 부족 (${state.ranch.soulCrystals}/${cost} · 불필요한 펫 방생/타락한 목장 획득)` }
  }
  state.ranch.soulCrystals -= cost
  pet.traitLevel += 1
  return { ok: true, message: `[${pet.name}] 특성 Lv.${pet.traitLevel} 강화!` }
}

export function mountRidingPetAction(
  state: GameState,
  hunterId: string,
  petId: string
): ActionResult {
  const hunter = state.hunters.find((h) => h.id === hunterId)
  const pet = state.ranch.pets.find((p) => p.id === petId)
  if (!hunter || !pet) return { ok: false, message: '헌터 또는 펫을 찾을 수 없습니다.' }

  // Dismount previous rider/pet cleanly
  if (pet.mountedByHunterId) {
    const prev = state.hunters.find((h) => h.id === pet.mountedByHunterId)
    if (prev) prev.ridingPetId = undefined
  }
  if (hunter.ridingPetId) {
    const prevPet = state.ranch.pets.find((p) => p.id === hunter.ridingPetId)
    if (prevPet) prevPet.mountedByHunterId = undefined
  }
  hunter.ridingPetId = pet.id
  pet.mountedByHunterId = hunter.id
  return { ok: true, message: `${hunter.name}이(가) [${pet.name}]에 탑승했습니다 (이동속도 +30%)!` }
}

export function releaseRidingPetAction(state: GameState, petId: string): ActionResult {
  const idx = state.ranch.pets.findIndex((p) => p.id === petId)
  if (idx === -1) return { ok: false, message: '펫을 찾을 수 없습니다.' }
  const pet = state.ranch.pets[idx]
  if (pet.mountedByHunterId) return { ok: false, message: '탑승 중인 펫은 해제 후 방생하세요.' }

  // Unequip riding gear safely
  for (const gid of Object.values(pet.gear)) {
    const g = state.ranch.ridingGear.find((x) => x.id === gid)
    if (g) g.equippedByPetId = undefined
  }
  state.ranch.pets.splice(idx, 1)
  const crystals = pet.tier === 'S' ? 28 : pet.tier === 'A' ? 12 : 5
  state.ranch.soulCrystals += crystals
  return { ok: true, message: `[${pet.name}] 방생 완료 (+영혼 결정 ${crystals}개)` }
}

export function runCorruptedRanchAction(state: GameState, stage: number): ActionResult {
  const targetStage = Math.max(1, Math.min(30, stage))
  const party = [...state.hunters]
    .sort((a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower)
    .slice(0, 3)
  if (party.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const myPower = party.reduce((s, h) => s + computeHunterStats(h, state).combatPower, 0)
  const reqPower = Math.round(3200 * Math.pow(1.26, targetStage - 1))

  if (myPower * (0.94 + Math.random() * 0.16) >= reqPower) {
    if (targetStage > state.ranch.corruptedStage) state.ranch.corruptedStage = targetStage
    const crystals = 6 + targetStage * 2
    state.ranch.soulCrystals += crystals
    state.petGrowthStones += 1 + Math.floor(targetStage / 10)

    // Drop Riding Pet Gear (편자/안장/고삐)
    const slots: RidingGearSlot[] = ['horseshoe', 'saddle', 'bridle']
    const sets: RidingGearSet[] = ['steel_charger', 'vile_hunter', 'corrupted_curse', 'sacred_bond']
    const slot = slots[Math.floor(Math.random() * slots.length)]
    const specialSet = sets[Math.floor(Math.random() * sets.length)]
    const tier: RidingPetTier =
      targetStage >= 20 && Math.random() < 0.35
        ? 'S'
        : targetStage >= 8 && Math.random() < 0.55
          ? 'A'
          : 'B'
    const gear: RidingGearItem = {
      id: nextUid('rg'),
      slot,
      tier,
      name: `[${tier}] ${RIDING_GEAR_SET_META[specialSet].name} ${RIDING_GEAR_SLOT_NAMES[slot]}`,
      enhanceLevel: 0,
      specialSet,
    }
    state.ranch.ridingGear.unshift(gear)

    const msg = `★ 타락한 목장 ${targetStage}단계 클리어! [${gear.name}] + 영혼 결정 ${crystals}`
    state.ranch.lastLog.unshift(msg)
    if (state.ranch.lastLog.length > 8) state.ranch.lastLog.length = 8
    return { ok: true, message: msg }
  }

  const fail = `✕ 타락한 목장 ${targetStage}단계 패배 (3인 전투력 ${myPower.toLocaleString()} / 권장 ${reqPower.toLocaleString()})`
  state.ranch.lastLog.unshift(fail)
  return { ok: false, message: fail }
}

export function equipRidingGearAction(
  state: GameState,
  petId: string,
  gearId: string
): ActionResult {
  const pet = state.ranch.pets.find((p) => p.id === petId)
  const gear = state.ranch.ridingGear.find((g) => g.id === gearId)
  if (!pet || !gear) return { ok: false, message: '펫 또는 탈것 장비를 찾을 수 없습니다.' }
  if (gear.equippedByPetId) {
    const prevPet = state.ranch.pets.find((p) => p.id === gear.equippedByPetId)
    if (prevPet && prevPet.gear[gear.slot] === gear.id) delete prevPet.gear[gear.slot]
  }
  const prevGearId = pet.gear[gear.slot]
  if (prevGearId) {
    const pg = state.ranch.ridingGear.find((g) => g.id === prevGearId)
    if (pg) pg.equippedByPetId = undefined
  }
  pet.gear[gear.slot] = gear.id
  gear.equippedByPetId = pet.id
  return { ok: true, message: `[${pet.name}]에게 ${gear.name} 장착!` }
}

// ---------------------------------------------------------------------------
// 7. Outpost (전초기지 — 2라인 타워 디펜스)
// ---------------------------------------------------------------------------
export function upgradeOutpostTowerAction(
  state: GameState,
  tower: 'guardian' | 'ascension' | 'spirit'
): ActionResult {
  const key =
    tower === 'guardian'
      ? 'guardianTowerLvl'
      : tower === 'ascension'
        ? 'ascensionTowerLvl'
        : 'spiritTowerLvl'
  const cur = state.outpost[key]
  if (cur >= 30) return { ok: false, message: '이미 최대 타워 레벨(Lv.30)입니다.' }
  const goldCost = Math.round(1000 * Math.pow(1.32, cur))
  if (state.townGold < goldCost) return { ok: false, message: `골드 부족 (${goldCost.toLocaleString()}G)` }
  state.townGold -= goldCost
  state.outpost[key] = cur + 1
  const spike = cur + 1 === 11 ? ' ★ Lv.11 화력 대폭 급증!' : ''
  return { ok: true, message: `전초기지 타워 Lv.${cur + 1} 강화 완료!${spike}` }
}

export function runOutpostDefenseAction(state: GameState, targetStage: number): ActionResult {
  const stage = Math.max(1, Math.min(20, targetStage))
  const sorted = [...state.hunters].sort(
    (a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower
  )
  const garrison = sorted.slice(0, 4)
  if (garrison.length < 2) return { ok: false, message: '최소 2명의 헌터가 필요합니다 (2라인 방어).' }

  const hunterPower = garrison.reduce((s, h) => s + computeHunterStats(h, state).combatPower, 0)
  // Towers spike hard at Lv.11+ (authentic 2026 Outpost guide!)
  const gLvl = state.outpost.guardianTowerLvl
  const aLvl = state.outpost.ascensionTowerLvl
  const sLvl = state.outpost.spiritTowerLvl
  const towerPower =
    (gLvl >= 11 ? gLvl * 950 : gLvl * 260) +
    (aLvl >= 11 ? aLvl * 820 : aLvl * 220) +
    sLvl * 140
  const totalDefense = hunterPower + towerPower
  const reqPower = Math.round(4500 * Math.pow(1.42, stage - 1))

  if (totalDefense * (0.93 + Math.random() * 0.16) >= reqPower) {
    if (stage > state.outpost.highestStage) state.outpost.highestStage = stage
    const tokens = 8 + stage * 4
    const mem = 3 + stage * 2
    const chaos = 6 + stage * 4
    state.outpost.tokens += tokens
    state.outpost.memoryFragments += mem
    state.outpost.soulsStored = Math.min(500, state.outpost.soulsStored + sLvl * 12)
    state.chaosSouls += chaos
    state.sacredStones += 1 + Math.floor(stage / 5)

    const msg = `★ 전초기지 ${stage}단계 2라인 방어 성공! 토큰 +${tokens}, 기억 파편 +${mem}, 혼돈영혼 +${chaos}`
    state.outpost.lastLog.unshift(msg)
    if (state.outpost.lastLog.length > 8) state.outpost.lastLog.length = 8
    return { ok: true, message: msg }
  }

  const fail = `✕ 전초기지 ${stage}단계 방어선 붕괴 (총 방어력 ${totalDefense.toLocaleString()} / 권장 ${reqPower.toLocaleString()})`
  state.outpost.lastLog.unshift(fail)
  return { ok: false, message: fail }
}

export function buyOutpostShopAction(
  state: GameState,
  itemKey: 'paragon' | 'awaken' | 'shining' | 'engrave' | 'egg'
): ActionResult {
  const prices: Record<typeof itemKey, { cost: number; label: string }> = {
    paragon: { cost: 20, label: '파라곤 인장 x2' },
    awaken: { cost: 35, label: '각성석 x1' },
    shining: { cost: 30, label: '빛나는 신성의 돌 x1' },
    engrave: { cost: 28, label: '슬롯 각인석 x1' },
    egg: { cost: 22, label: '반짝이는 알 x2' },
  }
  const p = prices[itemKey]
  if (state.outpost.tokens < p.cost) {
    return { ok: false, message: `전초기지 토큰 부족 (${state.outpost.tokens}/${p.cost})` }
  }
  state.outpost.tokens -= p.cost
  if (itemKey === 'paragon') state.paragonSeals += 2
  else if (itemKey === 'awaken') state.awakeningStones += 1
  else if (itemKey === 'shining') state.shiningSacredStones += 1
  else if (itemKey === 'engrave') state.engraveStones += 1
  else if (itemKey === 'egg') state.shinyEggs += 2
  return { ok: true, message: `전초기지 교환소에서 [${p.label}] 교환 완료!` }
}
