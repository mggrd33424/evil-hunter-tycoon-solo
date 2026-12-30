import type {
  BountyCommission,
  DemonCastleCreature,
  EquipmentImprovement,
  EquipSlot,
  HunterClass,
  RidingGearSet,
  RidingGearSlot,
  RidingPetRole,
  RidingPetTier,
  RuneType,
} from '../types/game'

// 7-Day Weekly Event Cycle (based on in-game DAY % 7)
export interface DayEventDef {
  dayIndex: number
  dayLabel: string
  title: string
  desc: string
  enhanceBonus: number
  dropMult: number
  castleRewardMult: number
  techBookMult: number
  improveDiscount: number
}

export const WEEKLY_DAY_EVENTS: DayEventDef[] = [
  {
    dayIndex: 0,
    dayLabel: '월',
    title: '마왕성의 날',
    desc: '마왕성 보상 +35% · 룬 획득 보너스',
    enhanceBonus: 0,
    dropMult: 1,
    castleRewardMult: 1.35,
    techBookMult: 1,
    improveDiscount: 1,
  },
  {
    dayIndex: 1,
    dayLabel: '화',
    title: '초대장 비법서 2배',
    desc: '헌터 소환 시 비법서 2배 획득',
    enhanceBonus: 0,
    dropMult: 1,
    castleRewardMult: 1,
    techBookMult: 2,
    improveDiscount: 1,
  },
  {
    dayIndex: 2,
    dayLabel: '수',
    title: '강화·신성강화 +5%',
    desc: '장비 강화 & 신성 강화 확률 +5%',
    enhanceBonus: 0.05,
    dropMult: 1,
    castleRewardMult: 1,
    techBookMult: 1,
    improveDiscount: 1,
  },
  {
    dayIndex: 3,
    dayLabel: '목',
    title: '마왕성 앞뜰의 날',
    desc: '마왕성 보상 +35% · 영혼 드랍 보너스',
    enhanceBonus: 0,
    dropMult: 1,
    castleRewardMult: 1.35,
    techBookMult: 1,
    improveDiscount: 1,
  },
  {
    dayIndex: 4,
    dayLabel: '금',
    title: '초대장 비법서 2배',
    desc: '헌터 소환 시 비법서 2배 획득',
    enhanceBonus: 0,
    dropMult: 1,
    castleRewardMult: 1,
    techBookMult: 2,
    improveDiscount: 1,
  },
  {
    dayIndex: 5,
    dayLabel: '토',
    title: '황금 주말 (강화+5% · 드랍 2x)',
    desc: '강화/신성강화 +5% & 필드 재료 드랍 2배!',
    enhanceBonus: 0.05,
    dropMult: 2,
    castleRewardMult: 1,
    techBookMult: 1,
    improveDiscount: 1,
  },
  {
    dayIndex: 6,
    dayLabel: '일',
    title: '개량 할인 · 드랍 2x',
    desc: '장비 개량 비용 50% 할인 & 필드 재료 드랍 2배!',
    enhanceBonus: 0,
    dropMult: 2,
    castleRewardMult: 1,
    techBookMult: 1,
    improveDiscount: 0.5,
  },
]

export function getTodayEvent(dayCount: number): DayEventDef {
  return WEEKLY_DAY_EVENTS[(Math.max(1, dayCount) - 1) % 7]
}

// Equipment Improvements (6정의 2헌신 style)
export const IMPROVEMENT_META: Record<
  EquipmentImprovement,
  { name: string; color: string; desc: string; atkPct: number; defPct: number; hpPct: number; dmgRed: number }
> = {
  none: { name: '미개량', color: '#a8a29e', desc: '개량 없음', atkPct: 0, defPct: 0, hpPct: 0, dmgRed: 0 },
  justice: {
    name: '정의',
    color: '#facc15',
    desc: '공격력 +5%, 치명타 피해 +6%',
    atkPct: 0.05,
    defPct: 0,
    hpPct: 0,
    dmgRed: 0,
  },
  devotion: {
    name: '헌신',
    color: '#38bdf8',
    desc: '체력 +7%, 방어력 +6%, 받피감 +2%',
    atkPct: 0,
    defPct: 0.06,
    hpPct: 0.07,
    dmgRed: 0.02,
  },
  fury: {
    name: '광폭',
    color: '#ef4444',
    desc: '공격력 +7%, 방어력 -2%',
    atkPct: 0.07,
    defPct: -0.02,
    hpPct: 0,
    dmgRed: 0,
  },
  guardian: {
    name: '수호',
    color: '#4ade80',
    desc: '방어력 +9%, 받피감 +3%',
    atkPct: 0,
    defPct: 0.09,
    hpPct: 0.03,
    dmgRed: 0.03,
  },
}

// Non-stacking Runes per hunter (authentic EHT rule!)
export const RUNE_META: Record<
  RuneType,
  { name: string; color: string; desc: string }
> = {
  atk: { name: '맹공의 룬', color: '#ef4444', desc: '공격력 +12%' },
  aspd: { name: '신속의 룬', color: '#38bdf8', desc: '공격속도 +10%' },
  crit: { name: '치명의 룬', color: '#f97316', desc: '치명타 확률 +7%, 치피 +18%' },
  eva: { name: '환영의 룬', color: '#4ade80', desc: '회피율 +8%' },
  lifesteal: { name: '흡혈의 룬', color: '#e11d48', desc: '생명력 흡수 +6%' },
  dmg_red: { name: '철벽의 룬', color: '#60a5fa', desc: '받는 피해 감소 +8%' },
  boss: { name: '학살자의 룬', color: '#facc15', desc: '보스 추가 피해 +22%' },
  skill: { name: '비전의 룬', color: '#c084fc', desc: '스킬 쿨감 +7%, 방어 무시 +8%' },
}

export const RUNE_LIST = Object.keys(RUNE_META) as RuneType[]

// Iconic Original Unique Equipment (Max 2 per Hunter!) & Special Boss/Colosseum Weapons
export interface UniqueBlueprint {
  id: string
  name: string
  slot: EquipSlot
  isUnique: boolean
  specialWeapon?: boolean
  allowedClass: HunterClass | 'all'
  minTier: number
  effectDesc: string
  costGold: number
  costChaosSouls: number
  costFeathers: number
  costColosseumCoins?: number
}

export const UNIQUE_BLUEPRINTS: UniqueBlueprint[] = [
  {
    id: 'u_hades_neck',
    name: '하데스의 목걸이',
    slot: 'necklace',
    isUnique: true,
    allowedClass: 'all',
    minTier: 3,
    effectDesc: '[명계의 왕] 공격력 +25%, 받는 피해 감소 +18% (던전/고행 최강 목걸이)',
    costGold: 12000,
    costChaosSouls: 45,
    costFeathers: 30,
  },
  {
    id: 'u_guard_captain',
    name: '경비대장의 목걸이',
    slot: 'necklace',
    isUnique: true,
    allowedClass: 'all',
    minTier: 2,
    effectDesc: '[경비대장] 마을 시설비 50% 할인 & 사냥 재료 마을 창고 직송!',
    costGold: 9000,
    costChaosSouls: 35,
    costFeathers: 25,
  },
  {
    id: 'u_trinity_ring',
    name: '트리니티 반지',
    slot: 'ring',
    isUnique: true,
    allowedClass: 'all',
    minTier: 3,
    effectDesc: '[삼위일체] 모든 공격력 +22%, 공속 +7%, 치명타 확률 +7%',
    costGold: 14000,
    costChaosSouls: 50,
    costFeathers: 30,
  },
  {
    id: 'u_thunder_belt',
    name: '천둥용의 벨트',
    slot: 'belt',
    isUnique: true,
    allowedClass: 'all',
    minTier: 2,
    effectDesc: '[천둥용의 분노] 최대 HP +38%, 공격력 +14%',
    costGold: 11000,
    costChaosSouls: 40,
    costFeathers: 25,
  },
  {
    id: 'u_frost_armor',
    name: '진·서리거인의 갑옷',
    slot: 'armor',
    isUnique: true,
    allowedClass: 'all',
    minTier: 4,
    effectDesc: '[서리 파동] 방어력 +35%, 받피감 +16%, 최대 HP +25%',
    costGold: 22000,
    costChaosSouls: 70,
    costFeathers: 45,
  },
  {
    id: 'u_midas_gloves',
    name: '미다스의 손',
    slot: 'gloves',
    isUnique: true,
    allowedClass: 'all',
    minTier: 2,
    effectDesc: '[황금의 손길] 공격력 +15%, 사냥 골드 +45%',
    costGold: 10000,
    costChaosSouls: 35,
    costFeathers: 20,
  },
  {
    id: 'u_vampire_boots',
    name: '뱀파이어 부츠',
    slot: 'boots',
    isUnique: true,
    allowedClass: 'all',
    minTier: 3,
    effectDesc: '[핏빛 폭발] 이동속도 +25%, 흡혈 +10%, 치명타 피해 +35%',
    costGold: 15000,
    costChaosSouls: 50,
    costFeathers: 30,
  },
  // Iconic Colosseum & World Boss Special Weapons
  {
    id: 'sp_mjolnir',
    name: '[특수] 뇌신망치 뮬니르',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'paladin',
    minTier: 2,
    effectDesc: '콜로세움 최강 성기사 망치: 공격력 +35%, 방어 무시 +18%, 흡혈 +8%',
    costGold: 8000,
    costChaosSouls: 20,
    costFeathers: 20,
    costColosseumCoins: 180,
  },
  {
    id: 'sp_uranus',
    name: '[특수] 하늘의 지배자 우라노스',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'ranger',
    minTier: 2,
    effectDesc: '챌린저 최강 장궁: 공격력 +38%, 보스 피해 +30%, 방어 무시 +20%',
    costGold: 8000,
    costChaosSouls: 20,
    costFeathers: 20,
    costColosseumCoins: 180,
  },
  {
    id: 'sp_frenzy_blade',
    name: '[영웅WB] 광란의 대검',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'berserker',
    minTier: 3,
    effectDesc: '영웅 월드보스 무기: 공격력 +42%, 치피 +45%, 방어 무시 +22%',
    costGold: 16000,
    costChaosSouls: 55,
    costFeathers: 30,
  },
  {
    id: 'sp_primal_staff',
    name: '[영웅WB] 태고의 힘 지팡이',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'sorcerer',
    minTier: 3,
    effectDesc: '영웅 월드보스 무기: 공격력 +45%, 치명타 확률 +12%, 보스 피해 +28%',
    costGold: 16000,
    costChaosSouls: 55,
    costFeathers: 30,
  },
  {
    id: 'sp_glacial_spear',
    name: '[영웅WB] 빙결의 암흑창',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'dark_knight',
    minTier: 3,
    effectDesc: '영웅 월드보스 무기: 공격력 +38%, 받피감 +14%, 방어 무시 +20%',
    costGold: 16000,
    costChaosSouls: 55,
    costFeathers: 30,
  },
  {
    id: 'sp_hellfire_gun',
    name: '[영웅WB] 헬파이어 레일캐논',
    slot: 'weapon',
    isUnique: false,
    specialWeapon: true,
    allowedClass: 'gunner',
    minTier: 3,
    effectDesc: '영웅 월드보스 총기: 공격력 +42%, 치명타 피해 +50%, 보스 피해 +30%',
    costGold: 16000,
    costChaosSouls: 55,
    costFeathers: 30,
  },
]

// Demon Castle 4 Creatures
export const CASTLE_CREATURES: Record<
  DemonCastleCreature['id'],
  { name: string; unlockGems: number; desc: string; perLvlDesc: string }
> = {
  hellhound: {
    name: '지옥 사냥개',
    unlockGems: 100,
    desc: '마왕성(앞뜰·사천왕) 아군 공격력 대폭 증폭',
    perLvlDesc: '마왕성 공격력 +8%/Lv',
  },
  gargoyle: {
    name: '흑요석 가고일',
    unlockGems: 100,
    desc: '마왕성 아군 방어력 & 생존력 증폭',
    perLvlDesc: '마왕성 방어력 +8%/Lv',
  },
  lich_pet: {
    name: '영혼 수집가 리치',
    unlockGems: 140,
    desc: '마왕성 보상(깃털·혼돈의 영혼·룬) 획득량 증가',
    perLvlDesc: '마왕성 보상 +6%/Lv',
  },
  bone_dragon: {
    name: '고대 본 드래곤',
    unlockGems: 180,
    desc: '마을 전 헌터 보스 추가 피해 영구 증폭',
    perLvlDesc: '전 헌터 보스 피해 +2.5%/Lv',
  },
}

// Riding Pets & Corrupted Ranch Gear
export const RIDING_PET_ROLES: Record<
  RidingPetRole,
  { name: string; skillName: string; desc: string; color: string }
> = {
  dealer: {
    name: '맹렬한 공격 (딜러형)',
    skillName: '용맹함',
    desc: '이동속도 +30%, 공격력 +8~32%, 치명타 피해 +10~40%',
    color: '#ef4444',
  },
  tank: {
    name: '굳건한 방어 (탱커형)',
    skillName: '날쌘 몸놀림',
    desc: '이동속도 +30%, 방어력 +10~38%, 최대 HP +10~36%, 받피감 +4~12%',
    color: '#38bdf8',
  },
  farmer: {
    name: '찬란한 행운 (파밍형)',
    skillName: '행운아',
    desc: '이동속도 +30%, 치명타 +5~15%, 골드/재료 파밍 효율 증폭',
    color: '#facc15',
  },
}

export const RIDING_PET_NAMES: Record<RidingPetTier, string[]> = {
  B: ['회색 늑대', '갈색 군마', '들소 라이더', '숲 멧돼지'],
  A: ['백호', '암흑 흑마', '황금 그리핀', '서리 곰'],
  S: ['진홍 드레이크', '천공 유니콘', '심연의 나이트메어', '태초의 피닉스'],
}

export const RIDING_GEAR_SLOT_NAMES: Record<RidingGearSlot, string> = {
  horseshoe: '편자',
  saddle: '안장',
  bridle: '고삐',
}

export const RIDING_GEAR_SET_META: Record<
  RidingGearSet,
  { name: string; desc: string; color: string }
> = {
  steel_charger: { name: '강철돌격대', desc: '공격력 +10%, 방어력 +14%, 받피감 +5%', color: '#94a3b8' },
  vile_hunter: { name: '비열한 사냥꾼', desc: '공격력 +14%, 받피감 +8% (다크로드 1티어)', color: '#a78bfa' },
  corrupted_curse: { name: '타락한 저주', desc: '방어 무시 +10%, 보스 피해 +16%', color: '#f97316' },
  sacred_bond: { name: '신성한 결속', desc: '최대 HP +18%, 흡혈 +5%, 방어력 +12%', color: '#facc15' },
}

export function createInitialBounties(): BountyCommission[] {
  return [
    {
      id: 'bounty_1',
      title: '침략의 땅 토벌 의뢰',
      zoneId: 'zone_1',
      targetKills: 25,
      startKills: 0,
      rewardGold: 850,
      rewardGems: 20,
      rewardFeathers: 4,
      claimedCount: 0,
    },
    {
      id: 'bounty_2',
      title: '망자의 땅 소탕 의뢰',
      zoneId: 'zone_2',
      targetKills: 35,
      startKills: 0,
      rewardGold: 1500,
      rewardGems: 30,
      rewardFeathers: 6,
      claimedCount: 0,
    },
    {
      id: 'bounty_3',
      title: '파멸·심연 정예 의뢰',
      zoneId: 'zone_3',
      targetKills: 45,
      startKills: 0,
      rewardGold: 2600,
      rewardGems: 45,
      rewardFeathers: 10,
      claimedCount: 0,
    },
  ]
}
