import React, { useState } from 'react'
import { Gem, ScrollText, Sparkles, UserPlus, X } from 'lucide-react'
import {
  HUNTER_CLASSES,
  HUNTER_RANK_META,
  SCROLL_META,
  STAT_GRADE_META,
  TRAIT_MAP,
} from '../data/hunters'
import { getMaxHunterCapacity } from '../data/world'
import type { GameState, ScrollType } from '../types/game'

interface RecruitModalProps {
  state: GameState
  onRecruit: (waitingId: string) => void
  onDismiss: (waitingId: string) => void
  onSummon: (scrollType: ScrollType, count: number) => void
  onBuyScroll: (scrollType: ScrollType, qty: number) => void
  onClose: () => void
}

const SCROLL_ORDER: ScrollType[] = ['normal', 'advanced', 'arcane', 'legendary']

export const RecruitModal: React.FC<RecruitModalProps> = ({
  state,
  onRecruit,
  onDismiss,
  onSummon,
  onBuyScroll,
  onClose,
}) => {
  const [tab, setTab] = useState<'waiting' | 'summon'>('waiting')
  const maxCap = getMaxHunterCapacity(state.buildings.town_hall.level)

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
              마을 대기소 ({state.waitingHunters.length}명)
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
              {state.waitingHunters.length === 0 ? (
                <div className="card muted" style={{ textAlign: 'center', padding: 32 }}>
                  대기 중인 헌터가 없습니다. 잠시 기다리거나 [초대장 소환]으로 즉시 영입하세요!
                </div>
              ) : (
                <div className="grid-2">
                  {state.waitingHunters.map((w) => {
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
                          <span style={{ fontSize: 11, color: '#fde68a' }}>
                            성격: {trait?.name}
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
