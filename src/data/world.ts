import type { BuildingId, HuntingZoneId } from '../types/game'

export const WORLD_WIDTH = 2640
export const WORLD_HEIGHT = 1520

export const TOWN_BOUNDS = {
  x: 560,
  y: 380,
  w: 1000,
  h: 690,
}

export const WAITING_GATE_POS = { x: 1060, y: 1115 }

export const BOSS_ARENA = {
  x: 840,
  y: 75,
  w: 440,
  h: 220,
  spawnX: 1060,
  spawnY: 175,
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

export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  town_hall: {
    id: 'town_hall',
    name: '타운홀 (촌장실)',
    shortName: '타운홀',
    description: '마을의 심장. 업그레이드 시 최대 헌터 정원, 건물 최대 레벨, 마을 수입 보너스가 증가합니다.',
    category: 'core',
    x: 1000,
    y: 440,
    w: 120,
    h: 92,
    doorX: 1060,
    doorY: 542,
    baseCost: 250,
    costScale: 2.05,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    roofColor: '#9b2c2c',
    wallColor: '#e2d5bc',
    accentColor: '#eab308',
  },
  infirmary: {
    id: 'infirmary',
    name: '치료소',
    shortName: '치료소',
    description: '부상당한 헌터의 체력(HP)을 회복시키고 치료비를 받습니다.',
    category: 'service',
    x: 750,
    y: 555,
    w: 94,
    h: 76,
    doorX: 797,
    doorY: 642,
    baseCost: 120,
    costScale: 1.75,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 18,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.4,
    roofColor: '#be123c',
    wallColor: '#f1ebe1',
    accentColor: '#fb7185',
  },
  restaurant: {
    id: 'restaurant',
    name: '식당',
    shortName: '식당',
    description: '배고픈 헌터에게 따뜻한 식사를 팔아 만복도를 회복시킵니다.',
    category: 'service',
    x: 1275,
    y: 555,
    w: 94,
    h: 76,
    doorX: 1322,
    doorY: 642,
    baseCost: 120,
    costScale: 1.75,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 16,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.2,
    roofColor: '#c2410c',
    wallColor: '#ebd9bd',
    accentColor: '#fb923c',
  },
  tavern: {
    id: 'tavern',
    name: '주점',
    shortName: '주점',
    description: '지친 헌터에게 시원한 맥주를 팔아 기분(스트레스)을 회복시킵니다.',
    category: 'service',
    x: 750,
    y: 755,
    w: 94,
    h: 76,
    doorX: 797,
    doorY: 842,
    baseCost: 140,
    costScale: 1.78,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 20,
    serviceRestoreBase: 65,
    serviceDurationSec: 2.3,
    roofColor: '#92400e',
    wallColor: '#dfd0b8',
    accentColor: '#f59e0b',
  },
  inn: {
    id: 'inn',
    name: '여관',
    shortName: '여관',
    description: '피곤한 헌터가 잠을 자며 기력(스태미나)을 완전히 회복합니다.',
    category: 'service',
    x: 1275,
    y: 755,
    w: 94,
    h: 76,
    doorX: 1322,
    doorY: 842,
    baseCost: 140,
    costScale: 1.78,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceCostBase: 22,
    serviceRestoreBase: 70,
    serviceDurationSec: 2.6,
    roofColor: '#1d4ed8',
    wallColor: '#e7dfd1',
    accentColor: '#60a5fa',
  },
  trading_post: {
    id: 'trading_post',
    name: '교역소',
    shortName: '교역소',
    description: '헌터가 사냥해 온 몬스터 재료를 마을이 매입합니다. 레벨이 높을수록 재료 보너스 획득량이 증가합니다.',
    category: 'core',
    x: 1010,
    y: 690,
    w: 100,
    h: 82,
    doorX: 1060,
    doorY: 784,
    baseCost: 180,
    costScale: 1.85,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    serviceDurationSec: 1.4,
    roofColor: '#b45309',
    wallColor: '#efe3cd',
    accentColor: '#facc15',
  },
  forge: {
    id: 'forge',
    name: '대장간',
    shortName: '대장간',
    description: '모은 재료로 무기·방어구·장신구를 제작합니다. 레벨이 높을수록 희귀 등급 등장 확률이 올라갑니다.',
    category: 'craft',
    x: 605,
    y: 655,
    w: 98,
    h: 80,
    doorX: 654,
    doorY: 746,
    baseCost: 220,
    costScale: 1.9,
    maxLevel: 15,
    unlockTownHallLevel: 1,
    roofColor: '#44403c',
    wallColor: '#a8a29e',
    accentColor: '#f97316',
  },
  anvil: {
    id: 'anvil',
    name: '강화소',
    shortName: '강화소',
    description: '장비를 +1 ~ +20까지 강화합니다. 레벨이 높을수록 강화 성공 확률 보너스를 제공합니다.',
    category: 'craft',
    x: 1418,
    y: 655,
    w: 98,
    h: 80,
    doorX: 1467,
    doorY: 746,
    baseCost: 350,
    costScale: 1.95,
    maxLevel: 15,
    unlockTownHallLevel: 2,
    roofColor: '#374151',
    wallColor: '#9ca3af',
    accentColor: '#38bdf8',
  },
  academy: {
    id: 'academy',
    name: '기술학교',
    shortName: '기술학교',
    description: '직업별 액티브/패시브/초월 스킬을 해금하고 강화합니다.',
    category: 'craft',
    x: 865,
    y: 455,
    w: 92,
    h: 74,
    doorX: 911,
    doorY: 539,
    baseCost: 300,
    costScale: 1.9,
    maxLevel: 10,
    unlockTownHallLevel: 1,
    roofColor: '#0f766e',
    wallColor: '#e2e8f0',
    accentColor: '#2dd4bf',
  },
  training: {
    id: 'training',
    name: '수련장',
    shortName: '수련장',
    description: '모든 헌터의 획득 경험치를 증가시키고, 2·3·4차 파라곤 전직 및 무한 환생을 수행합니다.',
    category: 'combat',
    x: 1165,
    y: 455,
    w: 92,
    h: 74,
    doorX: 1211,
    doorY: 539,
    baseCost: 320,
    costScale: 1.92,
    maxLevel: 12,
    unlockTownHallLevel: 1,
    roofColor: '#7c2d12',
    wallColor: '#d6c7b2',
    accentColor: '#ef4444',
  },
  sanctuary: {
    id: 'sanctuary',
    name: '부활의 신전',
    shortName: '신전',
    description: '쓰러진 헌터를 빠르게 부활시키고 마을 전체 헌터에게 공격력/방어력 축복을 내립니다.',
    category: 'core',
    x: 1012,
    y: 895,
    w: 96,
    h: 82,
    doorX: 1060,
    doorY: 986,
    baseCost: 400,
    costScale: 2.0,
    maxLevel: 12,
    unlockTownHallLevel: 1,
    roofColor: '#0369a1',
    wallColor: '#f8fafc',
    accentColor: '#fde047',
  },
  dungeon_gate: {
    id: 'dungeon_gate',
    name: '지하 던전',
    shortName: '던전',
    description: '정예 5인 파티로 지하 던전을 공략하여 보석, 강화석, 축복석을 대량 획득합니다.',
    category: 'combat',
    x: 610,
    y: 895,
    w: 98,
    h: 82,
    doorX: 659,
    doorY: 986,
    baseCost: 500,
    costScale: 2.1,
    maxLevel: 10,
    unlockTownHallLevel: 2,
    roofColor: '#27272a',
    wallColor: '#52525b',
    accentColor: '#f59e0b',
  },
  colosseum: {
    id: 'colosseum',
    name: '콜로세움',
    shortName: '콜로세움',
    description: '1,000명 AI 촌장들과 5대5 결투를 벌여 랭킹을 올리고 영구 공격력 칭호를 얻습니다.',
    category: 'combat',
    x: 1412,
    y: 895,
    w: 98,
    h: 82,
    doorX: 1461,
    doorY: 986,
    baseCost: 600,
    costScale: 2.1,
    maxLevel: 10,
    unlockTownHallLevel: 2,
    roofColor: '#991b1b',
    wallColor: '#e7e5e4',
    accentColor: '#fbbf24',
  },
}

export const BUILDING_LIST = Object.values(BUILDINGS)

export interface HuntingZoneDef {
  id: HuntingZoneId
  index: 0 | 1 | 2 | 3 | 4
  name: string
  subtitle: string
  specialtyTag: string
  levelGuide: string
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

export const HUNTING_ZONES: Record<HuntingZoneId, HuntingZoneDef> = {
  zone_1: {
    id: 'zone_1',
    index: 0,
    name: '제1사냥터 · 침략의 땅',
    subtitle: '초반 입문 & 고행 이후 고속 환생 렙업 성지 (경험치 +35%, 재료 A)',
    specialtyTag: 'EXP +35% · 재료 A',
    levelGuide: 'Lv.1 ~ 35',
    minDifficultyIndex: 0,
    x: 70,
    y: 130,
    w: 400,
    h: 530,
    groundColor: '#2d3b27',
    borderColor: '#4d6b3f',
    maxMonsters: 8,
    xpMult: 1.35,
    goldMult: 1.0,
    stoneDropMult: 1.0,
    hornDropMult: 0.2,
  },
  zone_2: {
    id: 'zone_2',
    index: 1,
    name: '제2사냥터 · 망자의 땅',
    subtitle: '골드 +50% & 강화석 드랍률 2배 광산 (재료 B 집중)',
    specialtyTag: '골드 +50% · 강화석 2x',
    levelGuide: 'Lv.36 ~ 68',
    minDifficultyIndex: 0,
    x: 1650,
    y: 130,
    w: 400,
    h: 530,
    groundColor: '#3a2c24',
    borderColor: '#7c5838',
    maxMonsters: 7,
    xpMult: 1.0,
    goldMult: 1.5,
    stoneDropMult: 2.0,
    hornDropMult: 0.4,
  },
  zone_3: {
    id: 'zone_3',
    index: 2,
    name: '제3사냥터 · 파멸의 땅',
    subtitle: '보스 소환 뿔피리 조각 집중 드랍 구역 (재료 C 집중)',
    specialtyTag: '보스 뿔 조각 · 재료 C',
    levelGuide: 'Lv.69 ~ 100',
    minDifficultyIndex: 0,
    x: 70,
    y: 830,
    w: 400,
    h: 540,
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
    name: '제4사냥터 · 심연의 틈',
    subtitle: '고행 해금 · 어둠의 영혼 직접 드랍 & 보석/축복석/성격비약 희귀 파밍',
    specialtyTag: '어둠의 영혼 · 보석/축복석',
    levelGuide: '고행+ (1환~)',
    minDifficultyIndex: 4,
    x: 1650,
    y: 830,
    w: 400,
    h: 540,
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
    name: '제5사냥터 · 태초의 격전지',
    subtitle: '고행 해금 최정예 구역 · 파라곤 인장, 보스 재료, 극저확률(0.8~1.5%) 완제품 직드랍!',
    specialtyTag: '파라곤 인장 · 정예 완제품',
    levelGuide: '고행+ 최정예',
    minDifficultyIndex: 4,
    x: 2140,
    y: 350,
    w: 420,
    h: 820,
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
