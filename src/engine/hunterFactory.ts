import {
  BONUS_STAT_META,
  CLASS_WEAPON_NAMES,
  COLOSSEUM_TIERS,
  DIFFICULTIES,
  EQUIP_SLOTS,
  RARITY_META,
} from '../data/combat'
import { IMPROVEMENT_META } from '../data/endgame'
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
  RuneType,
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
  if (points >= 18) rank = 'ultimate'
  else if (points >= 15) rank = 'legendary'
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
    awakeningCount: 0,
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
    slotEngravings: {},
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
  const sacredMult = 1 + (item.sacredLevel ?? 0) * 0.22
  const base =
    item.baseAtk * 4.5 * enhMult * sacredMult +
    item.baseDef * 3.8 * enhMult * sacredMult +
    item.baseHp * 0.55 * enhMult * sacredMult
  const bonusScore = item.bonuses.reduce((s, b) => s + b.value * 14, 0)
  const specialBonus = (item.isUnique ? 600 : 0) + (item.specialWeaponId ? 900 : 0) + (item.rune ? 260 : 0)
  return Math.round(base + bonusScore + specialBonus)
}

export function computeHunterStats(hunter: Hunter, state: GameState): ComputedHunterStats {
  const classDef = HUNTER_CLASSES[hunter.hunterClass] ?? HUNTER_CLASSES.berserker
  const trait = TRAIT_MAP[hunter.traitId] ?? HUNTER_TRAITS[0]
  const rankMeta = HUNTER_RANK_META[hunter.rank] ?? HUNTER_RANK_META.normal
  const rankMult = rankMeta.bonusMult
  const paragon = hunter.paragon ?? {
    atkNode: 0,
    hpNode: 0,
    critDmgNode: 0,
    dmgRedNode: 0,
    skillMod1: 0,
    skillMod2: 0,
  }

  const lvlScale = 1 + (hunter.level - 1) * 0.115
  const baseReincMult = Math.pow(1.68, Math.min(5, hunter.reincarnations))
  const infReincMult = 1 + getInfiniteReincBonusPct(hunter.reincarnations) / 100
  const reincMult = baseReincMult * infReincMult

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
  let moveSpdMult = trait.moveSpdMult ?? 1
  if (hunter.rank === 'legendary') moveSpdMult *= 1.2
  else if (hunter.rank === 'ultimate') moveSpdMult *= 1.3

  // Infinite Reincarnation Milestones
  if (hunter.reincarnations >= 5) critDmg += 0.1
  if (hunter.reincarnations >= 15) cdr += 0.08
  if (hunter.reincarnations >= 20) critChance += 0.05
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

  // 4th Stage Paragon Nodes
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

  // Equipment, Sacred Enhancement (+5), Slot Engravings (+7%), Improvements, Non-Stacking Runes, Uniques & Special Weapons!
  let eqAtkFlat = 0
  let eqDefFlat = 0
  let eqHpFlat = 0
  let hasGuardCaptainNecklace = false
  const appliedRunes = new Set<RuneType>()

  const equipped = getEquippedItems(hunter, state)
  for (const item of equipped) {
    const enhMult = 1 + item.enhanceLevel * 0.14 + Math.max(0, item.enhanceLevel - 10) * 0.08
    const sacred = item.sacredLevel ?? 0
    const sacredMult = 1 + sacred * 0.22
    const engraveMult = hunter.slotEngravings?.[item.slot] ? 1.07 : 1.0

    eqAtkFlat += item.baseAtk * enhMult * sacredMult * engraveMult
    eqDefFlat += item.baseDef * enhMult * sacredMult * engraveMult
    eqHpFlat += item.baseHp * enhMult * sacredMult * engraveMult

    // Authentic Sacred Enhance 5-level special bonuses!
    if (sacred > 0) {
      if (item.slot === 'armor' || item.slot === 'helm' || item.slot === 'gloves' || item.slot === 'boots') {
        dmgReduction += sacred === 5 ? 0.18 : sacred * 0.03
      } else if (item.slot === 'belt' || item.slot === 'necklace' || item.slot === 'ring') {
        hpPct += sacred === 5 ? 0.85 : sacred * 0.14
      } else if (item.slot === 'weapon') {
        atkPct += sacred * 0.06
      }
    }

    // Equipment Improvement (6정의 2헌신 style)
    if (item.improvement && item.improvement !== 'none') {
      const imp = IMPROVEMENT_META[item.improvement]
      atkPct += imp.atkPct
      defPct += imp.defPct
      hpPct += imp.hpPct
      dmgReduction += imp.dmgRed
      if (item.improvement === 'justice') critDmg += 0.06
    }

    // Non-stacking Rune
    if (item.rune && !appliedRunes.has(item.rune)) {
      appliedRunes.add(item.rune)
      switch (item.rune) {
        case 'atk': atkPct += 0.12; break
        case 'aspd': atkSpdPct += 0.1; break
        case 'crit': critChance += 0.07; critDmg += 0.18; break
        case 'eva': evaChance += 0.08; break
        case 'lifesteal': lifesteal += 0.06; break
        case 'dmg_red': dmgReduction += 0.08; break
        case 'boss': bossDmgMult += 0.22; break
        case 'skill': cdr += 0.07; armorPen += 0.08; break
      }
    }

    // Iconic Unique Effects & Special Weapons
    if (item.uniqueId === 'u_hades_neck') {
      atkPct += 0.25
      dmgReduction += 0.18
    } else if (item.uniqueId === 'u_guard_captain') {
      hasGuardCaptainNecklace = true
    } else if (item.uniqueId === 'u_trinity_ring') {
      atkPct += 0.22
      atkSpdPct += 0.07
      critChance += 0.07
    } else if (item.uniqueId === 'u_thunder_belt') {
      hpPct += 0.38
      atkPct += 0.14
    } else if (item.uniqueId === 'u_frost_armor') {
      defPct += 0.35
      dmgReduction += 0.16
      hpPct += 0.25
    } else if (item.uniqueId === 'u_midas_gloves') {
      atkPct += 0.15
    } else if (item.uniqueId === 'u_vampire_boots') {
      moveSpdMult *= 1.25
      lifesteal += 0.1
      critDmg += 0.35
    }

    if (item.specialWeaponId === 'sp_mjolnir') {
      atkPct += 0.35; armorPen += 0.18; lifesteal += 0.08
    } else if (item.specialWeaponId === 'sp_uranus') {
      atkPct += 0.38; bossDmgMult += 0.3; armorPen += 0.2
    } else if (item.specialWeaponId === 'sp_frenzy_blade') {
      atkPct += 0.42; critDmg += 0.45; armorPen += 0.22
    } else if (item.specialWeaponId === 'sp_primal_staff') {
      atkPct += 0.45; critChance += 0.12; bossDmgMult += 0.28
    } else if (item.specialWeaponId === 'sp_glacial_spear') {
      atkPct += 0.38; dmgReduction += 0.14; armorPen += 0.2
    } else if (item.specialWeaponId === 'sp_hellfire_gun') {
      atkPct += 0.42; critDmg += 0.5; bossDmgMult += 0.3
    }

    for (const b of item.bonuses) {
      switch (b.type) {
        case 'atkPct': atkPct += b.value / 100; break
        case 'defPct': defPct += b.value / 100; break
        case 'hpPct': hpPct += b.value / 100; break
        case 'atkSpdPct': atkSpdPct += b.value / 100; break
        case 'critChance': critChance += b.value / 100; break
        case 'critDmg': critDmg += b.value / 100; break
        case 'evaChance': evaChance += b.value / 100; break
        case 'lifesteal': lifesteal += b.value / 100; break
        case 'bossDmgPct': bossDmgMult += b.value / 100; break
      }
    }
  }

  // Riding Pet & Corrupted Ranch Pet Gear!
  if (hunter.ridingPetId && state.ranch?.pets) {
    const pet = state.ranch.pets.find((p) => p.id === hunter.ridingPetId)
    if (pet) {
      moveSpdMult *= 1.3 // Authentic +30% Riding Pet speed!
      const tierScale = pet.tier === 'S' ? 1.55 : pet.tier === 'A' ? 1.2 : 0.9
      const growthScale = (1 + (pet.stars - 1) * 0.25 + (pet.traitLevel - 1) * 0.04) * tierScale
      if (pet.role === 'dealer') {
        atkPct += 0.08 * growthScale
        critDmg += 0.1 * growthScale
      } else if (pet.role === 'tank') {
        defPct += 0.1 * growthScale
        hpPct += 0.1 * growthScale
        dmgReduction += 0.03 * growthScale
      } else {
        critChance += 0.04 * growthScale
      }
      // Mounted Pet Gear (편자/안장/고삐)
      for (const gid of Object.values(pet.gear)) {
        const g = state.ranch.ridingGear.find((x) => x.id === gid)
        if (!g) continue
        const gt = g.tier === 'S' ? 1.5 : g.tier === 'A' ? 1.15 : 0.85
        if (g.slot === 'horseshoe') {
          moveSpdMult *= 1 + 0.08 * gt
          atkSpdPct += 0.06 * gt
        } else if (g.slot === 'saddle') {
          defPct += 0.12 * gt
          dmgReduction += 0.04 * gt
        } else if (g.slot === 'bridle') {
          atkPct += 0.1 * gt
          critDmg += 0.18 * gt
        }
        if (g.specialSet === 'steel_charger') { atkPct += 0.05; defPct += 0.07; dmgReduction += 0.025 }
        else if (g.specialSet === 'vile_hunter') { atkPct += 0.07; dmgReduction += 0.04 }
        else if (g.specialSet === 'corrupted_curse') { armorPen += 0.05; bossDmgMult += 0.08 }
        else if (g.specialSet === 'sacred_bond') { hpPct += 0.09; lifesteal += 0.025; defPct += 0.06 }
      }
    }
  }

  // Town Sanctuary, Town 4 Buff Buildings, Underground Dungeon 125F+ Buff, Colosseum, Guild, Bone Dragon, Dark Soul Mastery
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

  const tb = state.townBuffs ?? { bank: 0, fountainHp: 0, fountainDef: 0, monumentAtk: 0, monumentCrit: 0, libraryDrop: 0 }
  const townMonumentAtk = tb.monumentAtk * 0.03
  critDmg += tb.monumentCrit * 0.04
  const townFountainHp = tb.fountainHp * 0.035
  const townFountainDef = tb.fountainDef * 0.032

  // Authentic Underground Dungeon 125F+ Permanent Buff (+0.5% ATK & DEF per floor from 125F!)
  const dungeonBuff = Math.max(0, (state.dungeon?.highestFloor ?? 0) - 124) * 0.005

  // Demon Castle Bone Dragon global Boss Damage
  const boneDragon = state.demonCastle?.creatures?.bone_dragon
  if (boneDragon?.unlocked) {
    bossDmgMult += boneDragon.level * 0.025
  }

  atk = (atk + eqAtkFlat) * (1 + atkPct + coloBuff + guildAtk + soulAtk + townMonumentAtk + dungeonBuff) * sanctMult
  def = (def + eqDefFlat) * (1 + defPct + guildDef + soulDefHp + townFountainDef + dungeonBuff) * sanctMult
  maxHp = (maxHp + eqHpFlat) * (1 + hpPct + soulDefHp + townFountainHp) * sanctMult

  const maxSpdCap = hunter.reincarnations >= 20 ? 4.6 : hunter.reincarnations >= 10 ? 4.3 : 4.0
  atkSpd = Math.min(maxSpdCap, atkSpd * (1 + atkSpdPct))
  critChance = Math.min(0.92, critChance)
  evaChance = Math.min(0.65, evaChance)
  lifesteal = Math.min(0.45, lifesteal)
  dmgReduction = Math.min(0.82, dmgReduction)
  armorPen = Math.min(0.75, armorPen)
  cdr = Math.min(0.4, cdr)

  // Authentic Mood impact: low Mood reduces combat stats!
  const moodPenalty = hunter.mood < 20 ? 0.8 : hunter.mood < 50 ? 0.92 : 1.0
  atk *= moodPenalty

  const moveSpd = Math.round(classDef.moveSpd * moveSpdMult)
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
    hasGuardCaptainNecklace,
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
    sacredLevel: 0,
    improvement: 'none',
    baseAtk,
    baseDef,
    baseHp,
    bonuses,
    allowedClass,
    value,
  }
}
