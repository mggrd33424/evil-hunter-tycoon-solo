import type {
  HunterClass,
  HunterRank,
  HunterTrait,
  ScrollType,
  StatGrade,
} from '../types/game'

export interface ClassSkillDef {
  name: string
  description: string
  cooldown: number
  basePower: number // multiplier or bonus
  perLevel: number
  isAoe?: boolean
}

export interface ClassDefinition {
  id: HunterClass
  name: string
  role: string
  color: string
  accentColor: string
  range: number // attack distance in world units
  baseAtk: number
  baseDef: number
  baseHp: number
  baseAtkSpd: number
  baseCrit: number
  baseEva: number
  moveSpd: number
  tier2Name: string
  tier3A: { name: string; bonusDesc: string; atkMult: number; defMult: number; critAdd: number; atkSpdMult: number }
  tier3B: { name: string; bonusDesc: string; atkMult: number; defMult: number; critAdd: number; atkSpdMult: number }
  active1: ClassSkillDef
  active2: ClassSkillDef
  passive: { name: string; description: string; baseBonus: number; perLevel: number }
}

export const HUNTER_CLASSES: Record<HunterClass, ClassDefinition> = {
  berserker: {
    id: 'berserker',
    name: '버서커',
    role: '근접 폭딜 / 광폭화',
    color: '#dc2626',
    accentColor: '#fca5a5',
    range: 46,
    baseAtk: 28,
    baseDef: 11,
    baseHp: 210,
    baseAtkSpd: 1.05,
    baseCrit: 0.12,
    baseEva: 0.06,
    moveSpd: 118,
    tier2Name: '광전사',
    tier3A: {
      name: '파괴자',
      bonusDesc: '공격력 +35%, 치명타 +10%',
      atkMult: 1.35,
      defMult: 1.05,
      critAdd: 0.1,
      atkSpdMult: 1.08,
    },
    tier3B: {
      name: '듀얼리스트',
      bonusDesc: '공속 +30%, 공격력 +20%',
      atkMult: 1.2,
      defMult: 1.1,
      critAdd: 0.06,
      atkSpdMult: 1.3,
    },
    active1: {
      name: '회전 베기',
      description: '주변 몬스터에게 강력한 광역 물리 피해를 입힙니다.',
      cooldown: 6.5,
      basePower: 1.85,
      perLevel: 0.22,
      isAoe: true,
    },
    active2: {
      name: '분노의 일격',
      description: '단일 대상에게 치명적인 양손 도끼 내려찍기를 가합니다.',
      cooldown: 9.0,
      basePower: 2.7,
      perLevel: 0.3,
      isAoe: false,
    },
    passive: {
      name: '피의 갈증',
      description: '공격 시 피해량의 일부를 체력으로 흡수합니다.',
      baseBonus: 0.04,
      perLevel: 0.015,
    },
  },
  paladin: {
    id: 'paladin',
    name: '팔라딘',
    role: '탱커 / 성광 강타',
    color: '#d97706',
    accentColor: '#fde68a',
    range: 44,
    baseAtk: 20,
    baseDef: 22,
    baseHp: 280,
    baseAtkSpd: 0.92,
    baseCrit: 0.08,
    baseEva: 0.05,
    moveSpd: 108,
    tier2Name: '성기사',
    tier3A: {
      name: '인퀴지터',
      bonusDesc: '공격력 +30%, 방어력 +20%',
      atkMult: 1.3,
      defMult: 1.2,
      critAdd: 0.08,
      atkSpdMult: 1.1,
    },
    tier3B: {
      name: '실버가드',
      bonusDesc: '방어력 +45%, 공격력 +15%',
      atkMult: 1.15,
      defMult: 1.45,
      critAdd: 0.04,
      atkSpdMult: 1.05,
    },
    active1: {
      name: '심판의 망치',
      description: '성스러운 빛으로 주변 적들을 내려치고 체력을 소폭 회복합니다.',
      cooldown: 7.0,
      basePower: 1.75,
      perLevel: 0.2,
      isAoe: true,
    },
    active2: {
      name: '천상의 성역',
      description: '강력한 성광 폭발을 일으키고 자신의 HP 18%를 회복합니다.',
      cooldown: 10.5,
      basePower: 2.3,
      perLevel: 0.25,
      isAoe: true,
    },
    passive: {
      name: '신앙의 방패',
      description: '방어력과 최대 체력을 영구히 증폭시킵니다.',
      baseBonus: 0.12,
      perLevel: 0.045,
    },
  },
  ranger: {
    id: 'ranger',
    name: '레인저',
    role: '원거리 치명타 / 속사',
    color: '#16a34a',
    accentColor: '#86efac',
    range: 175,
    baseAtk: 24,
    baseDef: 10,
    baseHp: 175,
    baseAtkSpd: 1.28,
    baseCrit: 0.18,
    baseEva: 0.14,
    moveSpd: 126,
    tier2Name: '명사수',
    tier3A: {
      name: '스나이퍼',
      bonusDesc: '공격력 +30%, 치명타 +15%',
      atkMult: 1.3,
      defMult: 1.05,
      critAdd: 0.15,
      atkSpdMult: 1.12,
    },
    tier3B: {
      name: '아케인아처',
      bonusDesc: '공속 +28%, 공격력 +22%',
      atkMult: 1.22,
      defMult: 1.08,
      critAdd: 0.09,
      atkSpdMult: 1.28,
    },
    active1: {
      name: '연속 사격',
      description: '빠르게 3연발 관통 화살을 발사합니다.',
      cooldown: 5.5,
      basePower: 2.05,
      perLevel: 0.22,
      isAoe: false,
    },
    active2: {
      name: '화살비',
      description: '넓은 범위의 몬스터들에게 치명적인 화살 폭풍을 쏟아냅니다.',
      cooldown: 8.5,
      basePower: 1.95,
      perLevel: 0.24,
      isAoe: true,
    },
    passive: {
      name: '매의 눈',
      description: '치명타 확률과 회피율을 크게 높여줍니다.',
      baseBonus: 0.06,
      perLevel: 0.018,
    },
  },
  sorcerer: {
    id: 'sorcerer',
    name: '소서러',
    role: '원거리 광역 마법 폭격',
    color: '#2563eb',
    accentColor: '#93c5fd',
    range: 165,
    baseAtk: 31,
    baseDef: 9,
    baseHp: 160,
    baseAtkSpd: 0.96,
    baseCrit: 0.14,
    baseEva: 0.09,
    moveSpd: 112,
    tier2Name: '대마법사',
    tier3A: {
      name: '컨저러',
      bonusDesc: '공격력 +38%, 공속 +12%',
      atkMult: 1.38,
      defMult: 1.05,
      critAdd: 0.08,
      atkSpdMult: 1.12,
    },
    tier3B: {
      name: '다크로드',
      bonusDesc: '공격력 +28%, 치명타 +14%',
      atkMult: 1.28,
      defMult: 1.12,
      critAdd: 0.14,
      atkSpdMult: 1.15,
    },
    active1: {
      name: '블리자드',
      description: '차가운 얼음 폭풍을 소환해 범위 피해를 입힙니다.',
      cooldown: 6.5,
      basePower: 1.9,
      perLevel: 0.24,
      isAoe: true,
    },
    active2: {
      name: '메테오 스트라이크',
      description: '거대한 운석을 떨어뜨려 적 무리를 초토화합니다.',
      cooldown: 9.5,
      basePower: 2.65,
      perLevel: 0.32,
      isAoe: true,
    },
    passive: {
      name: '마력 증폭',
      description: '기본 공격력과 스킬 피해를 퍼센트로 증폭합니다.',
      baseBonus: 0.1,
      perLevel: 0.04,
    },
  },
}

export const HUNTER_CLASS_LIST: HunterClass[] = ['berserker', 'paladin', 'ranger', 'sorcerer']

export const STAT_GRADE_META: Record<
  StatGrade,
  { label: string; short: string; color: string; points: number; mult: number; flatAdd: number }
> = {
  normal: { label: '일반', short: '회', color: '#a8a29e', points: 0, mult: 1.0, flatAdd: 0 },
  blue: { label: '파랑', short: '파', color: '#38bdf8', points: 1, mult: 1.14, flatAdd: 0.03 },
  orange: { label: '주황', short: '주', color: '#fb923c', points: 2, mult: 1.3, flatAdd: 0.06 },
  purple: { label: '보라', short: '보', color: '#c084fc', points: 3, mult: 1.5, flatAdd: 0.1 },
}

export const HUNTER_RANK_META: Record<
  HunterRank,
  { label: string; color: string; bg: string; minPoints: number; bonusMult: number }
> = {
  normal: { label: '노말', color: '#d6d3d1', bg: '#44403c', minPoints: 0, bonusMult: 1.0 },
  rare: { label: '레어', color: '#38bdf8', bg: '#0c4a6e', minPoints: 5, bonusMult: 1.08 },
  superior: { label: '슈페리어', color: '#4ade80', bg: '#14532d', minPoints: 9, bonusMult: 1.18 },
  heroic: { label: '히어로', color: '#fb923c', bg: '#7c2d12', minPoints: 12, bonusMult: 1.32 },
  legendary: { label: '레전더리', color: '#facc15', bg: '#713f12', minPoints: 15, bonusMult: 1.5 },
}

export const HUNTER_TRAITS: HunterTrait[] = [
  {
    id: 'heroic',
    name: '영웅적',
    tier: 'legendary',
    description: '공격력·방어력·체력·공속 +8%',
    atkMult: 1.08,
    defMult: 1.08,
    hpMult: 1.08,
    atkSpdMult: 1.08,
  },
  {
    id: 'swift',
    name: '쾌속',
    tier: 'legendary',
    description: '공격속도 +12%, 이동속도 +15%',
    atkSpdMult: 1.12,
    moveSpdMult: 1.15,
  },
  {
    id: 'brutal',
    name: '잔인한',
    tier: 'good',
    description: '공격력 +13%, 치명타 +4%',
    atkMult: 1.13,
    critAdd: 0.04,
  },
  {
    id: 'iron_heart',
    name: '강철심장',
    tier: 'good',
    description: '방어력 +14%, 최대 체력 +12%',
    defMult: 1.14,
    hpMult: 1.12,
  },
  {
    id: 'vampiric',
    name: '흡혈 본능',
    tier: 'good',
    description: '흡혈 +6%, 공격력 +5%',
    lifestealAdd: 0.06,
    atkMult: 1.05,
  },
  {
    id: 'lucky',
    name: '행운아',
    tier: 'good',
    description: '치명타 +8%, 회피율 +6%',
    critAdd: 0.08,
    evaAdd: 0.06,
  },
  {
    id: 'genius',
    name: '천재',
    tier: 'good',
    description: '경험치 획득 +25%, 공격력 +4%',
    xpMult: 1.25,
    atkMult: 1.04,
  },
  {
    id: 'diligent',
    name: '성실한',
    tier: 'good',
    description: '4대 욕구 소모 -25%, 이동속도 +10%',
    needDecayMult: 0.75,
    moveSpdMult: 1.1,
  },
  {
    id: 'calm',
    name: '평범한',
    tier: 'neutral',
    description: '균형 잡힌 안정적인 성향 (공격력 +3%, 체력 +3%)',
    atkMult: 1.03,
    hpMult: 1.03,
  },
  {
    id: 'glutton',
    name: '식탐',
    tier: 'neutral',
    description: '최대 체력 +15%, 욕구 소모 +20%',
    hpMult: 1.15,
    needDecayMult: 1.2,
  },
  {
    id: 'coward',
    name: '겁쟁이',
    tier: 'flaw',
    description: '이동속도 +18%, HP 55% 이하에서 빨리 귀환',
    moveSpdMult: 1.18,
    fleeHpThreshold: 0.55,
  },
  {
    id: 'frail',
    name: '허약한',
    tier: 'flaw',
    description: '최대 체력 -8%, 치명타 +4%',
    hpMult: 0.92,
    critAdd: 0.04,
  },
  {
    id: 'lazy',
    name: '게으른',
    tier: 'flaw',
    description: '욕구 소모 +25%, 방어력 +6%',
    needDecayMult: 1.25,
    defMult: 1.06,
  },
]

export const TRAIT_MAP: Record<string, HunterTrait> = Object.fromEntries(
  HUNTER_TRAITS.map((t) => [t.id, t])
)

export const SCROLL_META: Record<
  ScrollType,
  {
    name: string
    gemCost: number
    description: string
    color: string
    gradeWeights: Record<StatGrade, number>
  }
> = {
  normal: {
    name: '일반 헌터 초대장',
    gemCost: 30,
    description: '노말 ~ 슈페리어 등급 헌터가 주로 등장합니다.',
    color: '#a8a29e',
    gradeWeights: { normal: 48, blue: 34, orange: 14, purple: 4 },
  },
  advanced: {
    name: '고급 헌터 초대장',
    gemCost: 80,
    description: '레어 ~ 히어로 등급 등장 확률이 높습니다.',
    color: '#38bdf8',
    gradeWeights: { normal: 20, blue: 40, orange: 28, purple: 12 },
  },
  arcane: {
    name: '비전 헌터 초대장',
    gemCost: 160,
    description: '슈페리어 ~ 레전더리 고스탯 헌터 소환에 특화!',
    color: '#fb923c',
    gradeWeights: { normal: 6, blue: 24, orange: 44, purple: 26 },
  },
  legendary: {
    name: '전설 헌터 초대장',
    gemCost: 320,
    description: '최소 히어로 이상, 높은 확률로 올보라 레전더리 등장!',
    color: '#facc15',
    gradeWeights: { normal: 0, blue: 10, orange: 35, purple: 55 },
  },
}

export const HUNTER_NAMES = [
  '카인', '아리아', '가렌', '루나', '발키리', '세바스찬', '엘레나', '드레이크',
  '리오', '세라핌', '테오', '아이리스', '브루노', '클라라', '지크프리트', '미라',
  '로한', '프레이야', '하울', '비올라', '아서', '실비아', '제이든', '노아',
  '이그니스', '셀린', '마르커스', '레이븐', '카밀라', '오스카', '헤라', '단테',
  '트리샤', '빅터', '에반', '로즈', '카이저', '유나', '시온', '벨라',
]

export const HAIR_COLORS = [
  '#facc15', '#ea580c', '#1c1917', '#78350f', '#dc2626',
  '#2563eb', '#e2e8f0', '#16a34a', '#9333ea', '#ec4899',
]

export const SKIN_COLORS = ['#fde6c4', '#f5cfa0', '#e8b482', '#d49a6a']
