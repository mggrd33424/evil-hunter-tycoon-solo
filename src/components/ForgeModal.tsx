import React, { useState } from 'react'
import { Coins, Flame, Hammer, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import {
  BONUS_STAT_META,
  CLASS_WEAPON_NAMES,
  DIFFICULTIES,
  EQUIP_SLOTS,
  EQUIP_SLOT_LIST,
  RARITY_META,
  getEnhanceRule,
} from '../data/combat'
import { HUNTER_CLASSES, HUNTER_CLASS_LIST } from '../data/hunters'
import type { EquipSlot, GameState, HunterClass } from '../types/game'

interface ForgeModalProps {
  state: GameState
  initialTab?: 'craft' | 'enhance'
  onCraft: (slot: EquipSlot, tierIndex: number, targetClass?: HunterClass) => void
  onEnhance: (itemId: string, useBlessing: boolean) => void
  onEquip: (hunterId: string, itemId: string) => void
  onSell: (itemId: string) => void
  onToggleAutoEquip: () => void
  onClose: () => void
}

export const ForgeModal: React.FC<ForgeModalProps> = ({
  state,
  initialTab = 'craft',
  onCraft,
  onEnhance,
  onEquip,
  onSell,
  onToggleAutoEquip,
  onClose,
}) => {
  const [tab, setTab] = useState<'craft' | 'enhance'>(initialTab)
  const [tierIndex, setTierIndex] = useState<number>(state.difficultyIndex)
  const [weaponClass, setWeaponClass] = useState<HunterClass>('berserker')
  const [selectedItemId, setSelectedItemId] = useState<string>(
    state.equipmentInventory[0]?.id ?? ''
  )
  const [useBlessing, setUseBlessing] = useState<boolean>(false)

  const diff = DIFFICULTIES[tierIndex] ?? DIFFICULTIES[0]
  const selectedItem =
    state.equipmentInventory.find((e) => e.id === selectedItemId) ??
    state.equipmentInventory[0]

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Hammer size={18} />
            <span>대장간 & 강화소</span>
          </div>
          <div className="row">
            <span className="res-chip">
              <Coins size={13} color="#facc15" /> {state.townGold.toLocaleString()}G
            </span>
            <span className="res-chip">
              <Sparkles size={13} color="#38bdf8" /> 강화석 {state.enhanceStones}
            </span>
            <span className="res-chip">
              <ShieldCheck size={13} color="#fde047" /> 축복석 {state.blessingStones}
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="row-between" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
            <div className="modal-tabs" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
              <button
                className={`tab-btn ${tab === 'craft' ? 'active' : ''}`}
                onClick={() => setTab('craft')}
              >
                장비 제작 (대장간 Lv.{state.buildings.forge.level})
              </button>
              <button
                className={`tab-btn ${tab === 'enhance' ? 'active' : ''}`}
                onClick={() => setTab('enhance')}
              >
                장비 보관함 & 강화 (+20) ({state.equipmentInventory.length}개)
              </button>
            </div>
            <label className="row" style={{ fontSize: 11, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={state.autoEquipBetter}
                onChange={onToggleAutoEquip}
              />
              더 좋은 장비 자동 장착
            </label>
          </div>

          {tab === 'craft' && (
            <div className="col" style={{ gap: 10 }}>
              {/* Difficulty Tier Selector */}
              <div className="card col">
                <div className="row-between" style={{ flexWrap: 'wrap' }}>
                  <strong>제작 티어 선택</strong>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>
                    {DIFFICULTIES.map((d) => {
                      const unlocked = d.index <= state.highestDifficultyUnlocked
                      return (
                        <button
                          key={d.id}
                          className={`btn btn-sm ${tierIndex === d.index ? 'btn-gold' : ''}`}
                          disabled={!unlocked}
                          onClick={() => setTierIndex(d.index)}
                        >
                          {d.equipSetName} ({d.shortName})
                        </button>
                      )
                    })}
                  </div>
                </div>
                {/* Tier Materials Display */}
                <div className="row" style={{ flexWrap: 'wrap', marginTop: 4 }}>
                  {diff.materials.map((m) => (
                    <span key={m.id} className="res-chip">
                      <span style={{ color: m.color }}>●</span> {m.name}:{' '}
                      <strong style={{ color: '#fef08a' }}>{state.materials[m.id] ?? 0}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Weapon Class Selector */}
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <span className="muted" style={{ fontSize: 12 }}>무기 제작 직업 지정:</span>
                {HUNTER_CLASS_LIST.map((cls) => (
                  <button
                    key={cls}
                    className={`btn btn-sm ${weaponClass === cls ? 'btn-blue' : ''}`}
                    onClick={() => setWeaponClass(cls)}
                  >
                    {HUNTER_CLASSES[cls].name} ({CLASS_WEAPON_NAMES[cls]})
                  </button>
                ))}
              </div>

              {/* 7 Equipment Slot Recipes */}
              <div className="grid-3">
                {EQUIP_SLOT_LIST.map((slot) => {
                  const def = EQUIP_SLOTS[slot]
                  const matA = diff.materials.find((m) => m.kind === def.matAKind)!
                  const matB = def.matBKind
                    ? diff.materials.find((m) => m.kind === def.matBKind)
                    : undefined
                  const goldCost = Math.round(def.goldCostBase * diff.goldScale)
                  const haveA = state.materials[matA.id] ?? 0
                  const haveB = matB ? state.materials[matB.id] ?? 0 : 999
                  const canCraft =
                    haveA >= def.matACount &&
                    (!matB || !def.matBCount || haveB >= def.matBCount) &&
                    state.townGold >= goldCost

                  const label =
                    slot === 'weapon'
                      ? `${diff.equipSetName} ${CLASS_WEAPON_NAMES[weaponClass]}`
                      : `${diff.equipSetName} ${def.name}`

                  return (
                    <div key={slot} className="card col">
                      <strong style={{ color: diff.color, fontSize: 13 }}>{label}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>
                        {def.atkWeight > 0 && `기본 공 ~${Math.round(def.atkWeight * diff.equipBaseScale)} `}
                        {def.defWeight > 0 && `방 ~${Math.round(def.defWeight * diff.equipBaseScale)} `}
                        {def.hpWeight > 0 && `체 ~${Math.round(def.hpWeight * diff.equipBaseScale)}`}
                      </div>
                      <div style={{ fontSize: 11, marginTop: 4 }} className="col">
                        <div style={{ color: haveA >= def.matACount ? '#86efac' : '#fca5a5' }}>
                          • {matA.name}: {haveA} / {def.matACount}
                        </div>
                        {matB && def.matBCount && (
                          <div style={{ color: haveB >= def.matBCount ? '#86efac' : '#fca5a5' }}>
                            • {matB.name}: {haveB} / {def.matBCount}
                          </div>
                        )}
                        <div style={{ color: state.townGold >= goldCost ? '#fde68a' : '#fca5a5' }}>
                          • 비용: {goldCost.toLocaleString()} G
                        </div>
                      </div>
                      <button
                        className={`btn btn-sm ${canCraft ? 'btn-gold' : ''}`}
                        disabled={!canCraft}
                        style={{ marginTop: 6 }}
                        onClick={() =>
                          onCraft(slot, tierIndex, slot === 'weapon' ? weaponClass : undefined)
                        }
                      >
                        <Hammer size={12} /> 제작하기
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {tab === 'enhance' && (
            <div className="split-layout">
              {/* Equipment Inventory List */}
              <div className="col" style={{ maxHeight: 460, overflowY: 'auto', paddingRight: 4 }}>
                {state.equipmentInventory.length === 0 ? (
                  <div className="card muted" style={{ textAlign: 'center', padding: 24 }}>
                    제작된 장비가 없습니다. [장비 제작] 탭에서 첫 장비를 만드세요!
                  </div>
                ) : (
                  state.equipmentInventory.map((eq) => {
                    const rm = RARITY_META[eq.rarity]
                    const owner = eq.equippedBy
                      ? state.hunters.find((h) => h.id === eq.equippedBy)
                      : undefined
                    return (
                      <div
                        key={eq.id}
                        className={`card ${selectedItem?.id === eq.id ? 'selected' : ''}`}
                        style={{ cursor: 'pointer', padding: '7px 9px' }}
                        onClick={() => setSelectedItemId(eq.id)}
                      >
                        <div className="row-between">
                          <strong style={{ color: rm.color, fontSize: 12 }}>
                            [{rm.label}] {eq.name}{' '}
                            {eq.enhanceLevel > 0 ? `+${eq.enhanceLevel}` : ''}
                          </strong>
                          {owner && (
                            <span className="grade-badge" style={{ color: '#4ade80' }}>
                              {owner.name}
                            </span>
                          )}
                        </div>
                        <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
                          {EQUIP_SLOTS[eq.slot].name}
                          {eq.allowedClass !== 'all' && eq.allowedClass
                            ? ` · ${HUNTER_CLASSES[eq.allowedClass].name} 전용`
                            : ''}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Selected Equipment Enhance & Quick Equip Panel */}
              <div className="col" style={{ gap: 10 }}>
                {selectedItem ? (
                  (() => {
                    const rm = RARITY_META[selectedItem.rarity]
                    const enhMult =
                      1 +
                      selectedItem.enhanceLevel * 0.14 +
                      Math.max(0, selectedItem.enhanceLevel - 10) * 0.08
                    const rule = getEnhanceRule(
                      selectedItem.enhanceLevel,
                      Math.max(1, state.buildings.anvil.level)
                    )
                    const anvilBuilt = state.buildings.anvil.level >= 1
                    const eligibleHunters = state.hunters.filter(
                      (h) =>
                        selectedItem.allowedClass === 'all' ||
                        selectedItem.allowedClass === h.hunterClass
                    )

                    return (
                      <>
                        <div className="card col">
                          <div className="row-between">
                            <strong style={{ color: rm.color, fontSize: 16 }}>
                              [{rm.label}] {selectedItem.name}{' '}
                              {selectedItem.enhanceLevel > 0
                                ? `+${selectedItem.enhanceLevel}`
                                : ''}
                            </strong>
                            {!selectedItem.equippedBy && (
                              <button
                                className="btn btn-sm btn-red"
                                onClick={() => onSell(selectedItem.id)}
                              >
                                <Trash2 size={12} /> 분해/판매
                              </button>
                            )}
                          </div>
                          <div className="row" style={{ gap: 12, fontSize: 12, marginTop: 4 }}>
                            {selectedItem.baseAtk > 0 && (
                              <span>
                                공격력:{' '}
                                <strong style={{ color: '#fca5a5' }}>
                                  +{Math.round(selectedItem.baseAtk * enhMult)}
                                </strong>
                              </span>
                            )}
                            {selectedItem.baseDef > 0 && (
                              <span>
                                방어력:{' '}
                                <strong style={{ color: '#93c5fd' }}>
                                  +{Math.round(selectedItem.baseDef * enhMult)}
                                </strong>
                              </span>
                            )}
                            {selectedItem.baseHp > 0 && (
                              <span>
                                체력:{' '}
                                <strong style={{ color: '#86efac' }}>
                                  +{Math.round(selectedItem.baseHp * enhMult)}
                                </strong>
                              </span>
                            )}
                          </div>
                          <div className="col" style={{ gap: 3, marginTop: 6 }}>
                            {selectedItem.bonuses.map((b, i) => (
                              <div key={i} style={{ fontSize: 11, color: '#fde68a' }}>
                                ★ {BONUS_STAT_META[b.type].label} +{b.value}
                                {BONUS_STAT_META[b.type].suffix}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Enhancement Anvil */}
                        <div className="card col">
                          <div className="row-between">
                            <strong>
                              <Flame size={14} color="#f97316" style={{ verticalAlign: -2 }} /> 장비 강화
                              (+{selectedItem.enhanceLevel} → +{Math.min(20, selectedItem.enhanceLevel + 1)})
                            </strong>
                            <span style={{ color: '#38bdf8', fontWeight: 800 }}>
                              성공 확률 {Math.round(rule.successRate * 100)}%
                            </span>
                          </div>
                          {!anvilBuilt ? (
                            <div style={{ color: '#fca5a5', fontSize: 12 }}>
                              강화소가 아직 건설되지 않았습니다. 타운홀 Lv.2 달성 후 [마을/건설]에서 강화소를 지으세요!
                            </div>
                          ) : selectedItem.enhanceLevel >= 20 ? (
                            <div style={{ color: '#facc15', fontWeight: 800 }}>
                              ★ 최대 강화(+20) 완료!
                            </div>
                          ) : (
                            <>
                              <div className="row" style={{ gap: 12, fontSize: 11 }}>
                                <span>
                                  필요 강화석:{' '}
                                  <strong
                                    style={{
                                      color:
                                        state.enhanceStones >= rule.stoneCost
                                          ? '#86efac'
                                          : '#fca5a5',
                                    }}
                                  >
                                    {rule.stoneCost}개
                                  </strong>
                                </span>
                                <span>
                                  비용:{' '}
                                  <strong
                                    style={{
                                      color:
                                        state.townGold >= rule.goldCost ? '#fde68a' : '#fca5a5',
                                    }}
                                  >
                                    {rule.goldCost.toLocaleString()}G
                                  </strong>
                                </span>
                                {rule.canDowngrade && (
                                  <span style={{ color: '#fb923c' }}>
                                    ※ +10 이상 실패 시 하락 위험
                                  </span>
                                )}
                              </div>

                              {rule.canDowngrade && (
                                <label className="row" style={{ fontSize: 11, cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={useBlessing}
                                    disabled={state.blessingStones <= 0}
                                    onChange={(e) => setUseBlessing(e.target.checked)}
                                  />
                                  축복의 돌 사용 (하락 방지 · 보유 {state.blessingStones}개)
                                </label>
                              )}

                              <button
                                className="btn btn-gold"
                                disabled={
                                  state.enhanceStones < rule.stoneCost ||
                                  state.townGold < rule.goldCost
                                }
                                onClick={() =>
                                  onEnhance(
                                    selectedItem.id,
                                    rule.canDowngrade && useBlessing && state.blessingStones > 0
                                  )
                                }
                              >
                                <Flame size={14} /> 강화 시도!
                              </button>
                            </>
                          )}
                        </div>

                        {/* Quick Equip to Hunter */}
                        <div className="card col">
                          <strong style={{ fontSize: 12 }}>헌터에게 바로 장착</strong>
                          <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>
                            {eligibleHunters.map((h) => (
                              <button
                                key={h.id}
                                className={`btn btn-sm ${selectedItem.equippedBy === h.id ? 'btn-green' : ''}`}
                                onClick={() => onEquip(h.id, selectedItem.id)}
                              >
                                {h.name} (Lv.{h.level})
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )
                  })()
                ) : (
                  <div className="card muted" style={{ padding: 28, textAlign: 'center' }}>
                    왼쪽 목록에서 장비를 선택하세요.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
