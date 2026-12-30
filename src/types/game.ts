export type HunterClass = 'berserker' | 'paladin' | 'ranger' | 'sorcerer'

export type StatGrade = 'normal' | 'blue' | 'orange' | 'purple'

export type HunterRank = 'normal' | 'rare' | 'superior' | 'heroic' | 'legendary'

export type DifficultyId =
  | 'easy'
  | 'normal'
  | 'hard'
  | 'nightmare'
  | 'torment'
  | 'boost1'
  | 'boost2'
  | 'boost3'

export type BuildingId =
  | 'town_hall'
  | 'infirmary'
  | 'restaurant'
  | 'tavern'
  | 'inn'
  | 'trading_post'
  | 'forge'
  | 'anvil'
  | 'academy'
  | 'training'
  | 'sanctuary'
  | 'dungeon_gate'
  | 'colosseum'

export type HuntingZoneId = 'zone_1' | 'zone_2' | 'zone_3'

export type EquipSlot =
  | 'weapon'
  | 'armor'
  | 'helm'
  | 'gloves'
  | 'boots'
  | 'necklace'
  | 'ring'

export type ItemRarity = 'normal' | 'rare' | 'superior' | 'heroic' | 'legendary' | 'ancient'

export type HunterAIState =
  | 'idle_town'
  | 'moving_to_building'
  | 'using_building'
  | 'moving_to_zone'
  | 'hunting'
  | 'boss_raid'
  | 'dead'

export type ScrollType = 'normal' | 'advanced' | 'arcane' | 'legendary'

export interface StatGrades {
  atk: StatGrade
  def: StatGrade
  hp: StatGrade
  atkSpd: StatGrade
  crit: StatGrade
  eva: StatGrade
}

export interface HunterTrait {
  id: string
  name: string
  tier: 'legendary' | 'good' | 'neutral' | 'flaw'
  description: string
  atkMult?: number
  defMult?: number
  hpMult?: number
  atkSpdMult?: number
  critAdd?: number
  evaAdd?: number
  lifestealAdd?: number
  xpMult?: number
  moveSpdMult?: number
  needDecayMult?: number
  fleeHpThreshold?: number
}

export interface EquipBonusStat {
  type:
    | 'atkPct'
    | 'defPct'
    | 'hpPct'
    | 'atkSpdPct'
    | 'critChance'
    | 'critDmg'
    | 'evaChance'
    | 'lifesteal'
    | 'bossDmgPct'
  value: number
}

export interface EquipmentItem {
  id: string
  name: string
  slot: EquipSlot
  tierIndex: number // 0..7 matching DifficultyId index
  rarity: ItemRarity
  enhanceLevel: number // 0..20
  baseAtk: number
  baseDef: number
  baseHp: number
  bonuses: EquipBonusStat[]
  allowedClass?: HunterClass | 'all'
  equippedBy?: string // hunter id
  value: number
}

export interface HunterSkills {
  active1Level: number // 0..10
  active2Level: number // 0..10
  passiveLevel: number // 0..10
}

export interface Hunter {
  id: string
  name: string
  hunterClass: HunterClass
  advancementTier: 1 | 2 | 3
  advancementName: string
  advancementBranch?: 'A' | 'B'
  rank: HunterRank
  grades: StatGrades
  traitId: string
  level: number
  xp: number
  xpToNext: number
  reincarnations: number // 0..5
  gold: number // hunter's own pocket gold

  // Current needs & vitals (0..100 for needs)
  hp: number
  maxHp: number
  satiety: number // 만복도
  mood: number // 기분
  stamina: number // 기력

  // World position & AI
  x: number
  y: number
  facing: 'left' | 'right'
  aiState: HunterAIState
  assignedZone: HuntingZoneId
  targetBuilding?: BuildingId
  serviceTimer: number
  reviveTimer: number
  attackCooldown: number
  skill1Cooldown: number
  skill2Cooldown: number
  targetMonsterId?: string
  animPhase: number
  attackSwingTimer: number

  // Inventory loot waiting to sell at Trading Post
  bag: Record<string, number>

  // Equipped gear (by slot)
  equipment: Partial<Record<EquipSlot, string>>
  skills: HunterSkills

  // Stats tracking
  kills: number
  totalDamage: number
  hairColor: string
  skinColor: string
}

export interface WaitingHunter {
  id: string
  hunter: Hunter
  arrivedAt: number
  expiresAt: number
}

export interface BuildingState {
  id: BuildingId
  level: number
  occupiedBy: string[]
  totalRevenue: number
}

export interface MonsterEntity {
  id: string
  templateId: string
  name: string
  zoneId: HuntingZoneId | 'boss_arena'
  isBoss: boolean
  x: number
  y: number
  homeX: number
  homeY: number
  hp: number
  maxHp: number
  atk: number
  def: number
  atkSpd: number
  attackCooldown: number
  xpReward: number
  goldReward: number
  dropMaterialId: string
  spriteType:
    | 'slime'
    | 'goblin'
    | 'skeleton'
    | 'orc'
    | 'wolf'
    | 'gargoyle'
    | 'demon'
    | 'golem'
    | 'boss_ogre'
    | 'boss_lich'
    | 'boss_dragon'
  color: string
  accentColor: string
  size: number
  hitFlash: number
  animPhase: number
}

export interface ProjectileEntity {
  id: string
  x: number
  y: number
  targetX: number
  targetY: number
  color: string
  kind: 'arrow' | 'fireball' | 'meteor' | 'holy' | 'slash' | 'blizzard'
  life: number
  maxLife: number
  radius?: number
}

export interface FloatingText {
  id: string
  x: number
  y: number
  text: string
  color: string
  life: number
  maxLife: number
  scale?: number
}

export interface QuestProgress {
  id: string
  claimed: boolean
}

export interface DungeonRecord {
  highestFloor: number
  currentPartyIds: string[]
  lastBattleLog: string[]
  totalClears: number
}

export interface ColosseumRecord {
  tierIndex: number // 0: Bronze .. 6: Challenger
  rating: number
  wins: number
  losses: number
  coins: number
  partyIds: string[]
  lastLog: string[]
}

export interface TownStats {
  totalKills: number
  bossesSlain: number
  totalGoldEarned: number
  itemsCrafted: number
  enhancementsSucceeded: number
  huntersRecruited: number
  reincarnationsDone: number
  playTimeSeconds: number
}

export interface GameState {
  version: number
  townName: string
  difficultyIndex: number // 0..7
  highestDifficultyUnlocked: number // 0..7
  dayTime: number // 0..1 day-night cycle
  dayCount: number

  // Currencies & Resources
  townGold: number
  gems: number
  enhanceStones: number
  blessingStones: number // protects enhance downgrade
  bossHorns: number
  bossHornFragments: number // 10 fragments = 1 horn
  traitPotions: number
  scrolls: Record<ScrollType, number>
  materials: Record<string, number>

  // Core world entities
  buildings: Record<BuildingId, BuildingState>
  hunters: Hunter[]
  waitingHunters: WaitingHunter[]
  monsters: MonsterEntity[]
  equipmentInventory: EquipmentItem[]

  // Live visual entities (not saved)
  projectiles: ProjectileEntity[]
  floatingTexts: FloatingText[]

  // Active Raid state
  activeBossId: string | null
  bossRaidActive: boolean
  bossDefeatedAtDifficulty: number[]

  // Modes & progression
  dungeon: DungeonRecord
  colosseum: ColosseumRecord
  questsClaimed: Record<string, boolean>
  repeatableClaimCount: Record<string, number>
  stats: TownStats

  // Settings
  gameSpeed: 0 | 1 | 2 | 4
  soundEnabled: boolean
  autoCraftLowTier: boolean
  autoEquipBetter: boolean
  sandboxUnlocked: boolean
}

export interface ComputedHunterStats {
  atk: number
  def: number
  maxHp: number
  atkSpd: number // attacks per second
  critChance: number // 0..0.85
  critDmg: number // multiplier e.g. 1.75
  evaChance: number // 0..0.6
  lifesteal: number // 0..0.35
  bossDmgMult: number
  moveSpd: number
  combatPower: number
}
