export type HunterClass =
  | 'berserker'
  | 'paladin'
  | 'ranger'
  | 'sorcerer'
  | 'dark_knight'
  | 'gunner'

export type ClassBranch = 'A' | 'B' | 'C'

export type StatGrade = 'normal' | 'blue' | 'orange' | 'purple'

export type HunterRank =
  | 'normal'
  | 'rare'
  | 'superior'
  | 'heroic'
  | 'legendary'
  | 'ultimate'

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
  | 'belt'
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

export type EquipmentImprovement = 'none' | 'justice' | 'devotion' | 'fury' | 'guardian'

export type RuneType =
  | 'atk'
  | 'aspd'
  | 'crit'
  | 'eva'
  | 'lifesteal'
  | 'dmg_red'
  | 'boss'
  | 'skill'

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
  enhanceBonus?: number // 타짜 성격!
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
  enhanceLevel: number // 0..20
  sacredLevel?: number // 신성 강화 0..5
  improvement?: EquipmentImprovement // 개량 (정의/헌신 등)
  rune?: RuneType // 룬 장착 (헌터당 동일 룬 중복 불가)
  isUnique?: boolean // 유니크 장비 (헌터당 최대 2개)
  uniqueId?: string // 특수 효과 식별자
  specialWeaponId?: string // 콜로세움/월드보스 특수 무기
  baseAtk: number
  baseDef: number
  baseHp: number
  bonuses: EquipBonusStatValue[]
  allowedClass?: HunterClass | 'all'
  equippedBy?: string
  value: number
}

export interface HunterSkills {
  active1Level: number
  active2Level: number
  passiveLevel: number
  transcendLevel: number
}

export interface ParagonNodes {
  atkNode: number
  hpNode: number
  critDmgNode: number
  dmgRedNode: number
  skillMod1: number
  skillMod2: number
}

export interface Hunter {
  id: string
  name: string
  hunterClass: HunterClass
  advancementTier: 1 | 2 | 3 | 4
  advancementName: string
  advancementBranch?: ClassBranch
  rank: HunterRank
  grades: StatGrades
  awakeningCount: number // 각성석 사용 횟수 (최대 4)
  traitId: string
  level: number
  xp: number
  xpToNext: number
  reincarnations: number
  gold: number

  hp: number
  maxHp: number
  satiety: number
  mood: number
  stamina: number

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
  undyingCooldown: number
  targetMonsterId?: string
  animPhase: number
  attackSwingTimer: number

  bag: Record<string, number>
  equipment: Partial<Record<EquipSlot, string>>
  slotEngravings: Partial<Record<EquipSlot, boolean>> // 슬롯 각인 (+7% 메인스탯)
  ridingPetId?: string // 탑승 중인 탈것 펫
  skills: HunterSkills
  paragon: ParagonNodes

  kills: number
  totalDamage: number
  hairColor: string
  skinColor: string
}

export type WaitingHunterStatus = 'walking_in' | 'waiting' | 'walking_out'

export interface WaitingHunter {
  id: string
  hunter: Hunter
  arrivedAt: number
  expiresAt: number
  x: number
  y: number
  targetX: number
  targetY: number
  status: WaitingHunterStatus
  animPhase: number
  facing: 'left' | 'right'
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
    | 'zombie'
    | 'orc'
    | 'wolf'
    | 'vampire'
    | 'gargoyle'
    | 'succubus'
    | 'demon'
    | 'golem'
    | 'boss_titan'
    | 'boss_beholder'
    | 'boss_baphomet'
    | 'boss_balrog'
    | 'boss_dragon'
    | 'boss_angel'
    | 'boss_ogre'
    | 'boss_lich'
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
  atkLvl: number
  defHpLvl: number
  xpLvl: number
  goldLvl: number
  dropLvl: number
}

// Town 4 Buff Buildings (은행 / 생명의 샘 / 용기의 동상 / 지식의 도서관)
export interface TownBuffBuildings {
  bank: number // 0..20 (골드 획득)
  fountainHp: number // 0..20 (최대 HP)
  fountainDef: number // 0..20 (방어력)
  monumentAtk: number // 0..20 (공격력)
  monumentCrit: number // 0..20 (치명타 피해)
  libraryDrop: number // 0..20 (재료/고급재료 드랍률)
}

// Request Office (의뢰소)
export interface BountyCommission {
  id: string
  title: string
  zoneId: HuntingZoneId
  targetKills: number
  startKills: number
  rewardGold: number
  rewardGems: number
  rewardFeathers: number
  claimedCount: number
}

// Wandering Merchant (떠돌이 상인)
export interface MerchantState {
  lastRefreshDay: number
  boughtToday: Record<string, boolean>
}

// Demon Castle (마왕성: 앞뜰 + 사천왕 어금니/사랑니 + 크리처 4종)
export interface DemonCastleCreature {
  id: 'hellhound' | 'gargoyle' | 'lich_pet' | 'bone_dragon'
  unlocked: boolean
  level: number // 1..20
}

export interface DemonCastleState {
  frontYardStage: number // 0..130
  frontYardMilestonesClaimed: number[] // 60, 70, 90, 100
  molarStage: number // 사천왕 어금니 (1..20)
  wisdomStage: number // 사천왕 사랑니 (1..20)
  creatures: Record<DemonCastleCreature['id'], DemonCastleCreature>
  lastLog: string[]
}

// Dark World Expedition (다크월드 탐험)
export interface DarkWorldExpedition {
  id: string
  tier: 'short' | 'standard' | 'long'
  hunterIds: string[]
  durationSec: number
  elapsedSec: number
  completed: boolean
}

export interface DarkWorldState {
  activeExpeditions: DarkWorldExpedition[]
  totalCompleted: number
  lastLog: string[]
}

// Ranch & Riding Pets + Corrupted Ranch 30F (목장 & 타락한 목장)
export type RidingPetTier = 'B' | 'A' | 'S'
export type RidingPetRole = 'dealer' | 'tank' | 'farmer'
export type RidingGearSlot = 'horseshoe' | 'saddle' | 'bridle'
export type RidingGearSet = 'steel_charger' | 'vile_hunter' | 'corrupted_curse' | 'sacred_bond'

export interface RidingGearItem {
  id: string
  slot: RidingGearSlot
  tier: RidingPetTier
  name: string
  enhanceLevel: number // 0..20
  specialSet: RidingGearSet
  equippedByPetId?: string
}

export interface RidingPet {
  id: string
  name: string
  tier: RidingPetTier
  role: RidingPetRole
  stars: number // 1..5
  traitLevel: number // 1..20
  mountedByHunterId?: string
  gear: Partial<Record<RidingGearSlot, string>>
}

export interface RanchState {
  pets: RidingPet[]
  ridingGear: RidingGearItem[]
  corruptedStage: number // 0..30
  soulCrystals: number
  partyIds: string[] // 3 hunters
  lastLog: string[]
}

// Outpost (전초기지 — 2라인 타워 디펜스)
export interface OutpostState {
  highestStage: number // 0..20
  guardianTowerLvl: number // 수호 타워 1..30
  ascensionTowerLvl: number // 승급 타워 1..30
  spiritTowerLvl: number // 정령 타워 1..30
  soulsStored: number // 0..500
  memoryFragments: number
  tokens: number
  defenderIds: string[] // 2 lane tanks
  dealerIds: string[] // 2 garrison dealers
  lastLog: string[]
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
  players: AiPlayerRecord[]
  guilds: AiGuildRecord[]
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
  highestFloor: number // 0..350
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
  darkSouls: number
  paragonSeals: number
  // v2.0 Authentic Currencies
  phoenixFeathers: number // 피닉스의 깃털 (지하던전/어금니 -> 마을 버프)
  sacredStones: number // 신성의 돌 (+1~+4 신성강화)
  shiningSacredStones: number // 빛나는 신성의 돌 (+5 신성강화)
  chaosSouls: number // 혼돈의 영혼 (카오스 큐브 계승 / 영웅 전직)
  awakeningStones: number // 각성석 (헌터 스탯 승급 -> 울티메이트)
  engraveStones: number // 슬롯 각인석 (+7% 슬롯 영구 각인)
  techBooks: number // 비법서
  shinyEggs: number // 반짝이는 알 (탈것 펫 소환)
  petGrowthStones: number // 펫 성장석 (1~5성)
  runeInventory: Record<RuneType, number>

  soulMastery: SoulMastery
  townBuffs: TownBuffBuildings
  bounties: BountyCommission[]
  merchant: MerchantState
  demonCastle: DemonCastleState
  darkWorld: DarkWorldState
  ranch: RanchState
  outpost: OutpostState

  scrolls: Record<ScrollType, number>
  materials: Record<string, number>

  buildings: Record<BuildingId, BuildingState>
  hunters: Hunter[]
  waitingHunters: WaitingHunter[]
  waitingNextSpawnSec: number
  autoRejectBelowRank: 'none' | 'rare' | 'superior' | 'heroic'
  monsters: MonsterEntity[]
  equipmentInventory: EquipmentItem[]

  projectiles: ProjectileEntity[]
  floatingTexts: FloatingText[]

  activeBossId: string | null
  bossRaidActive: boolean
  bossDefeatedAtDifficulty: number[]

  dungeon: DungeonRecord
  colosseum: ColosseumRecord
  server: ServerEcosystemState
  questsClaimed: Record<string, boolean>
  repeatableClaimCount: Record<string, number>
  stats: TownStats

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
  dmgReduction: number
  armorPen: number
  cdr: number
  bossDmgMult: number
  attackRange: number
  moveSpd: number
  combatPower: number
  maxLevel: number
  hasGuardCaptainNecklace: boolean
}
