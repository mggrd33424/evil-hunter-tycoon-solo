import type {
  DifficultyId,
  EquipBonusStat,
  EquipSlot,
  HunterClass,
  ItemRarity,
  MonsterEntity,
} from '../types/game'

export interface MaterialDef {
  id: string
  name: string
  tierIndex: number
  kind: 'a' | 'b' | 'c' | 'boss'
  basePrice: number
  color: string
}

export interface MonsterTemplate {
  id: string
  name: string
  spriteType: MonsterEntity['spriteType']
  color: string
  accentColor: string
  hpMult: number
  atkMult: number
  defMult: number
  atkSpd: number
  size: number
}

export interface DifficultyDef {
  index: number
  id: DifficultyId
  name: string
  shortName: string
  color: string
  recommendedLevel: string
  reqTownHallLevel: number
  monsterScale: number
  xpScale: number
  goldScale: number
  equipSetName: string
  equipBaseScale: number
  materials: [MaterialDef, MaterialDef, MaterialDef, MaterialDef] // zone1, zone2, zone3, boss
  zoneMonsters: [MonsterTemplate, MonsterTemplate, MonsterTemplate]
  boss: MonsterTemplate
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    index: 0,
    id: 'easy',
    name: '쉬움',
    shortName: '쉬움',
    color: '#4ade80',
    recommendedLevel: 'Lv.1 ~ 30',
    reqTownHallLevel: 1,
    monsterScale: 1.0,
    xpScale: 1.0,
    goldScale: 1.0,
    equipSetName: '조잡한',
    equipBaseScale: 1.0,
    materials: [
      { id: 'mat_0_a', name: '부서진 뼈', tierIndex: 0, kind: 'a', basePrice: 12, color: '#e7e5e4' },
      { id: 'mat_0_b', name: '거친 가죽', tierIndex: 0, kind: 'b', basePrice: 18, color: '#a16207' },
      { id: 'mat_0_c', name: '저주받은 철편', tierIndex: 0, kind: 'c', basePrice: 26, color: '#94a3b8' },
      { id: 'mat_0_boss', name: '오우거 왕의 뿔', tierIndex: 0, kind: 'boss', basePrice: 120, color: '#f97316' },
    ],
    zoneMonsters: [
      { id: 'm0_1', name: '독성 슬라임', spriteType: 'slime', color: '#4ade80', accentColor: '#166534', hpMult: 1.0, atkMult: 1.0, defMult: 1.0, atkSpd: 0.75, size: 1.0 },
      { id: 'm0_2', name: '약탈자 고블린', spriteType: 'goblin', color: '#65a30d', accentColor: '#a16207', hpMult: 1.45, atkMult: 1.35, defMult: 1.2, atkSpd: 0.9, size: 1.05 },
      { id: 'm0_3', name: '해골 병사', spriteType: 'skeleton', color: '#e7e5e4', accentColor: '#78716c', hpMult: 2.0, atkMult: 1.75, defMult: 1.5, atkSpd: 0.95, size: 1.1 },
    ],
    boss: {
      id: 'boss_0',
      name: '폭군 오우거 족장',
      spriteType: 'boss_ogre',
      color: '#b45309',
      accentColor: '#dc2626',
      hpMult: 14,
      atkMult: 2.8,
      defMult: 2.2,
      atkSpd: 0.72,
      size: 1.9,
    },
  },
  {
    index: 1,
    id: 'normal',
    name: '보통',
    shortName: '보통',
    color: '#38bdf8',
    recommendedLevel: 'Lv.30 ~ 55',
    reqTownHallLevel: 3,
    monsterScale: 3.1,
    xpScale: 2.7,
    goldScale: 2.6,
    equipSetName: '강철',
    equipBaseScale: 2.2,
    materials: [
      { id: 'mat_1_a', name: '늑대 송곳니', tierIndex: 1, kind: 'a', basePrice: 32, color: '#cbd5e1' },
      { id: 'mat_1_b', name: '강철 광석', tierIndex: 1, kind: 'b', basePrice: 48, color: '#60a5fa' },
      { id: 'mat_1_c', name: '마력 파편', tierIndex: 1, kind: 'c', basePrice: 68, color: '#38bdf8' },
      { id: 'mat_1_boss', name: '리치의 영혼석', tierIndex: 1, kind: 'boss', basePrice: 320, color: '#0ea5e9' },
    ],
    zoneMonsters: [
      { id: 'm1_1', name: '광포한 늑대', spriteType: 'wolf', color: '#64748b', accentColor: '#f8fafc', hpMult: 1.0, atkMult: 1.1, defMult: 1.0, atkSpd: 1.05, size: 1.05 },
      { id: 'm1_2', name: '오크 전사', spriteType: 'orc', color: '#3f6212', accentColor: '#b91c1c', hpMult: 1.5, atkMult: 1.4, defMult: 1.35, atkSpd: 0.85, size: 1.15 },
      { id: 'm1_3', name: '석상 가고일', spriteType: 'gargoyle', color: '#78716c', accentColor: '#38bdf8', hpMult: 2.1, atkMult: 1.8, defMult: 1.65, atkSpd: 0.92, size: 1.15 },
    ],
    boss: {
      id: 'boss_1',
      name: '망자의 대주교 리치',
      spriteType: 'boss_lich',
      color: '#1e3a8a',
      accentColor: '#38bdf8',
      hpMult: 16,
      atkMult: 3.1,
      defMult: 2.4,
      atkSpd: 0.82,
      size: 1.95,
    },
  },
  {
    index: 2,
    id: 'hard',
    name: '어려움',
    shortName: '어려움',
    color: '#fb923c',
    recommendedLevel: 'Lv.55 ~ 80',
    reqTownHallLevel: 5,
    monsterScale: 8.5,
    xpScale: 6.8,
    goldScale: 6.5,
    equipSetName: '흑요석',
    equipBaseScale: 4.6,
    materials: [
      { id: 'mat_2_a', name: '흑요석 조각', tierIndex: 2, kind: 'a', basePrice: 80, color: '#475569' },
      { id: 'mat_2_b', name: '화염 정수', tierIndex: 2, kind: 'b', basePrice: 120, color: '#f97316' },
      { id: 'mat_2_c', name: '악마의 발톱', tierIndex: 2, kind: 'c', basePrice: 170, color: '#ef4444' },
      { id: 'mat_2_boss', name: '염마의 심장', tierIndex: 2, kind: 'boss', basePrice: 850, color: '#dc2626' },
    ],
    zoneMonsters: [
      { id: 'm2_1', name: '용암 슬라임', spriteType: 'slime', color: '#ea580c', accentColor: '#fef08a', hpMult: 1.05, atkMult: 1.1, defMult: 1.1, atkSpd: 0.85, size: 1.05 },
      { id: 'm2_2', name: '암흑 오크 대장', spriteType: 'orc', color: '#7f1d1d', accentColor: '#f59e0b', hpMult: 1.55, atkMult: 1.45, defMult: 1.4, atkSpd: 0.9, size: 1.18 },
      { id: 'm2_3', name: '지옥의 임프마', spriteType: 'demon', color: '#b91c1c', accentColor: '#fbbf24', hpMult: 2.15, atkMult: 1.9, defMult: 1.6, atkSpd: 1.02, size: 1.15 },
    ],
    boss: {
      id: 'boss_2',
      name: '지옥불 드래곤 로드',
      spriteType: 'boss_dragon',
      color: '#991b1b',
      accentColor: '#fb923c',
      hpMult: 18,
      atkMult: 3.3,
      defMult: 2.6,
      atkSpd: 0.86,
      size: 2.1,
    },
  },
  {
    index: 3,
    id: 'nightmare',
    name: '달인',
    shortName: '달인',
    color: '#ef4444',
    recommendedLevel: 'Lv.80 ~ 100',
    reqTownHallLevel: 7,
    monsterScale: 22.0,
    xpScale: 16.0,
    goldScale: 15.0,
    equipSetName: '고대',
    equipBaseScale: 9.5,
    materials: [
      { id: 'mat_3_a', name: '고대 룬석', tierIndex: 3, kind: 'a', basePrice: 190, color: '#eab308' },
      { id: 'mat_3_b', name: '미스릴 원석', tierIndex: 3, kind: 'b', basePrice: 280, color: '#2dd4bf' },
      { id: 'mat_3_c', name: '심연의 결정', tierIndex: 3, kind: 'c', basePrice: 410, color: '#e11d48' },
      { id: 'mat_3_boss', name: '고대신의 왕관편', tierIndex: 3, kind: 'boss', basePrice: 2100, color: '#facc15' },
    ],
    zoneMonsters: [
      { id: 'm3_1', name: '고대 해골기사', spriteType: 'skeleton', color: '#facc15', accentColor: '#991b1b', hpMult: 1.1, atkMult: 1.15, defMult: 1.15, atkSpd: 0.98, size: 1.1 },
      { id: 'm3_2', name: '룬 골렘', spriteType: 'golem', color: '#57534e', accentColor: '#2dd4bf', hpMult: 1.65, atkMult: 1.45, defMult: 1.65, atkSpd: 0.78, size: 1.25 },
      { id: 'm3_3', name: '타락한 데몬나이트', spriteType: 'demon', color: '#581c87', accentColor: '#f43f5e', hpMult: 2.25, atkMult: 1.95, defMult: 1.75, atkSpd: 1.04, size: 1.2 },
    ],
    boss: {
      id: 'boss_3',
      name: '심연의 대군주 바알',
      spriteType: 'boss_ogre',
      color: '#4c1d95',
      accentColor: '#f43f5e',
      hpMult: 20,
      atkMult: 3.6,
      defMult: 2.9,
      atkSpd: 0.9,
      size: 2.15,
    },
  },
  {
    index: 4,
    id: 'torment',
    name: '고행',
    shortName: '고행',
    color: '#f59e0b',
    recommendedLevel: '1환 이상',
    reqTownHallLevel: 9,
    monsterScale: 58.0,
    xpScale: 38.0,
    goldScale: 36.0,
    equipSetName: '원시',
    equipBaseScale: 19.5,
    materials: [
      { id: 'mat_4_a', name: '원시 비늘', tierIndex: 4, kind: 'a', basePrice: 460, color: '#fbbf24' },
      { id: 'mat_4_b', name: '피의 루비', tierIndex: 4, kind: 'b', basePrice: 680, color: '#ef4444' },
      { id: 'mat_4_c', name: '혼돈의 핵', tierIndex: 4, kind: 'c', basePrice: 980, color: '#f97316' },
      { id: 'mat_4_boss', name: '원시룡의 역린', tierIndex: 4, kind: 'boss', basePrice: 4900, color: '#fde047' },
    ],
    zoneMonsters: [
      { id: 'm4_1', name: '고행의 늑대군주', spriteType: 'wolf', color: '#991b1b', accentColor: '#fbbf24', hpMult: 1.15, atkMult: 1.2, defMult: 1.2, atkSpd: 1.12, size: 1.12 },
      { id: 'm4_2', name: '원시 석상 수호자', spriteType: 'golem', color: '#92400e', accentColor: '#fde047', hpMult: 1.7, atkMult: 1.55, defMult: 1.7, atkSpd: 0.85, size: 1.28 },
      { id: 'm4_3', name: '공허의 사신', spriteType: 'gargoyle', color: '#1e1b4b', accentColor: '#f59e0b', hpMult: 2.35, atkMult: 2.0, defMult: 1.85, atkSpd: 1.06, size: 1.22 },
    ],
    boss: {
      id: 'boss_4',
      name: '종말의 흑룡 파프니르',
      spriteType: 'boss_dragon',
      color: '#1c1917',
      accentColor: '#f59e0b',
      hpMult: 23,
      atkMult: 3.9,
      defMult: 3.2,
      atkSpd: 0.94,
      size: 2.25,
    },
  },
  {
    index: 5,
    id: 'boost1',
    name: '고행 부스트 I',
    shortName: '부스트 I',
    color: '#eab308',
    recommendedLevel: '2환 이상',
    reqTownHallLevel: 11,
    monsterScale: 145.0,
    xpScale: 85.0,
    goldScale: 82.0,
    equipSetName: '혼돈',
    equipBaseScale: 39.0,
    materials: [
      { id: 'mat_5_a', name: '혼돈의 뼈', tierIndex: 5, kind: 'a', basePrice: 1100, color: '#f97316' },
      { id: 'mat_5_b', name: '성화 강철', tierIndex: 5, kind: 'b', basePrice: 1650, color: '#facc15' },
      { id: 'mat_5_c', name: '천사의 깃털', tierIndex: 5, kind: 'c', basePrice: 2400, color: '#fef08a' },
      { id: 'mat_5_boss', name: '타락천사의 성배', tierIndex: 5, kind: 'boss', basePrice: 12000, color: '#fbbf24' },
    ],
    zoneMonsters: [
      { id: 'm5_1', name: '혼돈의 전사', spriteType: 'orc', color: '#9a3412', accentColor: '#fef08a', hpMult: 1.2, atkMult: 1.25, defMult: 1.25, atkSpd: 1.0, size: 1.18 },
      { id: 'm5_2', name: '황금 골렘', spriteType: 'golem', color: '#b45309', accentColor: '#fef9c3', hpMult: 1.75, atkMult: 1.6, defMult: 1.8, atkSpd: 0.88, size: 1.3 },
      { id: 'm5_3', name: '아크데몬', spriteType: 'demon', color: '#7f1d1d', accentColor: '#fde047', hpMult: 2.45, atkMult: 2.1, defMult: 1.95, atkSpd: 1.1, size: 1.25 },
    ],
    boss: {
      id: 'boss_5',
      name: '타락한 대천사 루시퍼',
      spriteType: 'boss_lich',
      color: '#7c2d12',
      accentColor: '#fde047',
      hpMult: 26,
      atkMult: 4.2,
      defMult: 3.5,
      atkSpd: 1.0,
      size: 2.25,
    },
  },
  {
    index: 6,
    id: 'boost2',
    name: '고행 부스트 II',
    shortName: '부스트 II',
    color: '#fb7185',
    recommendedLevel: '3환 이상',
    reqTownHallLevel: 13,
    monsterScale: 360.0,
    xpScale: 190.0,
    goldScale: 185.0,
    equipSetName: '성광',
    equipBaseScale: 78.0,
    materials: [
      { id: 'mat_6_a', name: '성광 수정', tierIndex: 6, kind: 'a', basePrice: 2600, color: '#fda4af' },
      { id: 'mat_6_b', name: '별빛 금속', tierIndex: 6, kind: 'b', basePrice: 3900, color: '#38bdf8' },
      { id: 'mat_6_c', name: '초월의 정수', tierIndex: 6, kind: 'c', basePrice: 5600, color: '#fb7185' },
      { id: 'mat_6_boss', name: '가브리엘의 인장', tierIndex: 6, kind: 'boss', basePrice: 28000, color: '#f43f5e' },
    ],
    zoneMonsters: [
      { id: 'm6_1', name: '성광 수호병', spriteType: 'skeleton', color: '#fda4af', accentColor: '#facc15', hpMult: 1.25, atkMult: 1.3, defMult: 1.3, atkSpd: 1.05, size: 1.15 },
      { id: 'm6_2', name: '별빛 거신', spriteType: 'golem', color: '#1e3a8a', accentColor: '#fda4af', hpMult: 1.85, atkMult: 1.65, defMult: 1.85, atkSpd: 0.9, size: 1.32 },
      { id: 'm6_3', name: '심연 화신', spriteType: 'demon', color: '#881337', accentColor: '#38bdf8', hpMult: 2.55, atkMult: 2.2, defMult: 2.0, atkSpd: 1.14, size: 1.28 },
    ],
    boss: {
      id: 'boss_6',
      name: '차원 파괴룡 아포칼립스',
      spriteType: 'boss_dragon',
      color: '#881337',
      accentColor: '#38bdf8',
      hpMult: 30,
      atkMult: 4.5,
      defMult: 3.8,
      atkSpd: 1.05,
      size: 2.35,
    },
  },
  {
    index: 7,
    id: 'boost3',
    name: '고행 부스트 III',
    shortName: '부스트 III',
    color: '#f43f5e',
    recommendedLevel: '4~5환 종결',
    reqTownHallLevel: 15,
    monsterScale: 880.0,
    xpScale: 420.0,
    goldScale: 410.0,
    equipSetName: '심연',
    equipBaseScale: 160.0,
    materials: [
      { id: 'mat_7_a', name: '심연의 파편', tierIndex: 7, kind: 'a', basePrice: 6200, color: '#f43f5e' },
      { id: 'mat_7_b', name: '영원의 흑금', tierIndex: 7, kind: 'b', basePrice: 9400, color: '#fbbf24' },
      { id: 'mat_7_c', name: '마왕의 권능', tierIndex: 7, kind: 'c', basePrice: 13500, color: '#e11d48' },
      { id: 'mat_7_boss', name: '어둠의 마왕 심장', tierIndex: 7, kind: 'boss', basePrice: 68000, color: '#ef4444' },
    ],
    zoneMonsters: [
      { id: 'm7_1', name: '마왕군 친위대', spriteType: 'orc', color: '#450a0a', accentColor: '#f43f5e', hpMult: 1.3, atkMult: 1.35, defMult: 1.35, atkSpd: 1.1, size: 1.2 },
      { id: 'm7_2', name: '영원의 파괴신상', spriteType: 'golem', color: '#18181b', accentColor: '#ef4444', hpMult: 1.9, atkMult: 1.75, defMult: 1.9, atkSpd: 0.94, size: 1.35 },
      { id: 'm7_3', name: '진 마왕의 사도', spriteType: 'demon', color: '#09090b', accentColor: '#fbbf24', hpMult: 2.65, atkMult: 2.3, defMult: 2.1, atkSpd: 1.18, size: 1.3 },
    ],
    boss: {
      id: 'boss_7',
      name: '진·어둠의 마왕 디아블로',
      spriteType: 'boss_ogre',
      color: '#18181b',
      accentColor: '#ef4444',
      hpMult: 36,
      atkMult: 5.0,
      defMult: 4.2,
      atkSpd: 1.1,
      size: 2.45,
    },
  },
]

export const ALL_MATERIALS: Record<string, MaterialDef> = Object.fromEntries(
  DIFFICULTIES.flatMap((d) => d.materials.map((m) => [m.id, m]))
)

export interface EquipSlotDef {
  slot: EquipSlot
  name: string
  atkWeight: number
  defWeight: number
  hpWeight: number
  matAKind: 'a' | 'b' | 'c'
  matACount: number
  matBKind?: 'b' | 'c' | 'boss'
  matBCount?: number
  goldCostBase: number
  classSpecific?: boolean
}

export const EQUIP_SLOTS: Record<EquipSlot, EquipSlotDef> = {
  weapon: {
    slot: 'weapon',
    name: '무기',
    atkWeight: 32,
    defWeight: 0,
    hpWeight: 20,
    matAKind: 'a',
    matACount: 5,
    matBKind: 'b',
    matBCount: 3,
    goldCostBase: 140,
    classSpecific: true,
  },
  armor: {
    slot: 'armor',
    name: '갑옷',
    atkWeight: 0,
    defWeight: 18,
    hpWeight: 140,
    matAKind: 'a',
    matACount: 4,
    matBKind: 'b',
    matBCount: 4,
    goldCostBase: 130,
  },
  helm: {
    slot: 'helm',
    name: '투구',
    atkWeight: 4,
    defWeight: 12,
    hpWeight: 90,
    matAKind: 'a',
    matACount: 4,
    matBKind: 'c',
    matBCount: 2,
    goldCostBase: 110,
  },
  gloves: {
    slot: 'gloves',
    name: '장갑',
    atkWeight: 12,
    defWeight: 8,
    hpWeight: 55,
    matAKind: 'b',
    matACount: 4,
    matBKind: 'c',
    matBCount: 2,
    goldCostBase: 110,
  },
  boots: {
    slot: 'boots',
    name: '부츠',
    atkWeight: 6,
    defWeight: 10,
    hpWeight: 75,
    matAKind: 'b',
    matACount: 4,
    matBKind: 'c',
    matBCount: 2,
    goldCostBase: 110,
  },
  belt: {
    slot: 'belt',
    name: '벨트',
    atkWeight: 6,
    defWeight: 12,
    hpWeight: 155,
    matAKind: 'b',
    matACount: 5,
    matBKind: 'c',
    matBCount: 3,
    goldCostBase: 160,
  },
  necklace: {
    slot: 'necklace',
    name: '목걸이',
    atkWeight: 16,
    defWeight: 6,
    hpWeight: 105,
    matAKind: 'c',
    matACount: 5,
    matBKind: 'boss',
    matBCount: 1,
    goldCostBase: 220,
  },
  ring: {
    slot: 'ring',
    name: '반지',
    atkWeight: 20,
    defWeight: 4,
    hpWeight: 80,
    matAKind: 'c',
    matACount: 5,
    matBKind: 'boss',
    matBCount: 1,
    goldCostBase: 220,
  },
}

export const EQUIP_SLOT_LIST: EquipSlot[] = [
  'weapon',
  'armor',
  'helm',
  'gloves',
  'boots',
  'belt',
  'necklace',
  'ring',
]

export const CLASS_WEAPON_NAMES: Record<HunterClass, string> = {
  berserker: '대검',
  paladin: '전투망치',
  ranger: '장궁',
  sorcerer: '지팡이',
  dark_knight: '암흑창',
  gunner: '총기',
}

export const RARITY_META: Record<
  ItemRarity,
  { label: string; color: string; statMult: number; bonusCount: number }
> = {
  normal: { label: '노말', color: '#d6d3d1', statMult: 1.0, bonusCount: 1 },
  rare: { label: '레어', color: '#38bdf8', statMult: 1.18, bonusCount: 2 },
  superior: { label: '슈페리어', color: '#4ade80', statMult: 1.38, bonusCount: 2 },
  heroic: { label: '히어로', color: '#fb923c', statMult: 1.62, bonusCount: 3 },
  legendary: { label: '레전더리', color: '#facc15', statMult: 1.95, bonusCount: 4 },
  ancient: { label: '고대신화', color: '#f43f5e', statMult: 2.35, bonusCount: 4 },
}

export const BONUS_STAT_META: Record<
  EquipBonusStat['type'],
  { label: string; min: number; max: number; suffix: string }
> = {
  atkPct: { label: '공격력', min: 6, max: 26, suffix: '%' },
  defPct: { label: '방어력', min: 6, max: 26, suffix: '%' },
  hpPct: { label: '최대 체력', min: 8, max: 30, suffix: '%' },
  atkSpdPct: { label: '공격속도', min: 4, max: 16, suffix: '%' },
  critChance: { label: '치명타 확률', min: 3, max: 14, suffix: '%' },
  critDmg: { label: '치명타 피해', min: 10, max: 42, suffix: '%' },
  evaChance: { label: '회피율', min: 3, max: 14, suffix: '%' },
  lifesteal: { label: '생명력 흡수', min: 2, max: 10, suffix: '%' },
  bossDmgPct: { label: '보스 추가피해', min: 8, max: 35, suffix: '%' },
}

// +0 -> +20 enhancement success rate & stone cost
export function getEnhanceRule(currentLevel: number, anvilLevel: number) {
  const baseSuccess =
    currentLevel < 5
      ? 0.95 - currentLevel * 0.03
      : currentLevel < 10
        ? 0.78 - (currentLevel - 5) * 0.06
        : currentLevel < 15
          ? 0.5 - (currentLevel - 10) * 0.055
          : Math.max(0.12, 0.25 - (currentLevel - 15) * 0.03)
  const anvilBonus = (anvilLevel - 1) * 0.015
  const successRate = Math.min(0.99, baseSuccess + anvilBonus)
  const stoneCost = 1 + Math.floor(currentLevel * 0.9)
  const goldCost = Math.floor(80 * Math.pow(1.36, currentLevel))
  const canDowngrade = currentLevel >= 10
  return { successRate, stoneCost, goldCost, canDowngrade }
}

export const COLOSSEUM_TIERS = [
  { name: '브론즈 리그', color: '#cd7f32', powerReq: 900, gemReward: 25, coinReward: 40, atkBuffPct: 2 },
  { name: '실버 리그', color: '#cbd5e1', powerReq: 2800, gemReward: 40, coinReward: 65, atkBuffPct: 5 },
  { name: '골드 리그', color: '#facc15', powerReq: 8500, gemReward: 60, coinReward: 100, atkBuffPct: 9 },
  { name: '플래티넘 리그', color: '#2dd4bf', powerReq: 24000, gemReward: 90, coinReward: 150, atkBuffPct: 14 },
  { name: '다이아몬드 리그', color: '#38bdf8', powerReq: 68000, gemReward: 130, coinReward: 220, atkBuffPct: 20 },
  { name: '마스터 리그', color: '#fb923c', powerReq: 185000, gemReward: 190, coinReward: 320, atkBuffPct: 28 },
  { name: '챌린저 리그', color: '#f43f5e', powerReq: 480000, gemReward: 280, coinReward: 480, atkBuffPct: 40 },
]

export interface QuestDef {
  id: string
  title: string
  description: string
  repeatable?: boolean
  goalLabel: string
  rewardGold: number
  rewardGems: number
  rewardStones?: number
  rewardScroll?: { type: 'normal' | 'advanced' | 'arcane' | 'legendary'; count: number }
}

export const MAIN_QUESTS: QuestDef[] = [
  {
    id: 'q_recruit_4',
    title: '마을 재건의 첫걸음',
    description: '마을 헌터 4명 이상 보유하기',
    goalLabel: '헌터 4명',
    rewardGold: 400,
    rewardGems: 80,
    rewardScroll: { type: 'advanced', count: 2 },
  },
  {
    id: 'q_kill_30',
    title: '주변 몬스터 소탕',
    description: '몬스터 30마리 처치하기',
    goalLabel: '30마리 처치',
    rewardGold: 600,
    rewardGems: 60,
    rewardStones: 8,
  },
  {
    id: 'q_craft_5',
    title: '대장장이의 망치질',
    description: '대장간에서 장비 5회 제작하기',
    goalLabel: '장비 5개 제작',
    rewardGold: 800,
    rewardGems: 90,
    rewardStones: 12,
  },
  {
    id: 'q_townhall_3',
    title: '번영하는 촌장실',
    description: '타운홀 레벨 3 달성하기',
    goalLabel: '타운홀 Lv.3',
    rewardGold: 1500,
    rewardGems: 120,
    rewardScroll: { type: 'arcane', count: 1 },
  },
  {
    id: 'q_boss_1',
    title: '첫 필드 보스 토벌',
    description: '보스 뿔피리로 필드 보스를 소환해 처치하기',
    goalLabel: '필드 보스 1회 처치',
    rewardGold: 2500,
    rewardGems: 180,
    rewardScroll: { type: 'arcane', count: 2 },
  },
  {
    id: 'q_enhance_10',
    title: '전설의 대장장이',
    description: '장비 강화 10회 성공하기',
    goalLabel: '강화 10회 성공',
    rewardGold: 3200,
    rewardGems: 150,
    rewardStones: 25,
  },
  {
    id: 'q_diff_normal',
    title: '보통 난이도 입성',
    description: '마을 난이도를 [보통] 이상으로 승급하기',
    goalLabel: '보통 난이도 달성',
    rewardGold: 6000,
    rewardGems: 250,
    rewardScroll: { type: 'legendary', count: 1 },
  },
  {
    id: 'q_dungeon_10',
    title: '지하 미궁 탐험가',
    description: '지하 던전 10층 이상 돌파하기',
    goalLabel: '던전 10층 돌파',
    rewardGold: 5000,
    rewardGems: 220,
    rewardStones: 30,
  },
  {
    id: 'q_reincarnate_1',
    title: '초월의 시작, 첫 환생',
    description: 'Lv.100 헌터를 수련장에서 환생시키기',
    goalLabel: '환생 1회 달성',
    rewardGold: 15000,
    rewardGems: 400,
    rewardScroll: { type: 'legendary', count: 2 },
  },
  {
    id: 'q_diff_torment',
    title: '고행의 개척자',
    description: '마을 난이도 [고행] 달성하기',
    goalLabel: '고행 난이도 달성',
    rewardGold: 80000,
    rewardGems: 800,
    rewardScroll: { type: 'legendary', count: 3 },
  },
]
