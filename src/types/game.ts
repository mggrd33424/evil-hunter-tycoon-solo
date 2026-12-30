export type HunterClass =
  | 'berserker'
  | 'paladin'
  | 'ranger'
  | 'sorcerer'
  | 'dark_knight'
  | 'gunner'

export type ClassBranch = 'A' | 'B' | 'C'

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

export type HuntingZoneId = 'zone_1' | 'zone_2' | 'zone_3' | 'zone_4' | 'zone_5'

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
}

export interface EquipBonusStatValue extends EquipBonusStat {
  value: number
}

export interface EquipmentItem {
  id: string
  name: string
  slot: EquipSlot
  tierIndex: number
  rarity: ItemRarity
  enhanceLevel: number
  baseAtk: number
  baseDef: number
  baseHp: number
  bonuses: EquipBonusStatValue[]
  allowedClass?: HunterClass | 'all'
  equippedBy?: string
  value: number
}

export interface HunterSkills {
  active1Level: number // 0..10
  active2Level: number // 0..10
  passiveLevel: number // 0..10
  transcendLevel: number // 10환 초월기 (0..5)
}

export interface ParagonNodes {
  atkNode: number // 0..10
  hpNode: number // 0..10
  critDmgNode: number // 0..10
  dmgRedNode: number // 0..10
  skillMod1: number // 0..5 (class-specific 2nd/3rd skill mod)
  skillMod2: number // 0..5 (class-specific survival/burst mod)
}

export interface Hunter {
  id: string
  name: string
  hunterClass: HunterClass
  advancementTier: 1 | 2 | 3 | 4 // 4 = Paragon
  advancementName: string
  advancementBranch?: ClassBranch
  rank: HunterRank
  grades: StatGrades
  traitId: string
  level: number
  xp: number
  xpToNext: number
  reincarnations: number // 0..∞ (5환 이후 무한 환생)
  gold: number

  // Current needs & vitals
  hp: number
  maxHp: number
  satiety: number
  mood: number
  stamina: number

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
  transcendCooldown: number
  undyingCooldown: number // 20환 불사의 의지 내부 쿨
  targetMonsterId?: string
  animPhase: number
  attackSwingTimer: number

  bag: Record<string, number>
  equipment: Partial<Record<EquipSlot, string>>
  skills: HunterSkills
  paragon: ParagonNodes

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
  isElite?: boolean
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
  kind:
    | 'arrow'
    | 'fireball'
    | 'meteor'
    | 'holy'
    | 'slash'
    | 'blizzard'
    | 'bullet'
    | 'sniper'
    | 'cannon'
    | 'shotgun'
    | 'shadow_spear'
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

export interface SoulMastery {
  atkLvl: number // +1.5% per level
  defHpLvl: number // +1.5% per level
  xpLvl: number // +3% per level
  goldLvl: number // +3% per level
  dropLvl: number // +2% per level
}

// 1,000 AI Players Server Ecosystem
export type AiArchetype = 'whale' | 'hardcore' | 'casual' | 'newbie'

export interface AiPlayerRecord {
  id: string
  name: string
  townName: string
  guildId: string | null
  archetype: AiArchetype
  difficultyIndex: number
  townPower: number
  dungeonFloor: number
  colosseumRating: number
  worldBossScore: number
  aceClass: HunterClass
  aceReinc: number
  growthRate: number
  raidContrib: number
}

export interface AiGuildRecord {
  id: string
  name: string
  tag: string
  color: string
  level: number
  xp: number
  leaderName: string
  isPlayerGuild: boolean
  raidStage: number
  raidBossHp: number
  raidBossMaxHp: number
  playerRaidDamage: number
  totalRaidClears: number
}

export interface ServerFeedMessage {
  id: string
  timeDay: number
  channel: 'server' | 'guild'
  text: string
}

export interface ServerEcosystemState {
  initialized: boolean
  players: AiPlayerRecord[] // 1,000 AI Town Chiefs
  guilds: AiGuildRecord[] // ~40 Guilds
  playerGuildId: string | null
  guildCheckInDay: number
  worldBossSeason: number
  playerWorldBossBest: number
  worldBossRewardClaimedSeason: number
  worldBossLog: string[]
  guildRaidLog: string[]
  feed: ServerFeedMessage[]
}

export interface DungeonRecord {
  highestFloor: number
  currentPartyIds: string[]
  lastBattleLog: string[]
  totalClears: number
}

export interface ColosseumRecord {
  tierIndex: number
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
  difficultyIndex: number
  highestDifficultyUnlocked: number
  dayTime: number
  dayCount: number

  // Currencies & Resources
  townGold: number
  gems: number
  enhanceStones: number
  blessingStones: number
  bossHorns: number
  bossHornFragments: number
  traitPotions: number
  darkSouls: number // 어둠의 영혼 (무한 환생 & 심연의 틈 내실 재화)
  paragonSeals: number // 파라곤 인장 (4차 파라곤 스킬 개조 재화)
  soulMastery: SoulMastery
  scrolls: Record<ScrollType, number>
  materials: Record<string, number>

  // World entities
  buildings: Record<BuildingId, BuildingState>
  hunters: Hunter[]
  waitingHunters: WaitingHunter[]
  monsters: MonsterEntity[]
  equipmentInventory: EquipmentItem[]

  // Live VFX
  projectiles: ProjectileEntity[]
  floatingTexts: FloatingText[]

  // Boss Raid
  activeBossId: string | null
  bossRaidActive: boolean
  bossDefeatedAtDifficulty: number[]

  // Modes & 1,000-AI Server
  dungeon: DungeonRecord
  colosseum: ColosseumRecord
  server: ServerEcosystemState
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
  atkSpd: number
  critChance: number
  critDmg: number
  evaChance: number
  lifesteal: number
  dmgReduction: number // 0..0.65 받피감
  armorPen: number // 0..0.55 방어력 무시
  cdr: number // 0..0.35 쿨타임 감소
  bossDmgMult: number
  attackRange: number
  moveSpd: number
  combatPower: number
  maxLevel: number
}
