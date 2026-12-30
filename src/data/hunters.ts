import type {
  ClassBranch,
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
  basePower: number
  perLevel: number
  isAoe?: boolean
}

export interface BranchSpec {
  branch: ClassBranch
  tier2Name: string
  tier3Name: string
  summary: string
  atkMult: number
  defMult: number
  hpMult: number
  atkSpdMult: number
  critAdd: number
  critDmgAdd: number
  dmgRedAdd: number
  armorPenAdd: number
  bossDmgAdd: number
  rangeOverride?: number
  // Unique basic-attack mechanics (especially Gunner 3 guns!)
  extraShotChance?: number // e.g. Dual Pistols 25% double shot
  splashRadius?: number // e.g. Heavy Cannon AoE splash on every attack
  gunStyle?: 'pistol' | 'sniper' | 'cannon'
}

export interface ClassDefinition {
  id: HunterClass
  name: string
  weaponLabel: string
  role: string
  color: string
  accentColor: string
  range: number
  baseAtk: number
  baseDef: number
  baseHp: number
  baseAtkSpd: number
  baseCrit: number
  baseEva: number
  moveSpd: number
  branches: Record<ClassBranch, BranchSpec>
  paragonTitle: string
  paragonMod1Name: string
  paragonMod1Desc: string
  paragonMod2Name: string
  paragonMod2Desc: string
  active1: ClassSkillDef
  active2: ClassSkillDef
  passive: { name: string; description: string; baseBonus: number; perLevel: number }
  transcendSkill: ClassSkillDef // 10환 해금 초월 액티브!
}

export const HUNTER_CLASSES: Record<HunterClass, ClassDefinition> = {
  berserker: {
    id: 'berserker',
    name: '버서커',
    weaponLabel: '대검',
    role: '근접 폭딜 / 광폭화',
    color: '#dc2626',
    accentColor: '#fca5a5',
    range: 46,
    baseAtk: 28,
    baseDef: 11,
    baseHp: 215,
    baseAtkSpd: 1.05,
    baseCrit: 0.12,
    baseEva: 0.06,
    moveSpd: 118,
    branches: {
      A: {
        branch: 'A',
        tier2Name: '듀얼리스트',
        tier3Name: '버서크 로드',
        summary: '공속 +28%, 연타 특화',
        atkMult: 1.24,
        defMult: 1.06,
        hpMult: 1.08,
        atkSpdMult: 1.28,
        critAdd: 0.06,
        critDmgAdd: 0.15,
        dmgRedAdd: 0.03,
        armorPenAdd: 0.04,
        bossDmgAdd: 0.05,
      },
      B: {
        branch: 'B',
        tier2Name: '바바리안',
        tier3Name: '워로드',
        summary: '방어/체력 +28%, 받피감 탱딜',
        atkMult: 1.22,
        defMult: 1.28,
        hpMult: 1.28,
        atkSpdMult: 1.08,
        critAdd: 0.04,
        critDmgAdd: 0.1,
        dmgRedAdd: 0.12,
        armorPenAdd: 0.03,
        bossDmgAdd: 0.06,
      },
      C: {
        branch: 'C',
        tier2Name: '소드세인트',
        tier3Name: '소드엠퍼러',
        summary: '공격력 +36%, 방어 관통 검기',
        atkMult: 1.36,
        defMult: 1.08,
        hpMult: 1.1,
        atkSpdMult: 1.12,
        critAdd: 0.1,
        critDmgAdd: 0.22,
        dmgRedAdd: 0.04,
        armorPenAdd: 0.16,
        bossDmgAdd: 0.12,
      },
    },
    paragonTitle: '파라곤 파괴신',
    paragonMod1Name: '사이클론 증폭',
    paragonMod1Desc: '회전 베기 피해 +14%/Lv',
    paragonMod2Name: '혈기 보호막',
    paragonMod2Desc: '흡혈 +2%/Lv & 공격력 +4%/Lv',
    active1: {
      name: '회전 베기',
      description: '주변 몬스터에게 강력한 광역 물리 피해를 입힙니다.',
      cooldown: 6.5,
      basePower: 1.85,
      perLevel: 0.22,
      isAoe: true,
    },
    active2: {
      name: '데스 코일',
      description: '죽음의 검기로 치명적인 일격을 가하고 생명력을 흡수합니다.',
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
    transcendSkill: {
      name: '혈광 대격돌',
      description: '[10환 초월기] 붉은 검기 폭풍으로 주변 모든 적을 초토화합니다.',
      cooldown: 14,
      basePower: 3.6,
      perLevel: 0.45,
      isAoe: true,
    },
  },

  paladin: {
    id: 'paladin',
    name: '팔라딘',
    weaponLabel: '전투망치',
    role: '탱커 / 성광 강타',
    color: '#d97706',
    accentColor: '#fde68a',
    range: 44,
    baseAtk: 21,
    baseDef: 22,
    baseHp: 280,
    baseAtkSpd: 0.92,
    baseCrit: 0.08,
    baseEva: 0.05,
    moveSpd: 108,
    branches: {
      A: {
        branch: 'A',
        tier2Name: '인퀴지터',
        tier3Name: '하이 인퀴지터',
        summary: '성광 광역 딜러 (공 +32%)',
        atkMult: 1.32,
        defMult: 1.18,
        hpMult: 1.15,
        atkSpdMult: 1.14,
        critAdd: 0.08,
        critDmgAdd: 0.18,
        dmgRedAdd: 0.06,
        armorPenAdd: 0.08,
        bossDmgAdd: 0.1,
      },
      B: {
        branch: 'B',
        tier2Name: '가디언',
        tier3Name: '실버가드',
        summary: '최강 방어·받피감 +16% 정통 탱커',
        atkMult: 1.14,
        defMult: 1.44,
        hpMult: 1.38,
        atkSpdMult: 1.04,
        critAdd: 0.03,
        critDmgAdd: 0.08,
        dmgRedAdd: 0.16,
        armorPenAdd: 0.02,
        bossDmgAdd: 0.04,
      },
      C: {
        branch: 'C',
        tier2Name: '익스큐셔너',
        tier3Name: '심판의 처형자',
        summary: '치명타 +12%, 보스 처형 특화',
        atkMult: 1.3,
        defMult: 1.22,
        hpMult: 1.18,
        atkSpdMult: 1.1,
        critAdd: 0.12,
        critDmgAdd: 0.25,
        dmgRedAdd: 0.08,
        armorPenAdd: 0.1,
        bossDmgAdd: 0.16,
      },
    },
    paragonTitle: '파라곤 대성기사',
    paragonMod1Name: '심판의 성광',
    paragonMod1Desc: '심판의 망치 피해 +14%/Lv',
    paragonMod2Name: '불멸의 축복',
    paragonMod2Desc: '받피감 +2%/Lv & 최대 HP +5%/Lv',
    active1: {
      name: '심판의 망치',
      description: '성스러운 빛으로 주변 적들을 내려칩니다.',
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
    transcendSkill: {
      name: '천벌의 성창',
      description: '[10환 초월기] 하늘에서 성창을 떨어뜨려 광역 심판과 HP 25% 회복을 발동합니다.',
      cooldown: 14.5,
      basePower: 3.3,
      perLevel: 0.42,
      isAoe: true,
    },
  },

  ranger: {
    id: 'ranger',
    name: '레인저',
    weaponLabel: '장궁',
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
    branches: {
      A: {
        branch: 'A',
        tier2Name: '아케인아처',
        tier3Name: '스타폴 아처',
        summary: '방무 화살 & 보스 피해 +18%',
        atkMult: 1.32,
        defMult: 1.06,
        hpMult: 1.08,
        atkSpdMult: 1.18,
        critAdd: 0.12,
        critDmgAdd: 0.25,
        dmgRedAdd: 0.02,
        armorPenAdd: 0.14,
        bossDmgAdd: 0.18,
      },
      B: {
        branch: 'B',
        tier2Name: '스카우트',
        tier3Name: '섀도우 스카우트',
        summary: '화살비 광역 & 공속 +26%',
        atkMult: 1.24,
        defMult: 1.08,
        hpMult: 1.1,
        atkSpdMult: 1.26,
        critAdd: 0.1,
        critDmgAdd: 0.18,
        dmgRedAdd: 0.03,
        armorPenAdd: 0.06,
        bossDmgAdd: 0.08,
      },
      C: {
        branch: 'C',
        tier2Name: '민스트럴',
        tier3Name: '성음의 바드',
        summary: '불사조 화염 & 생존·균형형',
        atkMult: 1.26,
        defMult: 1.16,
        hpMult: 1.2,
        atkSpdMult: 1.16,
        critAdd: 0.08,
        critDmgAdd: 0.2,
        dmgRedAdd: 0.08,
        armorPenAdd: 0.06,
        bossDmgAdd: 0.1,
      },
    },
    paragonTitle: '파라곤 신궁',
    paragonMod1Name: '치명 화살비',
    paragonMod1Desc: '화살비 피해 +15%/Lv',
    paragonMod2Name: '차원의 화살',
    paragonMod2Desc: '방어 무시 +3%/Lv & 공속 +3%/Lv',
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
    transcendSkill: {
      name: '성운의 유성우',
      description: '[10환 초월기] 별빛 화살을 광범위하게 쏟아부어 적 진영을 섬멸합니다.',
      cooldown: 13.5,
      basePower: 3.45,
      perLevel: 0.44,
      isAoe: true,
    },
  },

  sorcerer: {
    id: 'sorcerer',
    name: '소서러',
    weaponLabel: '지팡이',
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
    branches: {
      A: {
        branch: 'A',
        tier2Name: '컨저러',
        tier3Name: '아크메이지',
        summary: '메테오 극딜 (공격력 +38%)',
        atkMult: 1.38,
        defMult: 1.04,
        hpMult: 1.06,
        atkSpdMult: 1.12,
        critAdd: 0.09,
        critDmgAdd: 0.24,
        dmgRedAdd: 0.02,
        armorPenAdd: 0.12,
        bossDmgAdd: 0.12,
      },
      B: {
        branch: 'B',
        tier2Name: '다크로드',
        tier3Name: '심연군주',
        summary: '블리자드 & 저주 탱마법사',
        atkMult: 1.24,
        defMult: 1.28,
        hpMult: 1.26,
        atkSpdMult: 1.1,
        critAdd: 0.07,
        critDmgAdd: 0.16,
        dmgRedAdd: 0.14,
        armorPenAdd: 0.08,
        bossDmgAdd: 0.08,
      },
      C: {
        branch: 'C',
        tier2Name: '일루셔니스트',
        tier3Name: '팬텀메이지',
        summary: '치명타 +14%, 공속 +18% 고속 시전',
        atkMult: 1.3,
        defMult: 1.08,
        hpMult: 1.12,
        atkSpdMult: 1.18,
        critAdd: 0.14,
        critDmgAdd: 0.26,
        dmgRedAdd: 0.05,
        armorPenAdd: 0.1,
        bossDmgAdd: 0.14,
      },
    },
    paragonTitle: '파라곤 대현자',
    paragonMod1Name: '연쇄 메테오',
    paragonMod1Desc: '메테오·블리자드 피해 +16%/Lv',
    paragonMod2Name: '아이스 쉴드',
    paragonMod2Desc: '받피감 +2%/Lv & 치명타 피해 +8%/Lv',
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
    transcendSkill: {
      name: '아케인 노바',
      description: '[10환 초월기] 화염과 빙결을 융합한 차원 폭발로 모든 적을 소멸시킵니다.',
      cooldown: 14.5,
      basePower: 3.7,
      perLevel: 0.48,
      isAoe: true,
    },
  },

  dark_knight: {
    id: 'dark_knight',
    name: '다크나이트',
    weaponLabel: '암흑창',
    role: '중근거리 창술 / 받피감 암흑 브루저',
    color: '#6d28d9',
    accentColor: '#c4b5fd',
    range: 68,
    baseAtk: 26,
    baseDef: 18,
    baseHp: 255,
    baseAtkSpd: 1.0,
    baseCrit: 0.12,
    baseEva: 0.07,
    moveSpd: 116,
    branches: {
      A: {
        branch: 'A',
        tier2Name: '섀도우 랜서',
        tier3Name: '데스브링어',
        summary: '그림자 투창 & 보스 처형(보스피해 +18%)',
        atkMult: 1.33,
        defMult: 1.16,
        hpMult: 1.16,
        atkSpdMult: 1.14,
        critAdd: 0.1,
        critDmgAdd: 0.24,
        dmgRedAdd: 0.08,
        armorPenAdd: 0.14,
        bossDmgAdd: 0.18,
      },
      B: {
        branch: 'B',
        tier2Name: '그림 나이트',
        tier3Name: '오버로드',
        summary: '최강 받피감(+16%) · 솔로 던전 특화 브루저',
        atkMult: 1.24,
        defMult: 1.34,
        hpMult: 1.32,
        atkSpdMult: 1.08,
        critAdd: 0.06,
        critDmgAdd: 0.14,
        dmgRedAdd: 0.16,
        armorPenAdd: 0.08,
        bossDmgAdd: 0.08,
      },
      C: {
        branch: 'C',
        tier2Name: '드래곤 랜서',
        tier3Name: '드레드나이트',
        summary: '용의 숨결 광역 & 균형 화력',
        atkMult: 1.3,
        defMult: 1.22,
        hpMult: 1.22,
        atkSpdMult: 1.14,
        critAdd: 0.09,
        critDmgAdd: 0.2,
        dmgRedAdd: 0.1,
        armorPenAdd: 0.1,
        bossDmgAdd: 0.12,
      },
    },
    paragonTitle: '파라곤 암흑군주',
    paragonMod1Name: '미스틸테인의 저주',
    paragonMod1Desc: '그림자 투창/관통 찌르기 피해 +15%/Lv',
    paragonMod2Name: '그림자 장막',
    paragonMod2Desc: '받피감 +2.5%/Lv & 흡혈 +1.5%/Lv',
    active1: {
      name: '그림자 투창',
      description: '어둠의 창을 투척해 적을 꿰뚫습니다 (저체력 적에게 추가 피해).',
      cooldown: 6.0,
      basePower: 2.0,
      perLevel: 0.23,
      isAoe: false,
    },
    active2: {
      name: '관통 찌르기',
      description: '전방 광역 창격으로 적을 쓸어버리고 체력을 10% 회복합니다.',
      cooldown: 8.8,
      basePower: 2.25,
      perLevel: 0.26,
      isAoe: true,
    },
    passive: {
      name: '어둠의 갑주',
      description: '받는 피해를 영구 감소시키고 공격력을 증폭합니다.',
      baseBonus: 0.07,
      perLevel: 0.02,
    },
    transcendSkill: {
      name: '저주의 창 미스틸테인',
      description: '[10환 초월기] 저주받은 거대 창을 소환해 광역 폭발과 방어 관통 피해를 입힙니다.',
      cooldown: 14.0,
      basePower: 3.65,
      perLevel: 0.45,
      isAoe: true,
    },
  },

  gunner: {
    id: 'gunner',
    name: '거너',
    weaponLabel: '총기',
    role: '화약 총기 / 3대 총기 분기 화력',
    color: '#0f766e',
    accentColor: '#5eead4',
    range: 170,
    baseAtk: 27,
    baseDef: 12,
    baseHp: 185,
    baseAtkSpd: 1.12,
    baseCrit: 0.15,
    baseEva: 0.1,
    moveSpd: 122,
    branches: {
      A: {
        branch: 'A',
        tier2Name: '데스페라도',
        tier3Name: '건카타 마스터',
        summary: '[쌍권총] 공속 +34% · 평타 25% 추가탄 연사',
        atkMult: 1.22,
        defMult: 1.08,
        hpMult: 1.1,
        atkSpdMult: 1.34,
        critAdd: 0.08,
        critDmgAdd: 0.18,
        dmgRedAdd: 0.03,
        armorPenAdd: 0.08,
        bossDmgAdd: 0.08,
        rangeOverride: 160,
        extraShotChance: 0.25,
        gunStyle: 'pistol',
      },
      B: {
        branch: 'B',
        tier2Name: '샤프슈터',
        tier3Name: '데드아이',
        summary: '[저격소총] 사거리 245 · 극치명타·방무 보스킬러',
        atkMult: 1.4,
        defMult: 1.04,
        hpMult: 1.06,
        atkSpdMult: 0.96,
        critAdd: 0.18,
        critDmgAdd: 0.42,
        dmgRedAdd: 0.02,
        armorPenAdd: 0.22,
        bossDmgAdd: 0.22,
        rangeOverride: 245,
        gunStyle: 'sniper',
      },
      C: {
        branch: 'C',
        tier2Name: '헤비거너',
        tier3Name: '시즈 캐논',
        summary: '[중화기/산탄] 방/체 +24% · 모든 평타 광역 폭발!',
        atkMult: 1.3,
        defMult: 1.24,
        hpMult: 1.24,
        atkSpdMult: 0.98,
        critAdd: 0.06,
        critDmgAdd: 0.18,
        dmgRedAdd: 0.1,
        armorPenAdd: 0.1,
        bossDmgAdd: 0.1,
        rangeOverride: 145,
        splashRadius: 72,
        gunStyle: 'cannon',
      },
    },
    paragonTitle: '파라곤 철혈포병',
    paragonMod1Name: '고폭 철갑탄',
    paragonMod1Desc: '스킬 피해 +15%/Lv & 방어 무시 +3%/Lv',
    paragonMod2Name: '전술 재장전',
    paragonMod2Desc: '공속 +3.5%/Lv & 치명타 피해 +7%/Lv',
    active1: {
      name: '속사 난사',
      description: '목표에게 빠르게 철갑탄을 3연사합니다.',
      cooldown: 5.8,
      basePower: 2.1,
      perLevel: 0.24,
      isAoe: false,
    },
    active2: {
      name: '클러스터 수류탄',
      description: '목표 지점에 고폭 수류탄을 투척해 광역 폭발을 일으킵니다.',
      cooldown: 8.5,
      basePower: 2.2,
      perLevel: 0.26,
      isAoe: true,
    },
    passive: {
      name: '화약 개조',
      description: '치명타 피해와 적 방어력 관통을 크게 높입니다.',
      baseBonus: 0.06,
      perLevel: 0.02,
    },
    transcendSkill: {
      name: '전탄 개방 : 오비탈 캐논',
      description: '[10환 초월기] 궤도 폭격과 전탄 사격으로 전장을 초토화합니다.',
      cooldown: 14.0,
      basePower: 3.7,
      perLevel: 0.46,
      isAoe: true,
    },
  },
}

export const HUNTER_CLASS_LIST: HunterClass[] = [
  'berserker',
  'paladin',
  'ranger',
  'sorcerer',
  'dark_knight',
  'gunner',
]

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
  ultimate: { label: '울티메이트', color: '#f43f5e', bg: '#4c0519', minPoints: 18, bonusMult: 1.72 },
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
    id: 'swindler',
    name: '타짜',
    tier: 'legendary',
    description: '마을 보유 시 장비 강화 & 신성 강화 확률 +5%, 치명타 +5%',
    critAdd: 0.05,
    enhanceBonus: 0.05,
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
  '블레이드', '노바', '바렛', '매그넘', '아실', '카론',
]

export const HAIR_COLORS = [
  '#facc15', '#ea580c', '#1c1917', '#78350f', '#dc2626',
  '#2563eb', '#e2e8f0', '#16a34a', '#9333ea', '#ec4899',
]

export const SKIN_COLORS = ['#fde6c4', '#f5cfa0', '#e8b482', '#d49a6a']

// Infinite Reincarnation Max Level Formula (Agreed exact rules!)
// 0..5환: 100
// 6..10환: +5씩 (105..125)
// 11..20환: +2씩 (127..145)
// 21환+: +1씩 (146..∞)
export function getMaxHunterLevel(reincarnations: number): number {
  if (reincarnations <= 5) return 100
  if (reincarnations <= 10) return 100 + (reincarnations - 5) * 5
  if (reincarnations <= 20) return 125 + (reincarnations - 10) * 2
  return 145 + (reincarnations - 20)
}

// Moderate long-term additive bonus after 5th reincarnation (내실형 밸런스)
export function getInfiniteReincBonusPct(reincarnations: number): number {
  if (reincarnations <= 5) return 0
  const t1 = Math.min(5, reincarnations - 5) * 4 // 6..10: +4% each (max +20%)
  const t2 = Math.min(10, Math.max(0, reincarnations - 10)) * 2 // 11..20: +2% each (max +20%)
  const t3 = Math.max(0, reincarnations - 20) * 1 // 21+: +1% each
  return t1 + t2 + t3
}
