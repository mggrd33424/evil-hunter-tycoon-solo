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
} from '../data/hunters'
import { HUNTING_ZONE_LIST } from '../data/world'
import { computeHunterStats } from '../engine/hunterFactory'
import type { EquipSlot, GameState, HuntingZoneId } from '../types/game'

interface HuntersModalProps {
  state: GameState
  initialHunterId?: string | null
  onAssignZone: (hunterId: string, zoneId: HuntingZoneId) => void
  onEquipItem: (hunterId: string, itemId: string) => void
  onUnequipItem: (hunterId: string, slot: EquipSlot) => void
  onUpgradeSkill: (hunterId: string, skillKey: 'active1Level' | 'active2Level' | 'passiveLevel') => void
  onAdvanceClass: (hunterId: string, branch?: 'A' | 'B') => void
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
  onReincarnate,
  onRerollTrait,
  onBanish,
  onFocusCamera,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialHunterId ?? state.hunters[0]?.id ?? ''
  )
  const [subTab, setSubTab] = useState<'overview' | 'equip' | 'skills'>('overview')
  const [pickingSlot, setPickingSlot] = useState<EquipSlot | null>(null)

  const hunter = state.hunters.find((h) => h.id === selectedId) ?? state.hunters[0]
  if (!hunter) return null

  const stats = computeHunterStats(hunter, state)
  const classDef = HUNTER_CLASSES[hunter.hunterClass]
  const rankMeta = HUNTER_RANK_META[hunter.rank]
  const trait = TRAIT_MAP[hunter.traitId]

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
          <button className="modal-close" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="modal-body">
          <div className="split-layout">
            {/* Left Roster List */}
            <div className="col" style={{ maxHeight: 530, overflowY: 'auto', paddingRight: 4 }}>
              {state.hunters.map((h) => {
                const s = computeHunterStats(h, state)
                const rm = HUNTER_RANK_META[h.rank]
                const cd = HUNTER_CLASSES[h.hunterClass]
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
                        Lv.{h.level} {h.reincarnations > 0 ? `(${h.reincarnations}환)` : ''}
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
              {/* Header Banner */}
              <div className="card row-between">
                <div>
                  <div className="row">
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
                        {hunter.reincarnations}환생
                      </span>
                    )}
                  </div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                    Lv.{hunter.level} (EXP {hunter.xp}/{hunter.xpToNext}) · 소지금{' '}
                    {hunter.gold.toLocaleString()}G · 처치 {hunter.kills.toLocaleString()}마리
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
                  <button
                    className="btn btn-sm btn-red"
                    onClick={() => onBanish(hunter.id)}
                  >
                    <Trash2 size={12} /> 추방
                  </button>
                </div>
              </div>

              {/* Sub-tabs */}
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
                  장비 슬롯 (7)
                </button>
                <button
                  className={`tab-btn ${subTab === 'skills' ? 'active' : ''}`}
                  onClick={() => setSubTab('skills')}
                >
                  스킬 · 전직 · 환생
                </button>
              </div>

              {subTab === 'overview' && (
                <div className="col" style={{ gap: 10 }}>
                  {/* 4 Needs Bars */}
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
                      <span style={{ width: 62, textAlign: 'right' }}>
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

                  {/* Color Stat Grades & Final Combat Stats */}
                  <div className="card col">
                    <div className="row-between">
                      <strong>기본 잠재력 등급 (원본 색깔 등급)</strong>
                      <span style={{ color: '#facc15', fontWeight: 800 }}>
                        전투력 {stats.combatPower.toLocaleString()}
                      </span>
                    </div>
                    <div className="stat-grade-grid">
                      {STAT_KEYS.map(({ key, label }) => {
                        const g = STAT_GRADE_META[hunter.grades[key]]
                        return (
                          <div key={key} className="stat-grade-cell">
                            <span>{label}</span>
                            <span style={{ color: g.color, fontWeight: 800 }}>{g.label}</span>
                          </div>
                        )
                      })}
                    </div>
                    <div className="grid-3" style={{ fontSize: 11, marginTop: 4 }}>
                      <div>공격력: <strong style={{ color: '#fca5a5' }}>{stats.atk.toLocaleString()}</strong></div>
                      <div>방어력: <strong style={{ color: '#93c5fd' }}>{stats.def.toLocaleString()}</strong></div>
                      <div>공격속도: <strong>{stats.atkSpd}/s</strong></div>
                      <div>치명타: <strong>{Math.round(stats.critChance * 100)}% (x{stats.critDmg.toFixed(2)})</strong></div>
                      <div>회피율: <strong>{Math.round(stats.evaChance * 100)}%</strong></div>
                      <div>흡혈: <strong style={{ color: '#4ade80' }}>{Math.round(stats.lifesteal * 100)}%</strong></div>
                    </div>
                  </div>

                  {/* Trait & Zone Assignment */}
                  <div className="grid-2">
                    <div className="card col">
                      <div className="row-between">
                        <strong>성격: [{trait?.name}]</strong>
                        <button
                          className="btn btn-sm btn-blue"
                          onClick={() => onRerollTrait(hunter.id)}
                        >
                          <Dices size={12} /> 변경 ({state.traitPotions > 0 ? `비약 ${state.traitPotions}` : '25보석'})
                        </button>
                      </div>
                      <p className="muted" style={{ fontSize: 11 }}>{trait?.description}</p>
                    </div>

                    <div className="card col">
                      <strong>사냥터 배치</strong>
                      <div className="row" style={{ flexWrap: 'wrap' }}>
                        {HUNTING_ZONE_LIST.map((z) => (
                          <button
                            key={z.id}
                            className={`btn btn-sm ${hunter.assignedZone === z.id ? 'btn-gold' : ''}`}
                            onClick={() => onAssignZone(hunter.id, z.id)}
                          >
                            제{z.index + 1}사냥터
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'equip' && (
                <div className="col" style={{ gap: 8 }}>
                  <div className="grid-2">
                    {EQUIP_SLOT_LIST.map((slot) => {
                      const eqId = hunter.equipment[slot]
                      const eq = eqId
                        ? state.equipmentInventory.find((i) => i.id === eqId)
                        : undefined
                      const rMeta = eq ? RARITY_META[eq.rarity] : null
                      return (
                        <div
                          key={slot}
                          className={`card ${pickingSlot === slot ? 'selected' : ''}`}
                        >
                          <div className="row-between">
                            <span className="muted" style={{ fontSize: 11 }}>
                              {EQUIP_SLOTS[slot].name}
                            </span>
                            <div className="row" style={{ gap: 4 }}>
                              <button
                                className="btn btn-sm"
                                onClick={() => setPickingSlot(pickingSlot === slot ? null : slot)}
                              >
                                변경
                              </button>
                              {eq && (
                                <button
                                  className="btn btn-sm btn-red"
                                  onClick={() => onUnequipItem(hunter.id, slot)}
                                >
                                  해제
                                </button>
                              )}
                            </div>
                          </div>
                          {eq && rMeta ? (
                            <div style={{ marginTop: 4 }}>
                              <div style={{ color: rMeta.color, fontWeight: 800, fontSize: 12 }}>
                                [{rMeta.label}] {eq.name}{' '}
                                {eq.enhanceLevel > 0 ? `+${eq.enhanceLevel}` : ''}
                              </div>
                              <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
                                {eq.baseAtk > 0 && `공+${eq.baseAtk} `}
                                {eq.baseDef > 0 && `방+${eq.baseDef} `}
                                {eq.baseHp > 0 && `체+${eq.baseHp} `}
                                {eq.bonuses
                                  .map((b) => `${BONUS_STAT_META[b.type].label}+${b.value}${BONUS_STAT_META[b.type].suffix}`)
                                  .join(' · ')}
                              </div>
                            </div>
                          ) : (
                            <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                              미장착 (대장간에서 제작 가능)
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {pickingSlot && (
                    <div className="card col">
                      <strong style={{ color: '#fde047' }}>
                        [{EQUIP_SLOTS[pickingSlot].name}] 장착 가능한 보관함 장비 ({compatibleBagItems.length})
                      </strong>
                      {compatibleBagItems.length === 0 ? (
                        <div className="muted" style={{ fontSize: 11 }}>
                          장착 가능한 미착용 장비가 없습니다. 대장간에서 제작하세요!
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
                  {/* Class Skills (Academy) */}
                  <div className="card col">
                    <div className="row-between">
                      <strong>
                        <Sparkles size={13} style={{ verticalAlign: -2 }} /> 기술학교 스킬 (최대 Lv.
                        {state.buildings.academy.level})
                      </strong>
                    </div>
                    {(
                      [
                        { key: 'active1Level', title: classDef.active1.name, desc: classDef.active1.description, icon: <Swords size={13} /> },
                        { key: 'active2Level', title: classDef.active2.name, desc: classDef.active2.description, icon: <Crown size={13} /> },
                        { key: 'passiveLevel', title: `[패시브] ${classDef.passive.name}`, desc: classDef.passive.description, icon: <Shield size={13} /> },
                      ] as const
                    ).map((sk) => {
                      const curLvl = hunter.skills[sk.key]
                      const cost = Math.floor(150 * Math.pow(1.65, curLvl))
                      const canUp =
                        curLvl < state.buildings.academy.level &&
                        curLvl < 10 &&
                        state.townGold >= cost
                      return (
                        <div key={sk.key} className="row-between" style={{ padding: '4px 0' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 12 }}>
                              {sk.title} <span style={{ color: '#fde047' }}>Lv.{curLvl}</span>
                            </div>
                            <div className="muted" style={{ fontSize: 11 }}>{sk.desc}</div>
                          </div>
                          <button
                            className={`btn btn-sm ${canUp ? 'btn-gold' : ''}`}
                            disabled={!canUp}
                            onClick={() => onUpgradeSkill(hunter.id, sk.key)}
                          >
                            {curLvl >= 10 ? 'MAX' : `${cost.toLocaleString()}G 강화`}
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {/* 2nd / 3rd Class Advancement & Reincarnation */}
                  <div className="grid-2">
                    <div className="card col">
                      <strong>직업 전직 (수련장)</strong>
                      {hunter.advancementTier === 1 && (
                        <>
                          <p className="muted" style={{ fontSize: 11 }}>
                            Lv.35 이상(또는 1환 이상) 시 <strong>{classDef.tier2Name}</strong>(으)로 2차 전직 (800G)
                          </p>
                          <button
                            className="btn btn-gold"
                            onClick={() => onAdvanceClass(hunter.id, 'A')}
                          >
                            2차 전직: {classDef.tier2Name}
                          </button>
                        </>
                      )}
                      {hunter.advancementTier === 2 && (
                        <>
                          <p className="muted" style={{ fontSize: 11 }}>
                            Lv.70 이상(또는 1환 이상) 시 3차 분기 전직 가능 (4,500G)
                          </p>
                          <div className="col">
                            <button
                              className="btn btn-gold btn-sm"
                              onClick={() => onAdvanceClass(hunter.id, 'A')}
                            >
                              {classDef.tier3A.name} ({classDef.tier3A.bonusDesc})
                            </button>
                            <button
                              className="btn btn-blue btn-sm"
                              onClick={() => onAdvanceClass(hunter.id, 'B')}
                            >
                              {classDef.tier3B.name} ({classDef.tier3B.bonusDesc})
                            </button>
                          </div>
                        </>
                      )}
                      {hunter.advancementTier === 3 && (
                        <div style={{ color: '#4ade80', fontSize: 12, fontWeight: 700 }}>
                          ★ 최종 3차 전직 [{hunter.advancementName}] 완료!
                        </div>
                      )}
                    </div>

                    <div className="card col">
                      <strong>
                        <RefreshCw size={13} style={{ verticalAlign: -2 }} /> 환생 ({hunter.reincarnations}/5)
                      </strong>
                      <p className="muted" style={{ fontSize: 11 }}>
                        Lv.100 달성 시 환생하여 Lv.1부터 다시 성장하되, 모든 기본 스탯이 영구히 x1.68 증폭되며 보석 +30을 획득합니다!
                      </p>
                      <button
                        className="btn btn-green"
                        disabled={hunter.level < 100 || hunter.reincarnations >= 5}
                        onClick={() => onReincarnate(hunter.id)}
                      >
                        {hunter.reincarnations >= 5
                          ? '최대 환생 달성'
                          : `환생하기 (${Math.floor(3000 * Math.pow(2.4, hunter.reincarnations)).toLocaleString()}G)`}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
