import type { BuildingId, HuntingZoneId } from '../types/game'

export const WORLD_WIDTH = 2200
export const WORLD_HEIGHT = 1400

export const TOWN_BOUNDS = {
  x: 500,
  y: 350,
  w: 1000,
  h: 690,
}

export const WAITING_GATE_POS = { x: 1000, y: 1085 }

export const BOSS_ARENA = {
  x: 780,
  y: 70,
  w: 440,
  h: 220,
  spawnX: 1000,
  spawnY: 165,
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
    x: 940,
    y: 410,
    w: 120,
    h: 92,
    doorX: 1000,
    doorY: 512,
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
    x: 690,
    y: 525,
    w: 94,
    h: 76,
    doorX: 737,
    doorY: 612,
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
    x: 1215,
    y: 525,
    w: 94,
    h: 76,
    doorX: 1262,
    doorY: 612,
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
    x: 690,
    y: 725,
    w: 94,
    h: 76,
    doorX: 737,
    doorY: 812,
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
    x: 1215,
    y: 725,
    w: 94,
    h: 76,
    doorX: 1262,
    doorY: 812,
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
    x: 950,
    y: 660,
    w: 100,
    h: 82,
    doorX: 1000,
    doorY: 754,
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
    x: 545,
    y: 625,
    w: 98,
    h: 80,
    doorX: 594,
    doorY: 716,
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
    x: 1358,
    y: 625,
    w: 98,
    h: 80,
    doorX: 1407,
    doorY: 716,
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
    description: '직업별 액티브/패시브 스킬을 해금하고 강화합니다. 레벨이 높을수록 최대 스킬 레벨이 확장됩니다.',
    category: 'craft',
    x: 805,
    y: 425,
    w: 92,
    h: 74,
    doorX: 851,
    doorY: 509,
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
    description: '모든 헌터의 획득 경험치를 증가시키고, 2차/3차 전직 및 환생을 수행합니다.',
    category: 'combat',
    x: 1105,
    y: 425,
    w: 92,
    h: 74,
    doorX: 1151,
    doorY: 509,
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
    x: 952,
    y: 865,
    w: 96,
    h: 82,
    doorX: 1000,
    doorY: 956,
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
    description: '정예 5인 파티로 지하 100층 던전을 공략하여 보석, 강화석, 축복석을 대량 획득합니다.',
    category: 'combat',
    x: 550,
    y: 865,
    w: 98,
    h: 82,
    doorX: 599,
    doorY: 956,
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
    description: 'AI 라이벌 길드와 5대5 결투를 벌여 콜로세움 코인과 보석, 영구 공격력 칭호를 얻습니다.',
    category: 'combat',
    x: 1352,
    y: 865,
    w: 98,
    h: 82,
    doorX: 1401,
    doorY: 956,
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
  index: 0 | 1 | 2
  name: string
  subtitle: string
  x: number
  y: number
  w: number
  h: number
  groundColor: string
  borderColor: string
  maxMonsters: number
}

export const HUNTING_ZONES: Record<HuntingZoneId, HuntingZoneDef> = {
  zone_1: {
    id: 'zone_1',
    index: 0,
    name: '제1사냥터 · 오염된 숲',
    subtitle: '입문 사냥 구역 (재료 A 집중 드랍)',
    x: 70,
    y: 120,
    w: 380,
    h: 520,
    groundColor: '#2d3b27',
    borderColor: '#4d6b3f',
    maxMonsters: 7,
  },
  zone_2: {
    id: 'zone_2',
    index: 1,
    name: '제2사냥터 · 암흑 계곡',
    subtitle: '중급 사냥 구역 (재료 B 집중 드랍)',
    x: 1750,
    y: 120,
    w: 380,
    h: 520,
    groundColor: '#3a2c24',
    borderColor: '#6e4f3c',
    maxMonsters: 7,
  },
  zone_3: {
    id: 'zone_3',
    index: 2,
    name: '제3사냥터 · 마왕의 전초지',
    subtitle: '최상급 구역 (재료 C + 보스 뿔 조각)',
    x: 70,
    y: 790,
    w: 380,
    h: 520,
    groundColor: '#352225',
    borderColor: '#7c2d38',
    maxMonsters: 7,
  },
}

export const HUNTING_ZONE_LIST = Object.values(HUNTING_ZONES)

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
