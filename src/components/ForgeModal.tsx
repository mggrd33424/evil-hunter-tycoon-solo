import React, { useState } from 'react'
import { Coins, Crown, Flame, Hammer, RefreshCw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import {
  BONUS_STAT_META,
  CLASS_WEAPON_NAMES,
  DIFFICULTIES,
  EQUIP_SLOTS,
  EQUIP_SLOT_LIST,
  RARITY_META,
  getEnhanceRule,
} from '../data/combat'
import {
  IMPROVEMENT_META,
  RUNE_LIST,
  RUNE_META,
  UNIQUE_BLUEPRINTS,
  getTodayEvent,
} from '../data/endgame'
import { HUNTER_CLASSES, HUNTER_CLASS_LIST } from '../data/hunters'
import { hasSwindlerInTown } from '../engine/endgameActions'
import type {
  EquipSlot,
  EquipmentImprovement,
  GameState,
  HunterClass,
  RuneType,
} from '../types/game'

interface ForgeModalProps {
  state: GameState
  initialTab?: 'craft' | 'enhance'
  onCraft: (slot: EquipSlot, tierIndex: number, targetClass?: HunterClass) => void
  onEnhance: (itemId: string, useBlessing: boolean) => void
  onSacredEnhance: (itemId: string) => void
  onImprove: (itemId: string, target: EquipmentImprovement) => void
  onSocketRune: (itemId: string, rune: RuneType) => void
  onInheritCube: (donorId: string, targetId: string) => void
  onCraftUnique: (blueprintId: string) => void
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
  onSacredEnhance,
  onImprove,
  onSocketRune,
  onInheritCube,
  onCraftUnique,
  onEquip,
  onSell,
  onToggleAutoEquip,
  onClose,
}) => {
  const [tab, setTab] = useState<'craft' | 'enhance' | 'cube' | 'unique'>(initialTab)
  const [tierIndex, setTierIndex] = useState<number>(state.difficultyIndex)
  const [weaponClass, setWeaponClass] = useState<HunterClass>('berserker')
  const [selectedItemId, setSelectedItemId] = useState<string>(
    state.equipmentInventory[0]?.id ?? ''
  )
  const [useBlessing, setUseBlessing] = useState<boolean>(false)
  const [donorId, setDonorId] = useState<string>('')
  const [targetId, setTargetId] = useState<string>('')

  const diff = DIFFICULTIES[tierIndex] ?? DIFFICULTIES[0]
  const selectedItem =
    state.equipmentInventory.find((e) => e.id === selectedItemId) ??
    state.equipmentInventory[0]
  const dayEv = getTodayEvent(state.dayCount)
  const swindler = hasSwindlerInTown(state)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Hammer size={18} />
            <span>대장간 · 신성강화 · 룬 · 카오스 큐브 · 유니크</span>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <span className="res-chip">
              <Coins size={13} color="#facc15" /> {Math.floor(state.townGold).toLocaleString()}G
            </span>
            <span className="res-chip">
              <Sparkles size={13} color="#38bdf8" /> 강화석 {state.enhanceStones}
            </span>
            <span className="res-chip">신성돌 {state.sacredStones} / 빛신성 {state.shiningSacredStones}</span>
            <span className="res-chip">혼돈영혼 {state.chaosSouls}</span>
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
                일반 제작 (8부위)
              </button>
              <button
                className={`tab-btn ${tab === 'enhance' ? 'active' : ''}`}
                onClick={() => setTab('enhance')}
              >
                강화 · 신성(+5) · 개량 · 룬 ({state.equipmentInventory.length})
              </button>
              <button
                className={`tab-btn ${tab === 'cube' ? 'active' : ''}`}
                onClick={() => setTab('cube')}
              >
                카오스 큐브 계승
              </button>
              <button
                className={`tab-btn ${tab === 'unique' ? 'active' : ''}`}
                onClick={() => setTab('unique')}
              >
                유니크 & 특수 무기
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
                <div className="row" style={{ flexWrap: 'wrap', marginTop: 4 }}>
                  {diff.materials.map((m) => (
                    <span key={m.id} className="res-chip">
                      <span style={{ color: m.color }}>●</span> {m.name}:{' '}
                      <strong style={{ color: '#fef08a' }}>{state.materials[m.id] ?? 0}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="row" style={{ flexWrap: 'wrap' }}>
                <span className="muted" style={{ fontSize: 12 }}>무기 제작 직업 (6직업):</span>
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
                      <div className="muted" style={{ fontSize: 10 }}>
                        {def.atkWeight > 0 && `공 ~${Math.round(def.atkWeight * diff.equipBaseScale)} `}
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
              <div className="col" style={{ maxHeight: 470, overflowY: 'auto', paddingRight: 4 }}>
                {state.equipmentInventory.length === 0 ? (
                  <div className="card muted" style={{ textAlign: 'center', padding: 24 }}>
                    제작된 장비가 없습니다.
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
                          <strong style={{ color: eq.isUnique ? '#f43f5e' : rm.color, fontSize: 12 }}>
                            {eq.isUnique ? '★ ' : ''}{eq.name}{' '}
                            {eq.enhanceLevel > 0 ? `+${eq.enhanceLevel}` : ''}
                            {(eq.sacredLevel ?? 0) > 0 ? ` [${eq.sacredLevel}신성]` : ''}
                          </strong>
                          {owner && (
                            <span className="grade-badge" style={{ color: '#4ade80' }}>
                              {owner.name}
                            </span>
                          )}
                        </div>
                        <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
                          {EQUIP_SLOTS[eq.slot].name}
                          {eq.improvement && eq.improvement !== 'none'
                            ? ` · ${IMPROVEMENT_META[eq.improvement].name}`
                            : ''}
                          {eq.rune ? ` · ${RUNE_META[eq.rune].name}` : ''}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <div className="col" style={{ gap: 8 }}>
                {selectedItem ? (
                  (() => {
                    const rm = RARITY_META[selectedItem.rarity]
                    const rule = getEnhanceRule(
                      selectedItem.enhanceLevel,
                      Math.max(1, state.buildings.anvil.level)
                    )
                    const bonusOdds = dayEv.enhanceBonus + (swindler ? 0.05 : 0)
                    const finalOdds = Math.min(0.99, rule.successRate + bonusOdds)
                    const eligibleHunters = state.hunters.filter(
                      (h) =>
                        selectedItem.allowedClass === 'all' ||
                        selectedItem.allowedClass === h.hunterClass
                    )

                    return (
                      <>
                        <div className="card col">
                          <div className="row-between">
                            <strong style={{ color: selectedItem.isUnique ? '#f43f5e' : rm.color, fontSize: 15 }}>
                              [{rm.label}] {selectedItem.name}{' '}
                              {selectedItem.enhanceLevel > 0 ? `+${selectedItem.enhanceLevel}` : ''}{' '}
                              {(selectedItem.sacredLevel ?? 0) > 0 ? `[${selectedItem.sacredLevel}신성]` : ''}
                            </strong>
                            {!selectedItem.equippedBy && (
                              <button className="btn btn-sm btn-red" onClick={() => onSell(selectedItem.id)}>
                                <Trash2 size={12} /> 분해
                              </button>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: '#fde68a' }}>
                            {selectedItem.bonuses
                              .map((b) => `${BONUS_STAT_META[b.type].label}+${b.value}${BONUS_STAT_META[b.type].suffix}`)
                              .join(' · ')}
                          </div>
                          {(swindler || dayEv.enhanceBonus > 0) && (
                            <div style={{ fontSize: 10, color: '#4ade80' }}>
                              보너스 확률 적용 중: {swindler ? '타짜(+5%) ' : ''}{dayEv.enhanceBonus > 0 ? `[${dayEv.dayLabel}] 요일(+5%)` : ''}
                            </div>
                          )}
                        </div>

                        {/* Normal +20 & Sacred +5 Enhancement */}
                        <div className="grid-2">
                          <div className="card col">
                            <strong style={{ fontSize: 12 }}>
                              <Flame size={13} color="#f97316" style={{ verticalAlign: -2 }} /> 일반 강화 (+{selectedItem.enhanceLevel}/20 · {Math.round(finalOdds * 100)}%)
                            </strong>
                            <div className="muted" style={{ fontSize: 10 }}>
                              강화석 {Math.max(1, rule.stoneCost - (dayEv.enhanceBonus > 0 ? 1 : 0))} · {rule.goldCost.toLocaleString()}G
                            </div>
                            {rule.canDowngrade && (
                              <label className="row" style={{ fontSize: 10 }}>
                                <input
                                  type="checkbox"
                                  checked={useBlessing}
                                  disabled={state.blessingStones <= 0}
                                  onChange={(e) => setUseBlessing(e.target.checked)}
                                />
                                축복석 보호 ({state.blessingStones})
                              </label>
                            )}
                            <button
                              className="btn btn-sm btn-gold"
                              disabled={selectedItem.enhanceLevel >= 20 || state.buildings.anvil.level < 1}
                              onClick={() => onEnhance(selectedItem.id, rule.canDowngrade && useBlessing)}
                            >
                              일반 강화 시도
                            </button>
                          </div>

                          <div className="card col">
                            <strong style={{ fontSize: 12, color: '#38bdf8' }}>
                              <ShieldCheck size={13} style={{ verticalAlign: -2 }} /> 신성 강화 ({selectedItem.sacredLevel ?? 0}/5신성)
                            </strong>
                            <div className="muted" style={{ fontSize: 10 }}>
                              {(selectedItem.sacredLevel ?? 0) === 4
                                ? '5신성: 빛나는 신성돌 1개 (방어구 받피감+18% / 악세 HP 대폭증폭!)'
                                : `필요: 신성의 돌 ${1 + (selectedItem.sacredLevel ?? 0)}개`}
                            </div>
                            <button
                              className="btn btn-sm btn-blue"
                              disabled={(selectedItem.sacredLevel ?? 0) >= 5}
                              onClick={() => onSacredEnhance(selectedItem.id)}
                            >
                              {(selectedItem.sacredLevel ?? 0) >= 5 ? '5신성 MAX' : '신성 강화 시도'}
                            </button>
                          </div>
                        </div>

                        {/* Improvement (6정의 2헌신) & Rune Socket */}
                        <div className="grid-2">
                          <div className="card col">
                            <strong style={{ fontSize: 12 }}>
                              장비 개량 (현재: {IMPROVEMENT_META[selectedItem.improvement ?? 'none'].name})
                            </strong>
                            <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                              {(['justice', 'devotion', 'fury', 'guardian'] as const).map((imp) => (
                                <button
                                  key={imp}
                                  className={`btn btn-sm ${selectedItem.improvement === imp ? 'btn-gold' : ''}`}
                                  style={{ padding: '2px 7px', fontSize: 10 }}
                                  title={IMPROVEMENT_META[imp].desc}
                                  onClick={() => onImprove(selectedItem.id, imp)}
                                >
                                  {IMPROVEMENT_META[imp].name}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="card col">
                            <strong style={{ fontSize: 12 }}>
                              룬 장착 (현재: {selectedItem.rune ? RUNE_META[selectedItem.rune].name : '없음'})
                            </strong>
                            <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                              {RUNE_LIST.map((rk) => (
                                <button
                                  key={rk}
                                  className="btn btn-sm"
                                  style={{ padding: '2px 6px', fontSize: 10 }}
                                  disabled={(state.runeInventory[rk] ?? 0) < 1}
                                  title={RUNE_META[rk].desc}
                                  onClick={() => onSocketRune(selectedItem.id, rk)}
                                >
                                  {RUNE_META[rk].name.replace('의 룬', '')}({state.runeInventory[rk] ?? 0})
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="card col">
                          <strong style={{ fontSize: 11 }}>헌터에게 바로 장착</strong>
                          <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                            {eligibleHunters.map((h) => (
                              <button
                                key={h.id}
                                className={`btn btn-sm ${selectedItem.equippedBy === h.id ? 'btn-green' : ''}`}
                                style={{ padding: '2px 7px', fontSize: 10 }}
                                onClick={() => onEquip(h.id, selectedItem.id)}
                              >
                                {h.name}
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

          {tab === 'cube' && (
            <div className="card col" style={{ gap: 10 }}>
              <strong style={{ color: '#c4b5fd', fontSize: 14 }}>
                <RefreshCw size={15} style={{ verticalAlign: -2 }} /> 카오스 큐브 장비 계승 (비용: 혼돈의 영혼 35개)
              </strong>
              <p className="muted" style={{ fontSize: 11 }}>
                기존에 잘 뽑아둔 하위 장비(재료)의 <strong>등급·옵션·룬·신성강화·개량</strong>을 같은 부위의 상위 티어 장비(대상)로 완벽 계승합니다! (유니크 장비 계승 불가)
              </p>
              <div className="grid-2">
                <div className="col">
                  <strong style={{ fontSize: 12 }}>1. 재료 장비 (소멸 · 미착용)</strong>
                  <select
                    value={donorId}
                    onChange={(e) => setDonorId(e.target.value)}
                    style={{ padding: 8, background: '#140f0c', color: '#f4ebd7', border: '1px solid #7b592c', borderRadius: 4 }}
                  >
                    <option value="">재료 장비 선택...</option>
                    {state.equipmentInventory
                      .filter((e) => !e.equippedBy && !e.isUnique)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          [{RARITY_META[e.rarity].label}] {e.name} +{e.enhanceLevel} ({EQUIP_SLOTS[e.slot].name})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="col">
                  <strong style={{ fontSize: 12 }}>2. 계승 받을 상위 장비 (유지)</strong>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    style={{ padding: 8, background: '#140f0c', color: '#f4ebd7', border: '1px solid #7b592c', borderRadius: 4 }}
                  >
                    <option value="">대상 장비 선택...</option>
                    {state.equipmentInventory
                      .filter((e) => !e.isUnique && e.id !== donorId)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          [{RARITY_META[e.rarity].label}] {e.name} +{e.enhanceLevel} ({EQUIP_SLOTS[e.slot].name})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <button
                className="btn btn-gold"
                disabled={!donorId || !targetId || state.chaosSouls < 35}
                onClick={() => {
                  onInheritCube(donorId, targetId)
                  setDonorId('')
                }}
              >
                카오스 큐브 계승 실행 (혼돈의 영혼 35)
              </button>
            </div>
          )}

          {tab === 'unique' && (
            <div className="col" style={{ gap: 8 }}>
              <div className="card muted" style={{ fontSize: 11 }}>
                <Crown size={13} color="#facc15" style={{ verticalAlign: -2 }} /> <strong>유니크 장비</strong>는 헌터당 최대 2개까지 장착 가능하며 고유 특수 효과를 발동합니다. <strong>특수 무기</strong>(뮬니르·우라노스·영웅WB)는 콜로세움 코인 또는 혼돈의 영혼으로 제작합니다. (보유 콜로세움 코인: {state.colosseum.coins}, 피닉스 깃털: {state.phoenixFeathers}, 혼돈영혼: {state.chaosSouls})
              </div>
              <div className="grid-2" style={{ maxHeight: 380, overflowY: 'auto' }}>
                {UNIQUE_BLUEPRINTS.map((bp) => (
                  <div key={bp.id} className="card col" style={{ borderColor: bp.isUnique ? '#f43f5e' : '#facc15' }}>
                    <div className="row-between">
                      <strong style={{ color: bp.isUnique ? '#fb7185' : '#fde047', fontSize: 13 }}>
                        {bp.name}
                      </strong>
                      <span className="grade-badge">
                        {EQUIP_SLOTS[bp.slot].name}
                        {bp.allowedClass !== 'all' ? ` · ${HUNTER_CLASSES[bp.allowedClass].name}` : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: '#86efac' }}>{bp.effectDesc}</div>
                    <div className="row-between" style={{ marginTop: 4 }}>
                      <span className="muted" style={{ fontSize: 10 }}>
                        {bp.costGold.toLocaleString()}G · 혼돈영혼 {bp.costChaosSouls} · 깃털 {bp.costFeathers}
                        {bp.costColosseumCoins ? ` · 코인 ${bp.costColosseumCoins}` : ''}
                      </span>
                      <button
                        className="btn btn-sm btn-gold"
                        onClick={() => onCraftUnique(bp.id)}
                      >
                        제작
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
