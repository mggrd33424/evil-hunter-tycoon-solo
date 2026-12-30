import React, { useState } from 'react'
import { Gem, MapPin, ScrollText, Sparkles, UserPlus, X } from 'lucide-react'
import {
  HUNTER_CLASSES,
  HUNTER_RANK_META,
  SCROLL_META,
  STAT_GRADE_META,
  TRAIT_MAP,
} from '../data/hunters'
import { HUNTER_WAITING_HALL, MAX_WAITING_QUEUE, getMaxHunterCapacity } from '../data/world'
import type { GameState, ScrollType } from '../types/game'

interface RecruitModalProps {
  state: GameState
  onRecruit: (waitingId: string) => void
  onDismiss: (waitingId: string) => void
  onSummon: (scrollType: ScrollType, count: number) => void
  onBuyScroll: (scrollType: ScrollType, qty: number) => void
  onSetAutoReject: (rank: 'none' | 'rare' | 'superior' | 'heroic') => void
  onFocusCamera: (x: number, y: number) => void
  onClose: () => void
}

const SCROLL_ORDER: ScrollType[] = ['normal', 'advanced', 'arcane', 'legendary']
const AUTO_REJECT_OPTIONS: { id: 'none' | 'rare' | 'superior' | 'heroic'; label: string }[] = [
  { id: 'none', label: '수동 (끄기)' },
  { id: 'rare', label: '레어 미만 자동거절' },
  { id: 'superior', label: '슈페리어 미만 자동거절' },
  { id: 'heroic', label: '히로익 미만 자동거절' },
]

export const RecruitModal: React.FC<RecruitModalProps> = ({
  state,
  onRecruit,
  onDismiss,
  onSummon,
  onBuyScroll,
  onSetAutoReject,
  onFocusCamera,
  onClose,
}) => {
  const [tab, setTab] = useState<'waiting' | 'summon'>('waiting')
  const maxCap = getMaxHunterCapacity(state.buildings.town_hall.level)
  const activeWaiting = state.waitingHunters.filter((w) => w.status !== 'walking_out')
  const nextArrivalSec = Math.ceil(state.waitingNextSpawnSec ?? 0)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <UserPlus size={18} />
            <span>헌터 대기소 & 초대장 소환</span>
          </div>
          <div className="row">
            <span className="res-chip">
              정원 {state.hunters.length}/{maxCap}명
            </span>
            <span className="res-chip">
              <Gem size={13} color="#38bdf8" /> {state.gems.toLocaleString()}
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="modal-tabs">
            <button
              className={`tab-btn ${tab === 'waiting' ? 'active' : ''}`}
              onClick={() => setTab('waiting')}
            >
              🏛️ 헌터 대기소 ({activeWaiting.length}/{MAX_WAITING_QUEUE})
            </button>
            <button
              className={`tab-btn ${tab === 'summon' ? 'active' : ''}`}
              onClick={() => setTab('summon')}
            >
              초대장 소환 (가챠)
            </button>
          </div>

          {tab === 'waiting' && (
            <div className="col" style={{ gap: 10 }}>
              {/* Dedicated 헌터 대기소 Status & Optional Auto-Reject Filter */}
              <div className="card col" style={{ gap: 8 }}>
                <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong style={{ color: '#fef08a', fontSize: 13 }}>
                      🏛️ 헌터 대기소 방문 현황 ({activeWaiting.length}/{MAX_WAITING_QUEUE}명)
                    </strong>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {activeWaiting.length >= MAX_WAITING_QUEUE
                        ? '헌터 대기소가 가득 찼습니다. 영입 또는 거절로 자리를 비워야 다음 헌터가 도착합니다.'
                        : `일정 시간마다 새 헌터가 북쪽 길을 따라 헌터 대기소에 도착합니다 · 다음 방문까지 ${nextArrivalSec}초`}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      onFocusCamera(HUNTER_WAITING_HALL.gateX, HUNTER_WAITING_HALL.y + 80)
                      onClose()
                    }}
                  >
                    <MapPin size={12} /> 헌터 대기소 보기
                  </button>
                </div>

                <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <span className="muted" style={{ fontSize: 11 }}>
                    편의 필터:
                  </span>
                  {AUTO_REJECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`btn btn-sm ${
                        (state.autoRejectBelowRank ?? 'none') === opt.id ? 'btn-gold' : ''
                      }`}
                      style={{ fontSize: 10, padding: '3px 8px' }}
                      onClick={() => onSetAutoReject(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeWaiting.length === 0 ? (
                <div className="card muted" style={{ textAlign: 'center', padding: 32 }}>
                  현재 입구에 대기 중인 헌터가 없습니다. ({nextArrivalSec}초 후 다음 헌터 방문 · 또는 [초대장 소환]으로 즉시 호출!)
                </div>
              ) : (
                <div className="grid-2">
                  {activeWaiting.map((w) => {
                    const h = w.hunter
                    const rm = HUNTER_RANK_META[h.rank]
                    const cd = HUNTER_CLASSES[h.hunterClass]
                    const trait = TRAIT_MAP[h.traitId]
                    return (
                      <div key={w.id} className="card col">
                        <div className="row-between">
                          <div className="row">
                            <span
                              className="grade-badge"
                              style={{ color: rm.color, borderColor: rm.color }}
                            >
                              {rm.label}
                            </span>
                            <strong style={{ fontSize: 14 }}>{h.name}</strong>
                            <span style={{ color: cd.accentColor, fontWeight: 700, fontSize: 12 }}>
                              {cd.name}
                            </span>
                          </div>
                          <span style={{ fontSize: 10, color: w.status === 'walking_in' ? '#38bdf8' : '#fde68a' }}>
                            {w.status === 'walking_in' ? '입구로 이동 중' : `성격: ${trait?.name}`}
                          </span>
                        </div>

                        <div className="stat-grade-grid">
                          {(
                            [
                              ['공격', h.grades.atk],
                              ['방어', h.grades.def],
                              ['체력', h.grades.hp],
                              ['공속', h.grades.atkSpd],
                              ['치명', h.grades.crit],
                              ['회피', h.grades.eva],
                            ] as const
                          ).map(([lbl, gr]) => (
                            <div key={lbl} className="stat-grade-cell">
                              <span>{lbl}</span>
                              <span style={{ color: STAT_GRADE_META[gr].color, fontWeight: 800 }}>
                                {STAT_GRADE_META[gr].label}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="muted" style={{ fontSize: 11 }}>{trait?.description}</div>

                        <div className="row-between" style={{ marginTop: 4 }}>
                          <button
                            className="btn btn-sm btn-red"
                            onClick={() => onDismiss(w.id)}
                          >
                            <X size={12} /> 거절
                          </button>
                          <button
                            className="btn btn-sm btn-green"
                            disabled={state.hunters.length >= maxCap}
                            onClick={() => onRecruit(w.id)}
                          >
                            <UserPlus size={12} /> 영입하기
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'summon' && (
            <div className="grid-2">
              {SCROLL_ORDER.map((type) => {
                const meta = SCROLL_META[type]
                const owned = state.scrolls[type]
                return (
                  <div key={type} className="card col">
                    <div className="row-between">
                      <div className="row">
                        <ScrollText size={16} color={meta.color} />
                        <strong style={{ color: meta.color, fontSize: 14 }}>{meta.name}</strong>
                      </div>
                      <span className="res-chip">보유: {owned}장</span>
                    </div>
                    <p className="muted" style={{ fontSize: 11, lineHeight: 1.45 }}>
                      {meta.description}
                    </p>
                    <div className="row-between" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                      <div className="row">
                        <button
                          className="btn btn-sm btn-blue"
                          disabled={state.gems < meta.gemCost}
                          onClick={() => onBuyScroll(type, 1)}
                        >
                          <Gem size={11} /> {meta.gemCost} 구매
                        </button>
                        <button
                          className="btn btn-sm btn-blue"
                          disabled={state.gems < meta.gemCost * 5}
                          onClick={() => onBuyScroll(type, 5)}
                        >
                          5장 ({meta.gemCost * 5})
                        </button>
                      </div>
                      <div className="row">
                        <button
                          className="btn btn-sm btn-gold"
                          disabled={owned < 1}
                          onClick={() => {
                            onSummon(type, 1)
                            setTab('waiting')
                          }}
                        >
                          <Sparkles size={12} /> 1회 소환
                        </button>
                        <button
                          className="btn btn-sm btn-green"
                          disabled={owned < 5}
                          onClick={() => {
                            onSummon(type, 5)
                            setTab('waiting')
                          }}
                        >
                          5연차
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
