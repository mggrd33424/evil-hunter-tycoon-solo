import React, { useState } from 'react'
import {
  Crown,
  Dices,
  MapPin,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { BONUS_STAT_META, EQUIP_SLOTS, EQUIP_SLOT_LIST, RARITY_META } from '../data/combat'
import {
  HUNTER_CLASSES,
  HUNTER_RANK_META,
  STAT_GRADE_META,
  TRAIT_MAP,
  getInfiniteReincBonusPct,
  getMaxHunterLevel,
} from '../data/hunters'
import { HUNTING_ZONE_LIST, isZoneUnlocked } from '../data/world'
import { computeHunterStats } from '../engine/hunterFactory'
import type {
  ClassBranch,
  EquipSlot,
  GameState,
  HuntingZoneId,
  ParagonNodes,
} from '../types/game'

interface HuntersModalProps {
  state: GameState
  initialHunterId?: string | null
  onAssignZone: (hunterId: string, zoneId: HuntingZoneId) => void
  onEquipItem: (hunterId: string, itemId: string) => void
  onUnequipItem: (hunterId: string, slot: EquipSlot) => void
  onUpgradeSkill: (
    hunterId: string,
    skillKey: 'active1Level' | 'active2Level' | 'passiveLevel' | 'transcendLevel'
  ) => void
  onAdvanceClass: (hunterId: string, branch?: ClassBranch) => void
  onUpgradeParagon: (hunterId: string, nodeKey: keyof ParagonNodes) => void
  onAwakenStat: (hunterId: string, statKey: 'atk' | 'def' | 'hp' | 'atkSpd' | 'crit' | 'eva') => void
  onEngraveSlot: (hunterId: string, slot: EquipSlot) => void
  onReincarnate: (hunterId: string) => void
  onRerollTrait: (hunterId: string) => void
  onBanish: (hunterId: string) => void
  onFocusCamera: (x: number, y: number) => void
  onClose: () => void
}

const STAT_KEYS: { key: 'atk' | 'def' | 'hp' | 'atkSpd' | 'crit' | 'eva'; label: string }[] = [
  { key: 'atk', label: '공격력' },
  { key: 'def', label: '방어력' },
  { key: 'hp', label: '체력' },
  { key: 'atkSpd', label: '공속' },
  { key: 'crit', label: '치명타' },
  { key: 'eva', label: '회피율' },
]

export const HuntersModal: React.FC<HuntersModalProps> = ({
  state,
  initialHunterId,
  onAssignZone,
  onEquipItem,
  onUnequipItem,
  onUpgradeSkill,
  onAdvanceClass,
  onUpgradeParagon,
  onAwakenStat,
  onEngraveSlot,
  onReincarnate,
  onRerollTrait,
  onBanish,
  onFocusCamera,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialHunterId ?? state.hunters[0]?.id ?? ''
  )
  const [subTab, setSubTab] = useState<'overview' | 'equip' | 'skills' | 'paragon'>('overview')
  const [pickingSlot, setPickingSlot] = useState<EquipSlot | null>(null)

  const hunter = state.hunters.find((h) => h.id === selectedId) ?? state.hunters[0]
  if (!hunter) return null

  const stats = computeHunterStats(hunter, state)
  const classDef = HUNTER_CLASSES[hunter.hunterClass] ?? HUNTER_CLASSES.berserker
  const rankMeta = HUNTER_RANK_META[hunter.rank]
  const trait = TRAIT_MAP[hunter.traitId]
  const curMaxLv = getMaxHunterLevel(hunter.reincarnations)
  const nextMaxLv = getMaxHunterLevel(hunter.reincarnations + 1)
  const infBonusPct = getInfiniteReincBonusPct(hunter.reincarnations)
  const reincCost =
    hunter.reincarnations < 5
      ? Math.floor(3000 * Math.pow(2.4, hunter.reincarnations))
      : Math.floor(150000 * Math.pow(1.22, hunter.reincarnations - 5))

  const compatibleBagItems = pickingSlot
    ? state.equipmentInventory.filter(
        (e) =>
          e.slot === pickingSlot &&
          !e.equippedBy &&
          (e.allowedClass === 'all' || e.allowedClass === hunter.hunterClass)
      )
    : []

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <UserCheck size={18} />
            <span>헌터 관리 ({state.hunters.length}명)</span>
          </div>
          <div className="row">
            <span className="res-chip">어둠의 영혼 {state.darkSouls.toLocaleString()}</span>
            <span className="res-chip">파라곤 인장 {state.paragonSeals}</span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="split-layout">
            {/* Left Roster List */}
            <div className="col" style={{ maxHeight: 530, overflowY: 'auto', paddingRight: 4 }}>
              {state.hunters.map((h) => {
                const s = computeHunterStats(h, state)
                const rm = HUNTER_RANK_META[h.rank]
                const cd = HUNTER_CLASSES[h.hunterClass] ?? HUNTER_CLASSES.berserker
                return (
                  <div
                    key={h.id}
                    className={`card ${h.id === hunter.id ? 'selected' : ''}`}
                    style={{ cursor: 'pointer', padding: '8px 10px' }}
                    onClick={() => {
                      setSelectedId(h.id)
                      setPickingSlot(null)
                    }}
                  >
                    <div className="row-between">
                      <div className="row" style={{ gap: 6 }}>
                        <span
                          className="grade-badge"
                          style={{ color: rm.color, borderColor: rm.color }}
                        >
                          {rm.label}
                        </span>
                        <strong>{h.name}</strong>
                      </div>
                      <span style={{ fontSize: 11, color: '#fde047', fontWeight: 700 }}>
                        Lv.{h.level}/{s.maxLevel} {h.reincarnations > 0 ? `(${h.reincarnations}환)` : ''}
                      </span>
                    </div>
                    <div className="row-between" style={{ marginTop: 4, fontSize: 11 }}>
                      <span style={{ color: cd.accentColor }}>{h.advancementName}</span>
                      <span className="muted">전투력 {s.combatPower.toLocaleString()}</span>
                    </div>
                    <div className="bar-track" style={{ marginTop: 5 }}>
                      <div
                        className="bar-fill"
                        style={{
                          width: `${Math.round((h.hp / Math.max(1, h.maxHp)) * 100)}%`,
                          background: '#4ade80',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Right Detail Panel */}
            <div className="col" style={{ gap: 10 }}>
              <div className="card row-between">
                <div>
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <span
                      className="grade-badge"
                      style={{ color: rankMeta.color, borderColor: rankMeta.color }}
                    >
                      {rankMeta.label}
                    </span>
                    <strong style={{ fontSize: 16, color: '#fef08a' }}>{hunter.name}</strong>
                    <span style={{ color: classDef.accentColor, fontWeight: 700 }}>
                      {hunter.advancementName} ({hunter.advancementTier}차)
                    </span>
                    {hunter.reincarnations > 0 && (
                      <span className="grade-badge" style={{ color: '#facc15' }}>
                        {hunter.reincarnations}환생 {infBonusPct > 0 ? `(내실 +${infBonusPct}%)` : ''}
                      </span>
                    )}
                  </div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                    Lv.{hunter.level}/{curMaxLv} (EXP {hunter.xp}/{hunter.xpToNext}) · 사거리 {stats.attackRange} · 받피감 {Math.round(stats.dmgReduction * 100)}% · 방무 {Math.round(stats.armorPen * 100)}%
                  </div>
                </div>
                <div className="row">
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      onFocusCamera(hunter.x, hunter.y)
                      onClose()
                    }}
                  >
                    <MapPin size={12} /> 위치
                  </button>
                  <button className="btn btn-sm btn-red" onClick={() => onBanish(hunter.id)}>
                    <Trash2 size={12} /> 추방
                  </button>
                </div>
              </div>

              <div className="modal-tabs" style={{ marginBottom: 0 }}>
                <button
                  className={`tab-btn ${subTab === 'overview' ? 'active' : ''}`}
                  onClick={() => setSubTab('overview')}
                >
                  능력치 · 성격 · 배치
                </button>
                <button
                  className={`tab-btn ${subTab === 'equip' ? 'active' : ''}`}
                  onClick={() => setSubTab('equip')}
                >
                  장비 슬롯 (8)
                </button>
                <button
                  className={`tab-btn ${subTab === 'skills' ? 'active' : ''}`}
                  onClick={() => setSubTab('skills')}
                >
                  스킬 · 전직 · 무한 환생
                </button>
                <button
                  className={`tab-btn ${subTab === 'paragon' ? 'active' : ''}`}
                  onClick={() => setSubTab('paragon')}
                >
                  4차 파라곤 트리
                </button>
              </div>

              {subTab === 'overview' && (
                <div className="col" style={{ gap: 10 }}>
                  <div className="card grid-2" style={{ gap: 8 }}>
                    <div className="bar-row">
                      <span style={{ width: 48 }}>체력</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{
                            width: `${(hunter.hp / Math.max(1, hunter.maxHp)) * 100}%`,
                            background: '#4ade80',
                          }}
                        />
                      </div>
                      <span style={{ width: 70, textAlign: 'right' }}>
                        {Math.round(hunter.hp)}/{hunter.maxHp}
                      </span>
                    </div>
                    <div className="bar-row">
                      <span style={{ width: 48 }}>만복도</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${hunter.satiety}%`, background: '#fb923c' }}
                        />
                      </div>
                      <span style={{ width: 42, textAlign: 'right' }}>{Math.round(hunter.satiety)}%</span>
                    </div>
                    <div className="bar-row">
                      <span style={{ width: 48 }}>기분</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${hunter.mood}%`, background: '#facc15' }}
                        />
                      </div>
                      <span style={{ width: 42, textAlign: 'right' }}>{Math.round(hunter.mood)}%</span>
                    </div>
                    <div className="bar-row">
                      <span style={{ width: 48 }}>기력</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${hunter.stamina}%`, background: '#38bdf8' }}
                        />
                      </div>
                      <span style={{ width: 42, textAlign: 'right' }}>{Math.round(hunter.stamina)}%</span>
                    </div>
                  </div>

                  <div className="card col">
                    <div className="row-between">
                      <strong>
                        기본 잠재력 & 각성석 ({hunter.awakeningCount ?? 0}/4회 · 보유 {state.awakeningStones}개 → 울티메이트)
                      </strong>
                      <span style={{ color: '#facc15', fontWeight: 800 }}>
                        전투력 {stats.combatPower.toLocaleString()}
                      </span>
                    </div>
                    <div className="stat-grade-grid">
                      {STAT_KEYS.map(({ key, label }) => {
                        const g = STAT_GRADE_META[hunter.grades[key]]
                        const canAwaken =
                          hunter.grades[key] !== 'purple' &&
                          (hunter.awakeningCount ?? 0) < 4 &&
                          state.awakeningStones > 0
                        return (
                          <div key={key} className="stat-grade-cell">
                            <span>{label}</span>
                            <div className="row" style={{ gap: 4 }}>
                              <span style={{ color: g.color, fontWeight: 800 }}>{g.label}</span>
                              {hunter.grades[key] !== 'purple' && (
                                <button
                                  className="icon-btn"
                                  style={{ padding: '0 4px', fontSize: 10 }}
                                  disabled={!canAwaken}
                                  title="각성석 1개로 등급 승급"
                                  onClick={() => onAwakenStat(hunter.id, key)}
                                >
                                  ▲
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="grid-3" style={{ fontSize: 11, marginTop: 4 }}>
                      <div>공격력: <strong style={{ color: '#fca5a5' }}>{stats.atk.toLocaleString()}</strong></div>
                      <div>방어력: <strong style={{ color: '#93c5fd' }}>{stats.def.toLocaleString()}</strong></div>
                      <div>공격속도: <strong>{stats.atkSpd}/s</strong></div>
                      <div>치명타: <strong>{Math.round(stats.critChance * 100)}% (x{stats.critDmg.toFixed(2)})</strong></div>
                      <div>회피/받피감: <strong>{Math.round(stats.evaChance * 100)}% / {Math.round(stats.dmgReduction * 100)}%</strong></div>
                      <div>흡혈/방무: <strong style={{ color: '#4ade80' }}>{Math.round(stats.lifesteal * 100)}% / {Math.round(stats.armorPen * 100)}%</strong></div>
                    </div>
                  </div>

                  <div className="grid-2">
                    <div className="card col">
                      <div className="row-between">
                        <strong>성격: [{trait?.name}]</strong>
                        <button className="btn btn-sm btn-blue" onClick={() => onRerollTrait(hunter.id)}>
                          <Dices size={12} /> 변경 ({state.traitPotions > 0 ? `비약 ${state.traitPotions}` : '25보석'})
                        </button>
                      </div>
                      <p className="muted" style={{ fontSize: 11 }}>{trait?.description}</p>
                    </div>

                    <div className="card col">
                      <strong>사냥터 배치 (5대 특화 구역)</strong>
                      <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                        {HUNTING_ZONE_LIST.map((z) => {
                          const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
                          return (
                            <button
                              key={z.id}
                              className={`btn btn-sm ${hunter.assignedZone === z.id ? 'btn-gold' : ''}`}
                              disabled={!unlocked}
                              title={unlocked ? z.specialtyTag : '고행 난이도 해금'}
                              onClick={() => onAssignZone(hunter.id, z.id)}
                            >
                              {unlocked ? `제${z.index + 1}` : `🔒${z.index + 1}`}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'equip' && (
                <div className="col" style={{ gap: 8 }}>
                  <div className="row-between" style={{ fontSize: 11 }}>
                    <span className="muted">장비 8부위 (벨트 포함 · 유니크 최대 2개)</span>
                    <span style={{ color: '#38bdf8' }}>보유 슬롯 각인석: {state.engraveStones}개 (+7% 영구 각인)</span>
                  </div>
                  <div className="grid-2">
                    {EQUIP_SLOT_LIST.map((slot) => {
                      const eqId = hunter.equipment[slot]
                      const eq = eqId
                        ? state.equipmentInventory.find((i) => i.id === eqId)
                        : undefined
                      const rMeta = eq ? RARITY_META[eq.rarity] : null
                      const engraved = !!hunter.slotEngravings?.[slot]
                      return (
                        <div key={slot} className={`card ${pickingSlot === slot ? 'selected' : ''}`}>
                          <div className="row-between">
                            <span style={{ fontSize: 11, color: engraved ? '#38bdf8' : '#c7b89c', fontWeight: engraved ? 800 : 400 }}>
                              {EQUIP_SLOTS[slot].name} {engraved ? '★각인(+7%)' : ''}
                            </span>
                            <div className="row" style={{ gap: 4 }}>
                              {!engraved && (
                                <button
                                  className="btn btn-sm btn-blue"
                                  style={{ padding: '2px 6px', fontSize: 10 }}
                                  disabled={state.engraveStones < 1}
                                  onClick={() => onEngraveSlot(hunter.id, slot)}
                                >
                                  각인
                                </button>
                              )}
                              <button
                                className="btn btn-sm"
                                style={{ padding: '2px 6px', fontSize: 10 }}
                                onClick={() => setPickingSlot(pickingSlot === slot ? null : slot)}
                              >
                                변경
                              </button>
                              {eq && (
                                <button
                                  className="btn btn-sm btn-red"
                                  style={{ padding: '2px 6px', fontSize: 10 }}
                                  onClick={() => onUnequipItem(hunter.id, slot)}
                                >
                                  해제
                                </button>
                              )}
                            </div>
                          </div>
                          {eq && rMeta ? (
                            <div style={{ marginTop: 4 }}>
                              <div style={{ color: eq.isUnique ? '#fb7185' : rMeta.color, fontWeight: 800, fontSize: 12 }}>
                                [{rMeta.label}] {eq.name}{' '}
                                {eq.enhanceLevel > 0 ? `+${eq.enhanceLevel}` : ''}
                                {(eq.sacredLevel ?? 0) > 0 ? ` [${eq.sacredLevel}신성]` : ''}
                              </div>
                              <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
                                {eq.bonuses
                                  .map((b) => `${BONUS_STAT_META[b.type].label}+${b.value}${BONUS_STAT_META[b.type].suffix}`)
                                  .join(' · ')}
                              </div>
                            </div>
                          ) : (
                            <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                              미장착
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {pickingSlot && (
                    <div className="card col">
                      <strong style={{ color: '#fde047' }}>
                        [{EQUIP_SLOTS[pickingSlot].name}] 보관함 장비 ({compatibleBagItems.length})
                      </strong>
                      {compatibleBagItems.length === 0 ? (
                        <div className="muted" style={{ fontSize: 11 }}>
                          장착 가능한 미착용 장비가 없습니다.
                        </div>
                      ) : (
                        <div className="grid-2" style={{ maxHeight: 150, overflowY: 'auto' }}>
                          {compatibleBagItems.map((item) => {
                            const rm = RARITY_META[item.rarity]
                            return (
                              <div key={item.id} className="card row-between" style={{ padding: 6 }}>
                                <div>
                                  <div style={{ color: rm.color, fontWeight: 700, fontSize: 11 }}>
                                    {item.name} {item.enhanceLevel > 0 ? `+${item.enhanceLevel}` : ''}
                                  </div>
                                  <div className="muted" style={{ fontSize: 10 }}>
                                    {item.bonuses.map((b) => `${BONUS_STAT_META[b.type].label}+${b.value}%`).join(', ')}
                                  </div>
                                </div>
                                <button
                                  className="btn btn-sm btn-green"
                                  onClick={() => {
                                    onEquipItem(hunter.id, item.id)
                                    setPickingSlot(null)
                                  }}
                                >
                                  장착
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {subTab === 'skills' && (
                <div className="col" style={{ gap: 10 }}>
                  {/* Skills + 10-Reinc Transcend Skill */}
                  <div className="card col">
                    <strong>
                      <Sparkles size={13} style={{ verticalAlign: -2 }} /> 기술학교 스킬 & 10환 초월기
                    </strong>
                    {(
                      [
                        { key: 'active1Level', title: classDef.active1.name, desc: classDef.active1.description, icon: <Swords size={12} /> },
                        { key: 'active2Level', title: classDef.active2.name, desc: classDef.active2.description, icon: <Crown size={12} /> },
                        { key: 'passiveLevel', title: `[패시브] ${classDef.passive.name}`, desc: classDef.passive.description, icon: <Shield size={12} /> },
                      ] as const
                    ).map((sk) => {
                      const curLvl = hunter.skills[sk.key]
                      const cost = Math.floor(150 * Math.pow(1.65, curLvl))
                      const canUp =
                        curLvl < state.buildings.academy.level &&
                        curLvl < 10 &&
                        state.townGold >= cost
                      return (
                        <div key={sk.key} className="row-between" style={{ padding: '3px 0' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 12 }}>
                              {sk.title} <span style={{ color: '#fde047' }}>Lv.{curLvl}</span>
                            </div>
                            <div className="muted" style={{ fontSize: 10 }}>{sk.desc}</div>
                          </div>
                          <button
                            className={`btn btn-sm ${canUp ? 'btn-gold' : ''}`}
                            disabled={!canUp}
                            onClick={() => onUpgradeSkill(hunter.id, sk.key)}
                          >
                            {curLvl >= 10 ? 'MAX' : `${cost.toLocaleString()}G`}
                          </button>
                        </div>
                      )
                    })}

                    {/* 10-Reinc Transcend Ultimate */}
                    <div
                      className="row-between"
                      style={{
                        padding: '6px 8px',
                        background: 'rgba(120, 53, 15, 0.28)',
                        borderRadius: 4,
                        border: '1px solid rgba(250, 204, 21, 0.35)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 12, color: '#fde047' }}>
                          ★ [10환 초월기] {classDef.transcendSkill.name} Lv.{hunter.skills.transcendLevel ?? 0}/5
                        </div>
                        <div className="muted" style={{ fontSize: 10 }}>
                          {classDef.transcendSkill.description}
                        </div>
                      </div>
                      <button
                        className="btn btn-sm btn-gold"
                        disabled={hunter.reincarnations < 10 || (hunter.skills.transcendLevel ?? 0) >= 5}
                        onClick={() => onUpgradeSkill(hunter.id, 'transcendLevel')}
                      >
                        {hunter.reincarnations < 10
                          ? '10환 해금'
                          : (hunter.skills.transcendLevel ?? 0) >= 5
                            ? 'MAX'
                            : `영혼 ${40 + (hunter.skills.transcendLevel ?? 0) * 35}`}
                      </button>
                    </div>
                  </div>

                  {/* 2nd (3 Branches!) / 3rd / 4th Advancement & Infinite Reincarnation */}
                  <div className="grid-2">
                    <div className="card col">
                      <strong>직업 전직 (2차 3갈래 → 3차 → 4차 파라곤)</strong>
                      {hunter.advancementTier === 1 && (
                        <div className="col" style={{ gap: 5 }}>
                          <div className="muted" style={{ fontSize: 10 }}>
                            Lv.35 이상(또는 1환+) 시 3갈래 중 택1 (비용 800G)
                          </div>
                          {(['A', 'B', 'C'] as const).map((br) => {
                            const sp = classDef.branches[br]
                            return (
                              <button
                                key={br}
                                className="btn btn-sm btn-gold"
                                style={{ justifyContent: 'space-between', textAlign: 'left' }}
                                onClick={() => onAdvanceClass(hunter.id, br)}
                              >
                                <span>{sp.tier2Name}</span>
                                <span style={{ fontSize: 10, opacity: 0.9 }}>{sp.summary}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {hunter.advancementTier === 2 && (
                        <>
                          <p className="muted" style={{ fontSize: 11 }}>
                            Lv.70 이상(또는 1환+) 시 최종 계열{' '}
                            <strong style={{ color: '#fde047' }}>
                              {classDef.branches[hunter.advancementBranch ?? 'A'].tier3Name}
                            </strong>
                            (으)로 3차 승급 (4,500G)
                          </p>
                          <button
                            className="btn btn-gold btn-sm"
                            onClick={() => onAdvanceClass(hunter.id, hunter.advancementBranch ?? 'A')}
                          >
                            3차 전직: {classDef.branches[hunter.advancementBranch ?? 'A'].tier3Name}
                          </button>
                        </>
                      )}
                      {hunter.advancementTier === 3 && (
                        <>
                          <p className="muted" style={{ fontSize: 11 }}>
                            5환생 달성 후 <strong>파라곤 인장 3개 + 25,000G</strong>로 4차 파라곤 각성!
                          </p>
                          <button
                            className="btn btn-blue btn-sm"
                            disabled={hunter.reincarnations < 5 || state.paragonSeals < 3}
                            onClick={() => onAdvanceClass(hunter.id, hunter.advancementBranch ?? 'A')}
                          >
                            4차 파라곤 각성 ({classDef.paragonTitle})
                          </button>
                        </>
                      )}
                      {hunter.advancementTier === 4 && (
                        <div style={{ color: '#38bdf8', fontSize: 12, fontWeight: 800 }}>
                          ★ 4차 파라곤 [{classDef.paragonTitle}] 각성 완료! [4차 파라곤 트리] 탭에서 스킬을 개조하세요.
                        </div>
                      )}
                    </div>

                    <div className="card col">
                      <strong>
                        <RefreshCw size={13} style={{ verticalAlign: -2 }} /> 무한 환생 (현재 {hunter.reincarnations}환 · 최대 Lv.{curMaxLv})
                      </strong>
                      <div className="muted" style={{ fontSize: 10, lineHeight: 1.45 }}>
                        • 0~5환: Lv.100 | 6~10환: +5씩 | 11~20환: +2씩 | 21환+: +1씩<br />
                        • 마일스톤:{' '}
                        <span style={{ whiteSpace: 'nowrap', color: hunter.reincarnations >= 5 ? '#4ade80' : undefined }}>5환(무한개방)</span> ·{' '}
                        <span style={{ whiteSpace: 'nowrap', color: hunter.reincarnations >= 10 ? '#facc15' : undefined }}>10환(초월기)</span> ·{' '}
                        <span style={{ whiteSpace: 'nowrap', color: hunter.reincarnations >= 15 ? '#38bdf8' : undefined }}>15환(쿨감/드랍)</span> ·{' '}
                        <span style={{ whiteSpace: 'nowrap', color: hunter.reincarnations >= 20 ? '#fb7185' : undefined }}>20환(불사의의지)</span>
                      </div>
                      <button
                        className="btn btn-green btn-sm"
                        disabled={hunter.level < curMaxLv}
                        onClick={() => onReincarnate(hunter.id)}
                      >
                        {hunter.reincarnations + 1}환생 (다음 최대 Lv.{nextMaxLv} · {reincCost.toLocaleString()}G)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'paragon' && (
                <div className="card col" style={{ gap: 10 }}>
                  <div className="row-between">
                    <strong style={{ color: '#38bdf8' }}>
                      4차 파라곤 스킬 개조 트리 — {classDef.paragonTitle}
                    </strong>
                    <span className="res-chip">보유 파라곤 인장: {state.paragonSeals}개</span>
                  </div>
                  {hunter.advancementTier < 4 ? (
                    <div className="muted" style={{ padding: 20, textAlign: 'center' }}>
                      헌터가 <strong>5환생 + 3차 전직</strong> 달성 후 [스킬 · 전직 · 무한 환생] 탭에서 4차 파라곤 각성을 완료하면 개방됩니다!
                    </div>
                  ) : (
                    <div className="grid-2">
                      {(
                        [
                          { key: 'skillMod1', name: `★ ${classDef.paragonMod1Name}`, desc: classDef.paragonMod1Desc, max: 5 },
                          { key: 'skillMod2', name: `★ ${classDef.paragonMod2Name}`, desc: classDef.paragonMod2Desc, max: 5 },
                          { key: 'atkNode', name: '파라곤 공격력 증폭', desc: '공격력 +4.5%/Lv', max: 10 },
                          { key: 'hpNode', name: '파라곤 생명력 증폭', desc: '최대 체력 +5%/Lv', max: 10 },
                          { key: 'critDmgNode', name: '파라곤 치명타 피해', desc: '치명타 피해 +4%/Lv', max: 10 },
                          { key: 'dmgRedNode', name: '파라곤 피해 감소', desc: '받는 피해 감소 +1.5%/Lv', max: 10 },
                        ] as const
                      ).map((node) => {
                        const lv = hunter.paragon?.[node.key] ?? 0
                        const sealCost = 1 + Math.floor(lv / 2)
                        const isMax = lv >= node.max
                        return (
                          <div key={node.key} className="card row-between">
                            <div>
                              <strong style={{ fontSize: 12, color: '#fef08a' }}>
                                {node.name} <span style={{ color: '#38bdf8' }}>Lv.{lv}/{node.max}</span>
                              </strong>
                              <div className="muted" style={{ fontSize: 10 }}>{node.desc}</div>
                            </div>
                            <button
                              className="btn btn-sm btn-blue"
                              disabled={isMax || state.paragonSeals < sealCost}
                              onClick={() => onUpgradeParagon(hunter.id, node.key)}
                            >
                              {isMax ? 'MAX' : `인장 ${sealCost}`}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
