import type { BuildingId, HuntingZoneId } from '../types/game'

export const WORLD_WIDTH = 2240
export const WORLD_HEIGHT = 2160

// Top Sanctuary: Town sits at the top of the map matching the uploaded Evil Hunter Tycoon reference!
export const TOWN_BOUNDS = {
  x: 500,
  y: 165,
  w: 1240,
  h: 640,
}

// Dedicated '헌터 대기소' (Hunter Waiting Hall) at the TOP-NORTH stone cliff/rampart of Town!
// Visiting hunters arrive from the top entrance road and line up inside the 헌터 대기소 courtyard.
export const HUNTER_WAITING_HALL = {
  x: 910,
  y: 52,
  w: 420,
  h: 108,
  gateX: 1120,
  gateY: 165,
}

export const ENTRANCE_GATE = {
  gateX: 1120,
  gateY: 165,
  spawnX: 840,
  spawnY: 28,
  enterTownX: 1120,
  enterTownY: 215,
  roadY: 118,
  queueStartX: 1230,
  queueSpacing: 56,
}

export const WAITING_GATE_POS = { x: 1120, y: 112 }

export const WAITING_SPAWN_INTERVAL_SEC = 24
export const MAX_WAITING_QUEUE = 5

export function getWaitingSlotPos(slotIndex: number): { x: number; y: number } {
  // 5 tidy waiting slots lined horizontally across the 헌터 대기소 stone courtyard!
  return {
    x: 1005 + slotIndex * 56,
    y: 132 + (slotIndex % 2 === 0 ? 0 : 4),
  }
}

// South Expedition Gate leading down to the 5 Hunting Zones & Field Boss Arena
export const SOUTH_GATE_POS = { x: 1120, y: 805 }

// Field Boss Zone: Positioned clearly between Town's south-east wall and Zone 3 (파멸의 땅) above it!
export const BOSS_ARENA = {
  x: 1540,
  y: 842,
  w: 500,
  h: 196,
  spawnX: 1790,
  spawnY: 978,
}

// Demon Castle Entrance Portal: Positioned inside Zone 2 (망자의 땅) just like the original!
export const DEMON_CASTLE_PORTAL = {
  x: 1120,
  y: 1315,
  radius: 42,
}

export interface BuildingDefinition {
  id: BuildingId
  name: string
  shortName: string
  description: string
  category: 'core' | 'service' | 'craft' | 'combat'
  x: number
  y: number
  w: number
  h: number
  doorX: number
  doorY: number
  baseCost: number
  costScale: number
  maxLevel: number
  unlockTownHallLevel: number
  serviceCostBase?: number
  serviceRestoreBase?: number
  serviceDurationSec?: number
  roofColor: string
  wallColor: string
  accentColor: string
}

// 100% Authentic Original Korean Building Names & Reference Screenshot Positions!
export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  // Upper Row (matching image.png: 거래소, 여관(INN), 마을회관(시계탑), 수련장)
  trading_post: {
    id: 'trading_post',
    name: '거래소',
    shortName: '거래소',
    description: '헌터가 사냥터에서 획득한 재료 아이템을 골드로 매입합니다. 레벨이 높을수록 재료 보너스 획득량이 증가합니다.',
    category: 'core',
    x: 610,
    y: 235,
    w: 112,
    h: 82,
    doorX: 666,
    doorY: 326,
    baseCost: 180,
    costScale: 1.85,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceDurationSec: 1.4,
    roofColor: '#1f7a53',
    wallColor: '#eadbc2',
    accentColor: '#facc15',
  },
  inn: {
    id: 'inn',
    name: '여관',
    shortName: '여관',
    description: '피곤한 헌터가 잠을 자며 기력(스태미나)을 회복하는 시설입니다.',
    category: 'service',
    x: 880,
    y: 222,
    w: 118,
    h: 94,
    doorX: 939,
    doorY: 326,
    baseCost: 140,
    costScale: 1.78,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 22,
    serviceRestoreBase: 70,
    serviceDurationSec: 2.6,
    roofColor: '#ca8a04',
    wallColor: '#f3e7c6',
    accentColor: '#4f46e5',
  },
  town_hall: {
    id: 'town_hall',
    name: '마을회관',
    shortName: '마을회관',
    description: '마을의 심장(시계탑). 업그레이드 시 최대 헌터 정원, 건물 최대 레벨, 마을 수입 보너스가 증가합니다.',
    category: 'core',
    x: 1185,
    y: 215,
    w: 132,
    h: 102,
    doorX: 1251,
    doorY: 327,
    baseCost: 250,
    costScale: 2.05,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    roofColor: '#d97706',
    wallColor: '#6ee7b7',
    accentColor: '#fef08a',
  },
  training: {
    id: 'training',
    name: '수련장',
    shortName: '수련장',
    description: '헌터들의 획득 경험치를 증가시키고 2·3·4차 파라곤 전직 및 무한 환생을 수련하는 시설입니다.',
    category: 'combat',
    x: 1510,
    y: 238,
    w: 108,
    h: 82,
    doorX: 1564,
    doorY: 330,
    baseCost: 320,
    costScale: 1.92,
    maxLevel: 12,
    unlockTownHallLevel: 1,
    roofColor: '#15803d',
    wallColor: '#d6c2a1',
    accentColor: '#e2e8f0',
  },

  // Middle Row (matching image.png: 주점, 레스토랑, 치료소, 부활의 성소(천사상))
  tavern: {
    id: 'tavern',
    name: '주점',
    shortName: '주점',
    description: '지친 헌터에게 시원한 술과 휴식을 팔아 기분(스트레스)을 회복시킵니다.',
    category: 'service',
    x: 575,
    y: 422,
    w: 106,
    h: 82,
    doorX: 628,
    doorY: 514,
    baseCost: 140,
    costScale: 1.78,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 20,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.3,
    roofColor: '#b45309',
    wallColor: '#e7d5b8',
    accentColor: '#f59e0b',
  },
  restaurant: {
    id: 'restaurant',
    name: '레스토랑',
    shortName: '레스토랑',
    description: '배고픈 헌터에게 따뜻한 식사를 판매해 만복도를 회복시킵니다.',
    category: 'service',
    x: 845,
    y: 416,
    w: 112,
    h: 88,
    doorX: 901,
    doorY: 514,
    baseCost: 120,
    costScale: 1.75,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 16,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.2,
    roofColor: '#dc2626',
    wallColor: '#f3e1c8',
    accentColor: '#22c55e',
  },
  infirmary: {
    id: 'infirmary',
    name: '치료소',
    shortName: '치료소',
    description: '부상당한 헌터의 체력(HP)을 치료하고 치료비를 받습니다.',
    category: 'service',
    x: 1140,
    y: 416,
    w: 114,
    h: 86,
    doorX: 1197,
    doorY: 512,
    baseCost: 120,
    costScale: 1.75,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 18,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.4,
    roofColor: '#4f46e5',
    wallColor: '#f8fafc',
    accentColor: '#ef4444',
  },
  sanctuary: {
    id: 'sanctuary',
    name: '부활의 성소',
    shortName: '부활의 성소',
    description: '천사 석상의 가호로 쓰러진 헌터를 빠르게 부활시키고 마을 전체에 공/방 축복을 내립니다.',
    category: 'core',
    x: 1465,
    y: 410,
    w: 104,
    h: 96,
    doorX: 1517,
    doorY: 516,
    baseCost: 400,
    costScale: 2.0,
    maxLevel: 12,
    unlockTownHallLevel: 1,
    roofColor: '#cbd5e1',
    wallColor: '#94a3b8',
    accentColor: '#fde047',
  },

  // Lower Row (matching image.png: 대장간, 강화 제련소, 아카데미, 지하던전 입구, 콜로세움)
  forge: {
    id: 'forge',
    name: '대장간',
    shortName: '대장간',
    description: '무기·방어구·장신구·벨트(8부위)와 유니크 장비를 제작합니다.',
    category: 'craft',
    x: 565,
    y: 625,
    w: 108,
    h: 84,
    doorX: 619,
    doorY: 719,
    baseCost: 220,
    costScale: 1.9,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    roofColor: '#b91c1c',
    wallColor: '#d6ccc2',
    accentColor: '#f97316',
  },
  anvil: {
    id: 'anvil',
    name: '강화 제련소',
    shortName: '강화 제련소',
    description: '장비 +1~+20 강화, 신성 강화(+5), 장비 개량, 룬 장착 및 카오스 큐브 계승을 수행합니다.',
    category: 'craft',
    x: 775,
    y: 625,
    w: 108,
    h: 84,
    doorX: 829,
    doorY: 719,
    baseCost: 350,
    costScale: 1.95,
    maxLevel: 15,
    unlockTownHallLevel: 2,
    roofColor: '#334155',
    wallColor: '#94a3b8',
    accentColor: '#38bdf8',
  },
  academy: {
    id: 'academy',
    name: '아카데미',
    shortName: '아카데미',
    description: '직업별 액티브/패시브/초월 스킬과 비법서를 교육하는 아카데미입니다.',
    category: 'craft',
    x: 985,
    y: 622,
    w: 112,
    h: 86,
    doorX: 1041,
    doorY: 718,
    baseCost: 300,
    costScale: 1.9,
    maxLevel: 10,
    unlockTownHallLevel: 1,
    roofColor: '#16a34a',
    wallColor: '#f1f5f9',
    accentColor: '#fb923c',
  },
  dungeon_gate: {
    id: 'dungeon_gate',
    name: '지하던전 입구',
    shortName: '지하던전 입구',
    description: '지하 350층 던전으로 들어가는 동굴 입구. 피닉스 깃털, 보석, 강화석, 마일스톤 투구를 획득합니다.',
    category: 'combat',
    x: 1275,
    y: 625,
    w: 116,
    h: 84,
    doorX: 1333,
    doorY: 719,
    baseCost: 500,
    costScale: 2.1,
    maxLevel: 10,
    unlockTownHallLevel: 2,
    roofColor: '#52525b',
    wallColor: '#71717a',
    accentColor: '#c084fc',
  },
  colosseum: {
    id: 'colosseum',
    name: '콜로세움',
    shortName: '콜로세움',
    description: '1,000명 AI 촌장들과 5대5 결투를 벌여 랭킹을 올리고 영구 공격력 칭호를 얻습니다.',
    category: 'combat',
    x: 1495,
    y: 618,
    w: 124,
    h: 92,
    doorX: 1557,
    doorY: 720,
    baseCost: 600,
    costScale: 2.1,
    maxLevel: 10,
    unlockTownHallLevel: 2,
    roofColor: '#64748b',
    wallColor: '#94a3b8',
    accentColor: '#38bdf8',
  },
}

export const BUILDING_LIST = Object.values(BUILDINGS)

export interface HuntingZoneDef {
  id: HuntingZoneId
  index: 0 | 1 | 2 | 3 | 4
  name: string
  subtitle: string
  preTormentDesc: string
  specialtyTag: string
  levelGuide: string
  minRecLevel: number
  maxRecLevel: number
  minDifficultyIndex: number // 0 for zones 1-3, 4 (Torment) for zones 4-5
  x: number
  y: number
  w: number
  h: number
  groundColor: string
  borderColor: string
  maxMonsters: number
  xpMult: number
  goldMult: number
  stoneDropMult: number
  hornDropMult: number
}

// 5 Hunting Zones arrayed cleanly BELOW Town (Middle Row: Zones 1-3, Bottom Row: Torment Zones 4-5)
export const HUNTING_ZONES: Record<HuntingZoneId, HuntingZoneDef> = {
  zone_1: {
    id: 'zone_1',
    index: 0,
    name: 'I. 침략의 땅',
    subtitle: '오크·야수 계열 · 고행 진입 시 [EXP +35%] 고속 환생 렙업 성지로 각성 (재료 A)',
    preTormentDesc: '오크·야수 계열 · 권장 Lv.1~35 (Lv.36 이상 사냥 시 EXP 감소 · 저레벨 디버프 없음)',
    specialtyTag: 'EXP +35% · 재료 A',
    levelGuide: 'Lv.1 ~ 35',
    minRecLevel: 1,
    maxRecLevel: 35,
    minDifficultyIndex: 0,
    x: 140,
    y: 1080,
    w: 560,
    h: 450,
    groundColor: '#2d3b27',
    borderColor: '#4d6b3f',
    maxMonsters: 8,
    xpMult: 1.35,
    goldMult: 1.0,
    stoneDropMult: 1.0,
    hornDropMult: 0.25,
  },
  zone_2: {
    id: 'zone_2',
    index: 1,
    name: 'II. 망자의 땅',
    subtitle: '언데드 계열 · 중앙에 [마왕성 입구 포탈] 위치 · 고행 진입 시 [골드 +50% · 강화석 2배] 활성 (재료 B)',
    preTormentDesc: '언데드 계열 · 권장 Lv.36~68 (Lv.69 이상 EXP 감소) · 내부에 마왕성 입구 포탈 위치',
    specialtyTag: '골드 +50% · 강화석 2x · 마왕성 포탈',
    levelGuide: 'Lv.36 ~ 68',
    minRecLevel: 36,
    maxRecLevel: 68,
    minDifficultyIndex: 0,
    x: 840,
    y: 1080,
    w: 560,
    h: 450,
    groundColor: '#3a2c24',
    borderColor: '#7c5838',
    maxMonsters: 7,
    xpMult: 1.0,
    goldMult: 1.5,
    stoneDropMult: 2.0,
    hornDropMult: 0.45,
  },
  zone_3: {
    id: 'zone_3',
    index: 2,
    name: 'III. 파멸의 땅',
    subtitle: '악마 계열 · 위쪽에 [필드 보스 제단] 인접 · 고행 진입 시 [보스 뿔 조각 2.2배] 활성 (재료 C)',
    preTormentDesc: '악마 계열 · 권장 Lv.69~100 (마을~파멸의 땅 사이 위쪽에 필드 보스 존 위치)',
    specialtyTag: '보스 뿔 조각 2.2x · 재료 C',
    levelGuide: 'Lv.69 ~ 100',
    minRecLevel: 69,
    maxRecLevel: 100,
    minDifficultyIndex: 0,
    x: 1540,
    y: 1080,
    w: 560,
    h: 450,
    groundColor: '#352225',
    borderColor: '#882d39',
    maxMonsters: 7,
    xpMult: 1.05,
    goldMult: 1.1,
    stoneDropMult: 1.2,
    hornDropMult: 2.2,
  },
  zone_4: {
    id: 'zone_4',
    index: 3,
    name: 'IV. 심연의 틈',
    subtitle: '고행 해금 · 레벨캡 없음 · 어둠의 영혼 직접 드랍 & 보석/축복석/성격비약 희귀 파밍',
    preTormentDesc: '고행(Torment) 진입 시 봉인 해제 + 5대 사냥터 특화 효과 활성화',
    specialtyTag: '어둠의 영혼 · 보석/축복석',
    levelGuide: '고행+ (레벨캡 없음)',
    minRecLevel: 1,
    maxRecLevel: 999,
    minDifficultyIndex: 4,
    x: 400,
    y: 1620,
    w: 640,
    h: 430,
    groundColor: '#1d2b3a',
    borderColor: '#0284c7',
    maxMonsters: 7,
    xpMult: 1.1,
    goldMult: 1.15,
    stoneDropMult: 1.4,
    hornDropMult: 0.6,
  },
  zone_5: {
    id: 'zone_5',
    index: 4,
    name: 'V. 태초의 격전지',
    subtitle: '고행 해금 최정예 구역 · 레벨캡 없음 · 파라곤 인장, 보스 재료, 극저확률(0.8~1.5%) 완제품 직드랍!',
    preTormentDesc: '고행(Torment) 진입 시 봉인 해제 + 최정예 완제품 파밍 구역 개방',
    specialtyTag: '파라곤 인장 · 정예 완제품',
    levelGuide: '고행+ 최정예',
    minRecLevel: 1,
    maxRecLevel: 999,
    minDifficultyIndex: 4,
    x: 1200,
    y: 1620,
    w: 640,
    h: 430,
    groundColor: '#381d1a',
    borderColor: '#d97706',
    maxMonsters: 5,
    xpMult: 1.3,
    goldMult: 1.4,
    stoneDropMult: 1.8,
    hornDropMult: 1.2,
  },
}

export const HUNTING_ZONE_LIST = Object.values(HUNTING_ZONES)

export function isZoneUnlocked(zoneId: HuntingZoneId, difficultyIndex: number): boolean {
  return difficultyIndex >= HUNTING_ZONES[zoneId].minDifficultyIndex
}

export function isZoneSpecialtyActive(difficultyIndex: number): boolean {
  return difficultyIndex >= 4
}

export function getZoneXpPenaltyMultiplier(
  hunterLevel: number,
  zoneId: HuntingZoneId,
  difficultyIndex: number
): number {
  if (difficultyIndex >= 4) return 1.0
  const zone = HUNTING_ZONES[zoneId]
  if (!zone) return 1.0
  if (hunterLevel <= zone.maxRecLevel) return 1.0
  const over = hunterLevel - zone.maxRecLevel
  if (over <= 5) return 0.55
  if (over <= 15) return 0.25
  return 0.1
}

export function getBuildingUpgradeCost(id: BuildingId, currentLevel: number): number {
  const def = BUILDINGS[id]
  return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel))
}

export function getMaxHunterCapacity(townHallLevel: number): number {
  return Math.min(20, 5 + townHallLevel)
}

export function getServicePrice(id: BuildingId, level: number, difficultyIndex: number): number {
  const def = BUILDINGS[id]
  const base = def.serviceCostBase ?? 15
  const diffMult = Math.pow(1.65, difficultyIndex)
  return Math.floor(base * (1 + (level - 1) * 0.28) * diffMult)
}

export function getServiceRestoreAmount(id: BuildingId, level: number): number {
  const def = BUILDINGS[id]
  const base = def.serviceRestoreBase ?? 60
  return Math.min(100, base + (level - 1) * 6)
}
