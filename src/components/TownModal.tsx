import React, { useState } from 'react'
import { ArrowUpCircle, Building2, Coins, MapPin, ScrollText, ShoppingBag, Sparkles } from 'lucide-react'
import {
  BUILDING_LIST,
  getBuildingUpgradeCost,
  getMaxHunterCapacity,
  getServicePrice,
  getServiceRestoreAmount,
} from '../data/world'
import { MERCHANT_OFFERS } from '../engine/endgameActions'
import type { BuildingId, GameState, TownBuffBuildings } from '../types/game'

interface TownModalProps {
  state: GameState
  focusedBuildingId?: BuildingId | null
  onUpgrade: (id: BuildingId) => void
  onUpgradeTownBuff: (key: keyof TownBuffBuildings) => void
  onClaimBounty: (bountyId: string) => void
  onMerchantBuy: (offerId: string) => void
  onMerchantSellSurplus: () => void
  onFocusCamera: (x: number, y: number) => void
  onClose: () => void
}

const TOWN_BUFF_CARDS: { key: keyof TownBuffBuildings; name: string; desc: string; perLv: string }[] = [
  { key: 'bank', name: '은행 (금고)', desc: '마을 및 사냥 골드 획득량 영구 증가', perLv: '골드 +6%/Lv' },
  { key: 'fountainHp', name: '생명의 샘 · 체력', desc: '마을 전 헌터 최대 체력 영구 증가', perLv: '체력 +3.5%/Lv' },
  { key: 'fountainDef', name: '생명의 샘 · 방어', desc: '마을 전 헌터 방어력 영구 증가', perLv: '방어력 +3.2%/Lv' },
  { key: 'monumentAtk', name: '용기의 비석 · 공격', desc: '마을 전 헌터 공격력 영구 증가', perLv: '공격력 +3%/Lv' },
  { key: 'monumentCrit', name: '용기의 비석 · 치피', desc: '마을 전 헌터 치명타 피해 영구 증가', perLv: '치명타 피해 +4%/Lv' },
  { key: 'libraryDrop', name: '지식의 도서관', desc: '필드 재료 & 고급재료 드랍률 영구 증가', perLv: '드랍률 +3%/Lv' },
]

export const TownModal: React.FC<TownModalProps> = ({
  state,
  focusedBuildingId,
  onUpgrade,
  onUpgradeTownBuff,
  onClaimBounty,
  onMerchantBuy,
  onMerchantSellSurplus,
  onFocusCamera,
  onClose,
}) => {
  const [tab, setTab] = useState<'buildings' | 'buffs' | 'bounty'>('buildings')
  const thLevel = state.buildings.town_hall.level
  const maxHunters = getMaxHunterCapacity(thLevel)
  const diffScale = Math.max(1, Math.pow(1.45, state.difficultyIndex))

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Building2 size={18} />
            <span>마을 시설 · 4대 버프 건물 · 의뢰소 · 떠돌이 상인</span>
          </div>
          <div className="row">
            <span className="res-chip">
              <Coins size={13} color="#facc15" /> {Math.floor(state.townGold).toLocaleString()} G
            </span>
            <span className="res-chip">피닉스 깃털 {state.phoenixFeathers}</span>
            <span className="res-chip">
              정원 {state.hunters.length}/{maxHunters}명
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body col" style={{ gap: 10 }}>
          <div className="modal-tabs" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${tab === 'buildings' ? 'active' : ''}`}
              onClick={() => setTab('buildings')}
            >
              기본 시설 건설 (13종)
            </button>
            <button
              className={`tab-btn ${tab === 'buffs' ? 'active' : ''}`}
              onClick={() => setTab('buffs')}
            >
              4대 마을 버프 건물 (은행·샘·비석·도서관)
            </button>
            <button
              className={`tab-btn ${tab === 'bounty' ? 'active' : ''}`}
              onClick={() => setTab('bounty')}
            >
              의뢰소 & 떠돌이 상인 (DAY {state.dayCount})
            </button>
          </div>

          {tab === 'buildings' && (
            <div className="grid-3">
              {BUILDING_LIST.map((def) => {
                const bState = state.buildings[def.id]
                const cost = getBuildingUpgradeCost(def.id, bState.level)
                const isLocked = bState.level === 0 && thLevel < def.unlockTownHallLevel
                const cappedByTH = def.id !== 'town_hall' && bState.level > 0 && bState.level >= thLevel
                const isMax = bState.level >= def.maxLevel
                const canAfford = state.townGold >= cost && !isLocked && !cappedByTH && !isMax

                return (
                  <div
                    key={def.id}
                    className={`card col ${focusedBuildingId === def.id ? 'selected' : ''}`}
                  >
                    <div className="row-between">
                      <div>
                        <strong style={{ color: '#fef08a', fontSize: 13 }}>{def.name}</strong>
                        <div className="muted" style={{ fontSize: 11 }}>
                          {bState.level === 0
                            ? `미건설 (마을회관 Lv.${def.unlockTownHallLevel} 필요)`
                            : `Lv.${bState.level} / ${def.maxLevel}`}
                        </div>
                      </div>
                      <button
                        className="icon-btn"
                        title="지도에서 위치 보기"
                        onClick={() => {
                          onFocusCamera(def.doorX, def.doorY)
                          onClose()
                        }}
                      >
                        <MapPin size={12} />
                      </button>
                    </div>

                    <p className="muted" style={{ fontSize: 11, lineHeight: 1.45, flex: 1 }}>
                      {def.description}
                    </p>

                    {def.category === 'service' && bState.level > 0 && (
                      <div
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          padding: '5px 8px',
                          borderRadius: 4,
                          fontSize: 11,
                        }}
                      >
                        <div>
                          이용 요금:{' '}
                          <strong style={{ color: '#facc15' }}>
                            {getServicePrice(def.id, bState.level, state.difficultyIndex).toLocaleString()}G
                          </strong>{' '}
                          · 회복: <strong style={{ color: '#4ade80' }}>+{getServiceRestoreAmount(def.id, bState.level)}%</strong>
                        </div>
                        <div className="muted">누적 수입: {bState.totalRevenue.toLocaleString()}G</div>
                      </div>
                    )}

                    <div className="row-between" style={{ marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>
                        {isMax ? 'MAX' : `${cost.toLocaleString()} G`}
                      </span>
                      <button
                        className={`btn btn-sm ${canAfford ? 'btn-gold' : ''}`}
                        disabled={!canAfford}
                        onClick={() => onUpgrade(def.id)}
                      >
                        <ArrowUpCircle size={13} />
                        {isMax
                          ? '최대'
                          : isLocked
                            ? `타운홀 ${def.unlockTownHallLevel}`
                            : cappedByTH
                              ? '타운홀 필요'
                              : bState.level === 0
                                ? '건설하기'
                                : '업그레이드'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'buffs' && (
            <div className="col" style={{ gap: 10 }}>
              <div className="card muted" style={{ fontSize: 11 }}>
                <Sparkles size={13} color="#facc15" style={{ verticalAlign: -2 }} /> 공략집 추천 우선순위: <strong>은행(골드) → 생명의 샘(HP/방어) → 용기의 동상(공격/치피) → 지식의 도서관</strong>. 골드와 지하 던전/어금니에서 얻는 <strong>피닉스의 깃털</strong>로 영구 강화합니다.
              </div>
              <div className="grid-2">
                {TOWN_BUFF_CARDS.map((card) => {
                  const lv = state.townBuffs?.[card.key] ?? 0
                  const goldCost = Math.floor(600 * Math.pow(1.48, lv))
                  const featherCost = 2 + Math.floor(lv * 1.4)
                  const canUp = lv < 20 && state.townGold >= goldCost && state.phoenixFeathers >= featherCost
                  return (
                    <div key={card.key} className="card row-between">
                      <div>
                        <strong style={{ color: '#fef08a', fontSize: 13 }}>
                          {card.name} <span style={{ color: '#4ade80' }}>Lv.{lv}/20</span>
                        </strong>
                        <div className="muted" style={{ fontSize: 11 }}>{card.desc} ({card.perLv})</div>
                        <div style={{ fontSize: 11, color: '#fde68a', marginTop: 3 }}>
                          비용: {goldCost.toLocaleString()}G + 피닉스 깃털 {featherCost}개
                        </div>
                      </div>
                      <button
                        className={`btn btn-sm ${canUp ? 'btn-gold' : ''}`}
                        disabled={!canUp}
                        onClick={() => onUpgradeTownBuff(card.key)}
                      >
                        {lv >= 20 ? 'MAX' : '강화'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {tab === 'bounty' && (
            <div className="col" style={{ gap: 10 }}>
              {/* Request Office (의뢰소) */}
              <div className="card col">
                <strong style={{ color: '#fde047' }}>
                  <ScrollText size={14} style={{ verticalAlign: -2 }} /> 의뢰소 (무한 반복 사냥 의뢰 — 골드·보석·피닉스 깃털 수급)
                </strong>
                <div className="grid-3" style={{ marginTop: 6 }}>
                  {state.bounties.map((b) => {
                    const prog = Math.min(b.targetKills, state.stats.totalKills - b.startKills)
                    const ready = prog >= b.targetKills
                    return (
                      <div key={b.id} className="card col">
                        <strong style={{ fontSize: 12 }}>{b.title}</strong>
                        <div className="muted" style={{ fontSize: 11 }}>
                          진행도: {prog}/{b.targetKills} 마리 (완료 {b.claimedCount}회)
                        </div>
                        <div style={{ fontSize: 10, color: '#86efac' }}>
                          보상: 골드 + 보석 {b.rewardGems} + 깃털 {b.rewardFeathers}
                        </div>
                        <button
                          className={`btn btn-sm ${ready ? 'btn-green' : ''}`}
                          disabled={!ready}
                          onClick={() => onClaimBounty(b.id)}
                        >
                          의뢰 보상 수령
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Wandering Merchant (떠돌이 상인) */}
              <div className="card col">
                <div className="row-between">
                  <strong style={{ color: '#38bdf8' }}>
                    <ShoppingBag size={14} style={{ verticalAlign: -2 }} /> 떠돌이 상인 (매일 DAY 갱신 · 일일 희귀 품목)
                  </strong>
                  <button className="btn btn-sm btn-gold" onClick={onMerchantSellSurplus}>
                    잉여 하위 재료 일괄 매각 (골드 수급)
                  </button>
                </div>
                <div className="grid-3" style={{ marginTop: 6 }}>
                  {MERCHANT_OFFERS.map((o) => {
                    const bought =
                      state.merchant.lastRefreshDay === state.dayCount &&
                      state.merchant.boughtToday[o.id]
                    const price = Math.round(o.costGold * diffScale)
                    return (
                      <div key={o.id} className="card col">
                        <strong style={{ fontSize: 12, color: '#fef08a' }}>{o.name}</strong>
                        <div className="muted" style={{ fontSize: 10 }}>{o.desc}</div>
                        <button
                          className={`btn btn-sm ${!bought && state.townGold >= price ? 'btn-blue' : ''}`}
                          disabled={bought || state.townGold < price}
                          onClick={() => onMerchantBuy(o.id)}
                        >
                          {bought ? '오늘 구매 완료' : `${price.toLocaleString()}G 구매`}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
