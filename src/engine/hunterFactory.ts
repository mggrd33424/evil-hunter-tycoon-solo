import {
  BONUS_STAT_META,
  CLASS_WEAPON_NAMES,
  COLOSSEUM_TIERS,
  DIFFICULTIES,
  EQUIP_SLOTS,
  RARITY_META,
} from '../data/combat'
import {
  HAIR_COLORS,
  HUNTER_CLASSES,
  HUNTER_CLASS_LIST,
  HUNTER_NAMES,
  HUNTER_RANK_META,
  HUNTER_TRAITS,
  SCROLL_META,
  SKIN_COLORS,
  STAT_GRADE_META,
  TRAIT_MAP,
  getInfiniteReincBonusPct,
  getMaxHunterLevel,
} from '../data/hunters'
import { WAITING_GATE_POS } from '../data/world'
import type {
  ComputedHunterStats,
  EquipBonusStatValue,
  EquipSlot,
  EquipmentItem,
  GameState,
  Hunter,
  HunterClass,
  HunterRank,
  ItemRarity,
  ScrollType,
  StatGrade,
  StatGrades,
} from '../types/game'

let uidCounter = 1
export function nextUid(prefix: string): string {
  uidCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.floor(Math.random() * 999)}`
}

export function getXpToNext(level: number, reincarnations: number): number {
  const reincMult = 1 + Math.min(5, reincarnations) * 0.45 + Math.max(0, reincarnations - 5) * 0.16
  return Math.floor(45 * Math.pow(level, 1.52) * reincMult)
}

function weightedPick<T extends string>(weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [T, number][]
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  let r = Math.random() * total
  for (const [key, w] of entries) {
    r -= w
    if (r <= 0) return key
  }
  return entries[entries.length - 1][0]
}

export function calculateHunterRank(grades: StatGrades): { rank: HunterRank; points: number } {
  const points =
    STAT_GRADE_META[grades.atk].points +
    STAT_GRADE_META[grades.def].points +
    STAT_GRADE_META[grades.hp].points +
    STAT_GRADE_META[grades.atkSpd].points +
    STAT_GRADE_META[grades.crit].points +
    STAT_GRADE_META[grades.eva].points

  let rank: HunterRank = 'normal'
  if (points >= 15) rank = 'legendary'
  else if (points >= 12) rank = 'heroic'
  else if (points >= 9) rank = 'superior'
  else if (points >= 5) rank = 'rare'
  return { rank, points }
}

export function createHunter(
  scrollType: ScrollType = 'normal',
  options?: { forcedClass?: HunterClass; forceLegendary?: boolean; usedNames?: Set<string> }
): Hunter {
  const hunterClass =
    options?.forcedClass ??
    HUNTER_CLASS_LIST[Math.floor(Math.random() * HUNTER_CLASS_LIST.length)]
  const classDef = HUNTER_CLASSES[hunterClass]
  const weights = SCROLL_META[scrollType].gradeWeights

  const rollGrade = (): StatGrade => {
    if (options?.forceLegendary) {
      return Math.random() < 0.78 ? 'purple' : 'orange'
    }
    return weightedPick(weights)
  }

  const grades: StatGrades = {
    atk: rollGrade(),
    def: rollGrade(),
    hp: rollGrade(),
    atkSpd: rollGrade(),
    crit: rollGrade(),
    eva: rollGrade(),
  }

  if (scrollType === 'legendary') {
    const keys: (keyof StatGrades)[] = ['atk', 'def', 'hp', 'atkSpd', 'crit', 'eva']
    while (calculateHunterRank(grades).points < 13) {
      const k = keys[Math.floor(Math.random() * keys.length)]
      grades[k] = 'purple'
    }
  }

  const { rank } = calculateHunterRank(grades)

  let traitPool = HUNTER_TRAITS
  if (scrollType === 'legendary' || options?.forceLegendary) {
    traitPool = HUNTER_TRAITS.filter((t) => t.tier === 'legendary' || t.tier === 'good')
  } else if (scrollType === 'arcane') {
    traitPool = HUNTER_TRAITS.filter((t) => t.tier !== 'flaw')
  }
  const trait = traitPool[Math.floor(Math.random() * traitPool.length)]

  const used = options?.usedNames ?? new Set<string>()
  const availNames = HUNTER_NAMES.filter((n) => !used.has(n))
  const baseName =
    availNames.length > 0
      ? availNames[Math.floor(Math.random() * availNames.length)]
      : `${HUNTER_NAMES[Math.floor(Math.random() * HUNTER_NAMES.length)]} ${Math.floor(Math.random() * 99) + 1}`

  const baseMaxHp = Math.round(
    classDef.baseHp * STAT_GRADE_META[grades.hp].mult * HUNTER_RANK_META[rank].bonusMult
  )

  return {
    id: nextUid('h'),
    name: baseName,
    hunterClass,
    advancementTier: 1,
    advancementName: classDef.name,
    rank,
    grades,
    traitId: trait.id,
    level: 1,
    xp: 0,
    xpToNext: getXpToNext(1, 0),
    reincarnations: 0,
    gold: 120,
    hp: baseMaxHp,
    maxHp: baseMaxHp,
    satiety: 100,
    mood: 100,
    stamina: 100,
    x: WAITING_GATE_POS.x + (Math.random() - 0.5) * 80,
    y: WAITING_GATE_POS.y - 30 + (Math.random() - 0.5) * 20,
    facing: 'right',
    aiState: 'idle_town',
    assignedZone: 'zone_1',
    serviceTimer: 0,
    reviveTimer: 0,
    attackCooldown: 0,
    skill1Cooldown: 2,
    skill2Cooldown: 4,
    transcendCooldown: 6,
    undyingCooldown: 0,
    animPhase: Math.random() * Math.PI * 2,
    attackSwingTimer: 0,
    bag: {},
    equipment: {},
    skills: {
      active1Level: 1,
      active2Level: 0,
      passiveLevel: 1,
      transcendLevel: 0,
    },
    paragon: {
      atkNode: 0,
      hpNode: 0,
      critDmgNode: 0,
      dmgRedNode: 0,
      skillMod1: 0,
      skillMod2: 0,
    },
    kills: 0,
    totalDamage: 0,
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    skinColor: SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)],
  }
}

export function getEquippedItems(hunter: Hunter, state: GameState): EquipmentItem[] {
  const result: EquipmentItem[] = []
  for (const itemId of Object.values(hunter.equipment)) {
    if (!itemId) continue
    const found = state.equipmentInventory.find((e) => e.id === itemId)
    if (found) result.push(found)
  }
  return result
}

export function getItemPowerScore(item: EquipmentItem): number {
  const enhMult = 1 + item.enhanceLevel * 0.14 + Math.max(0, item.enhanceLevel - 10) * 0.08
  const base =
    item.baseAtk * 4.5 * enhMult +
    item.baseDef * 3.8 * enhMult +
    item.baseHp * 0.55 * enhMult
  const bonusScore = item.bonuses.reduce((s, b) => s + b.value * 14, 0)
  return Math.round(base + bonusScore)
}

export function computeHunterStats(hunter: Hunter, state: GameState): ComputedHunterStats {
  const classDef = HUNTER_CLASSES[hunter.hunterClass] ?? HUNTER_CLASSES.berserker
  const trait = TRAIT_MAP[hunter.traitId] ?? HUNTER_TRAITS[0]
  const rankMult = HUNTER_RANK_META[hunter.rank].bonusMult
  const paragon = hunter.paragon ?? {
    atkNode: 0,
    hpNode: 0,
    critDmgNode: 0,
    dmgRedNode: 0,
    skillMod1: 0,
    skillMod2: 0,
  }

  const lvlScale = 1 + (hunter.level - 1) * 0.115
  // 1..5 reincarnations: original strong base multiplier; 6+: moderate additive long-term mastery!
  const baseReincMult = Math.pow(1.68, Math.min(5, hunter.reincarnations))
  const infReincMult = 1 + getInfiniteReincBonusPct(hunter.reincarnations) / 100
  const reincMult = baseReincMult * infReincMult

  // 2nd / 3rd / 4th Paragon Branch Multipliers
  let advAtk = 1
  let advDef = 1
  let advHp = 1
  let advSpd = 1
  let advCrit = 0
  let advCritDmg = 0
  let dmgReduction = 0
  let armorPen = 0
  let bossDmgMult = 1.0
  let attackRange = classDef.range

  if (hunter.advancementTier >= 2) {
    const branchKey = hunter.advancementBranch ?? 'A'
    const spec = classDef.branches[branchKey] ?? classDef.branches.A
    const tierFactor = hunter.advancementTier === 2 ? 0.55 : hunter.advancementTier === 3 ? 1.0 : 1.18
    advAtk = 1 + (spec.atkMult - 1) * tierFactor
    advDef = 1 + (spec.defMult - 1) * tierFactor
    advHp = 1 + (spec.hpMult - 1) * tierFactor
    advSpd = 1 + (spec.atkSpdMult - 1) * tierFactor
    advCrit = spec.critAdd * tierFactor
    advCritDmg = spec.critDmgAdd * tierFactor
    dmgReduction += spec.dmgRedAdd * tierFactor
    armorPen += spec.armorPenAdd * tierFactor
    bossDmgMult += spec.bossDmgAdd * tierFactor
    if (spec.rangeOverride) attackRange = spec.rangeOverride
  }

  let atk =
    classDef.baseAtk *
    lvlScale *
    reincMult *
    STAT_GRADE_META[hunter.grades.atk].mult *
    rankMult *
    advAtk *
    (trait.atkMult ?? 1)

  let def =
    classDef.baseDef *
    lvlScale *
    reincMult *
    STAT_GRADE_META[hunter.grades.def].mult *
    rankMult *
    advDef *
    (trait.defMult ?? 1)

  let maxHp =
    classDef.baseHp *
    lvlScale *
    reincMult *
    STAT_GRADE_META[hunter.grades.hp].mult *
    rankMult *
    advHp *
    (trait.hpMult ?? 1)

  let atkSpd =
    classDef.baseAtkSpd *
    STAT_GRADE_META[hunter.grades.atkSpd].mult *
    advSpd *
    (trait.atkSpdMult ?? 1)

  let critChance =
    classDef.baseCrit +
    STAT_GRADE_META[hunter.grades.crit].flatAdd +
    advCrit +
    (trait.critAdd ?? 0)

  let critDmg = 1.65 + advCritDmg
  let evaChance =
    classDef.baseEva +
    STAT_GRADE_META[hunter.grades.eva].flatAdd +
    (trait.evaAdd ?? 0)
  let lifesteal = trait.lifestealAdd ?? 0
  let cdr = 0

  // Infinite Reincarnation Milestones (Moderate Utility & Polish!)
  if (hunter.reincarnations >= 5) {
    critDmg += 0.1
  }
  if (hunter.reincarnations >= 15) {
    cdr += 0.08
  }
  if (hunter.reincarnations >= 20) {
    critChance += 0.05
  }
  if (hunter.reincarnations >= 30) {
    const stacks = Math.floor((hunter.reincarnations - 20) / 10)
    armorPen += Math.min(0.2, stacks * 0.02)
    bossDmgMult += stacks * 0.03
  }

  // Class Passive
  const pLvl = hunter.skills.passiveLevel
  if (pLvl > 0) {
    const pVal = classDef.passive.baseBonus + (pLvl - 1) * classDef.passive.perLevel
    if (hunter.hunterClass === 'berserker') lifesteal += pVal
    else if (hunter.hunterClass === 'paladin') {
      def *= 1 + pVal
      maxHp *= 1 + pVal
    } else if (hunter.hunterClass === 'ranger') {
      critChance += pVal
      evaChance += pVal * 0.7
    } else if (hunter.hunterClass === 'sorcerer') {
      atk *= 1 + pVal
    } else if (hunter.hunterClass === 'dark_knight') {
      dmgReduction += pVal
      atk *= 1 + pVal * 0.9
    } else if (hunter.hunterClass === 'gunner') {
      critDmg += pVal * 2.2
      armorPen += pVal
    }
  }

  // 4th Stage Paragon Skill-Tree Nodes
  let atkPct = paragon.atkNode * 0.045
  let defPct = 0
  let hpPct = paragon.hpNode * 0.05
  let atkSpdPct = 0
  critDmg += paragon.critDmgNode * 0.04
  dmgReduction += paragon.dmgRedNode * 0.015

  if (paragon.skillMod2 > 0) {
    if (hunter.hunterClass === 'berserker') {
      lifesteal += paragon.skillMod2 * 0.02
      atkPct += paragon.skillMod2 * 0.04
    } else if (hunter.hunterClass === 'paladin') {
      dmgReduction += paragon.skillMod2 * 0.02
      hpPct += paragon.skillMod2 * 0.05
    } else if (hunter.hunterClass === 'ranger') {
      armorPen += paragon.skillMod2 * 0.03
      atkSpdPct += paragon.skillMod2 * 0.03
    } else if (hunter.hunterClass === 'sorcerer') {
      dmgReduction += paragon.skillMod2 * 0.02
      critDmg += paragon.skillMod2 * 0.08
    } else if (hunter.hunterClass === 'dark_knight') {
      dmgReduction += paragon.skillMod2 * 0.025
      lifesteal += paragon.skillMod2 * 0.015
    } else if (hunter.hunterClass === 'gunner') {
      atkSpdPct += paragon.skillMod2 * 0.035
      critDmg += paragon.skillMod2 * 0.07
    }
  }
  if (hunter.hunterClass === 'gunner' && paragon.skillMod1 > 0) {
    armorPen += paragon.skillMod1 * 0.03
  }

  // Equipment stats & percentage bonuses
  let eqAtkFlat = 0
  let eqDefFlat = 0
  let eqHpFlat = 0
  const equipped = getEquippedItems(hunter, state)
  for (const item of equipped) {
    const enhMult = 1 + item.enhanceLevel * 0.14 + Math.max(0, item.enhanceLevel - 10) * 0.08
    eqAtkFlat += item.baseAtk * enhMult
    eqDefFlat += item.baseDef * enhMult
    eqHpFlat += item.baseHp * enhMult

    for (const b of item.bonuses) {
      switch (b.type) {
        case 'atkPct':
          atkPct += b.value / 100
          break
        case 'defPct':
          defPct += b.value / 100
          break
        case 'hpPct':
          hpPct += b.value / 100
          break
        case 'atkSpdPct':
          atkSpdPct += b.value / 100
          break
        case 'critChance':
          critChance += b.value / 100
          break
        case 'critDmg':
          critDmg += b.value / 100
          break
        case 'evaChance':
          evaChance += b.value / 100
          break
        case 'lifesteal':
          lifesteal += b.value / 100
          break
        case 'bossDmgPct':
          bossDmgMult += b.value / 100
          break
      }
    }
  }

  // Town Sanctuary blessing, Colosseum league buff, Guild buff, and Dark Soul Mastery
  const sanctLvl = state.buildings.sanctuary?.level ?? 1
  const sanctMult = 1 + (sanctLvl - 1) * 0.05
  const coloBuff = (COLOSSEUM_TIERS[state.colosseum.tierIndex]?.atkBuffPct ?? 0) / 100
  const guild = state.server?.playerGuildId
    ? state.server.guilds.find((g) => g.id === state.server.playerGuildId)
    : undefined
  const guildAtk = guild ? (4 + guild.level * 2) / 100 : 0
  const guildDef = guild ? (4 + guild.level * 2) / 100 : 0
  const soulAtk = (state.soulMastery?.atkLvl ?? 0) * 0.015
  const soulDefHp = (state.soulMastery?.defHpLvl ?? 0) * 0.015

  atk = (atk + eqAtkFlat) * (1 + atkPct + coloBuff + guildAtk + soulAtk) * sanctMult
  def = (def + eqDefFlat) * (1 + defPct + guildDef + soulDefHp) * sanctMult
  maxHp = (maxHp + eqHpFlat) * (1 + hpPct + soulDefHp) * sanctMult

  const maxSpdCap = hunter.reincarnations >= 20 ? 4.6 : hunter.reincarnations >= 10 ? 4.3 : 3.9
  atkSpd = Math.min(maxSpdCap, atkSpd * (1 + atkSpdPct))
  critChance = Math.min(0.88, critChance)
  evaChance = Math.min(0.6, evaChance)
  lifesteal = Math.min(0.4, lifesteal)
  dmgReduction = Math.min(0.65, dmgReduction)
  armorPen = Math.min(0.55, armorPen)
  cdr = Math.min(0.35, cdr)

  const moodPenalty = hunter.mood < 15 || hunter.satiety < 15 ? 0.85 : 1.0
  atk *= moodPenalty

  const moveSpd = classDef.moveSpd * (trait.moveSpdMult ?? 1)
  const combatPower = Math.round(
    atk * atkSpd * (1 + critChance * (critDmg - 1)) * (1 + armorPen * 0.5) * 3.8 +
      def * (1 + dmgReduction) * 3.2 +
      maxHp * 0.35
  )

  return {
    atk: Math.max(1, Math.round(atk)),
    def: Math.max(1, Math.round(def)),
    maxHp: Math.max(20, Math.round(maxHp)),
    atkSpd: Number(atkSpd.toFixed(2)),
    critChance,
    critDmg,
    evaChance,
    lifesteal,
    dmgReduction,
    armorPen,
    cdr,
    bossDmgMult,
    attackRange,
    moveSpd,
    combatPower,
    maxLevel: getMaxHunterLevel(hunter.reincarnations),
  }
}

export function craftEquipment(
  slot: EquipSlot,
  tierIndex: number,
  forgeLevel: number,
  targetClass?: HunterClass,
  forcedMinRarity?: ItemRarity
): EquipmentItem {
  const diff = DIFFICULTIES[tierIndex] ?? DIFFICULTIES[0]
  const slotDef = EQUIP_SLOTS[slot]

  const f = forgeLevel - 1
  const rarityWeights: Record<ItemRarity, number> = {
    normal: forcedMinRarity ? 0 : Math.max(8, 38 - f * 3),
    rare: forcedMinRarity ? 0 : Math.max(16, 32 - f * 1.2),
    superior: forcedMinRarity === 'heroic' ? 0 : 18 + f * 1.4,
    heroic: forcedMinRarity === 'heroic' ? 58 : 9 + f * 1.6,
    legendary: forcedMinRarity === 'heroic' ? 32 : 3 + f * 1.1,
    ancient: forcedMinRarity === 'heroic' ? 10 : tierIndex >= 3 ? 0.8 + f * 0.45 : 0.2 + f * 0.15,
  }
  const rarity = weightedPick(rarityWeights)
  const rMeta = RARITY_META[rarity]

  const allowedClass: HunterClass | 'all' = slotDef.classSpecific
    ? targetClass ?? HUNTER_CLASS_LIST[Math.floor(Math.random() * HUNTER_CLASS_LIST.length)]
    : 'all'

  const variance = 0.92 + Math.random() * 0.18
  const scale = diff.equipBaseScale * rMeta.statMult * variance

  const baseAtk = Math.round(slotDef.atkWeight * scale)
  const baseDef = Math.round(slotDef.defWeight * scale)
  const baseHp = Math.round(slotDef.hpWeight * scale)

  const bonusPool = Object.keys(BONUS_STAT_META) as EquipBonusStatValue['type'][]
  const pickedTypes = new Set<EquipBonusStatValue['type']>()
  const bonuses: EquipBonusStatValue[] = []
  const rarityRollScale = 0.55 + Math.min(0.55, tierIndex * 0.05) + (rMeta.statMult - 1) * 0.35

  for (let i = 0; i < rMeta.bonusCount; i++) {
    const remaining = bonusPool.filter((t) => !pickedTypes.has(t))
    if (remaining.length === 0) break
    const chosen = remaining[Math.floor(Math.random() * remaining.length)]
    pickedTypes.add(chosen)
    const meta = BONUS_STAT_META[chosen]
    const rawVal = meta.min + Math.random() * (meta.max - meta.min) * Math.min(1.15, rarityRollScale)
    bonuses.push({
      type: chosen,
      value: Math.max(meta.min, Math.min(meta.max, Math.round(rawVal))),
    })
  }

  const slotLabel =
    slot === 'weapon' && allowedClass !== 'all'
      ? CLASS_WEAPON_NAMES[allowedClass]
      : slotDef.name

  const name = `${diff.equipSetName} ${slotLabel}`
  const value = Math.round(slotDef.goldCostBase * diff.goldScale * rMeta.statMult * 0.75)

  return {
    id: nextUid('eq'),
    name,
    slot,
    tierIndex,
    rarity,
    enhanceLevel: 0,
    baseAtk,
    baseDef,
    baseHp,
    bonuses,
    allowedClass,
    value,
  }
}
