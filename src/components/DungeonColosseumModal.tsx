import React, { useState } from 'react'
import { Award, Shield, Skull, Swords } from 'lucide-react'
import { COLOSSEUM_TIERS } from '../data/combat'
import { HUNTER_CLASSES } from '../data/hunters'
import { computeHunterStats } from '../engine/hunterFactory'
import type { GameState } from '../types/game'

interface DungeonColosseumModalProps {
  state: GameState
  initialTab?: 'dungeon' | 'colosseum'
  onTogglePartyMember: (mode: 'dungeon' | 'colosseum', hunterId: string) => void
  onRunDungeon: (floor: number) => void
  onRunColosseum: () => void
  onClose: () => void
}

export const DungeonColosseumModal: React.FC<DungeonColosseumModalProps> = ({
  state,
  initialTab = 'dungeon',
  onTogglePartyMember,
  onRunDungeon,
  onRunColosseum,
  onClose,
}) => {
  const [tab, setTab] = useState<'dungeon' | 'colosseum'>(initialTab)
  const [targetFloor, setTargetFloor] = useState<number>(
    Math.min(100, state.dungeon.highestFloor + 1)
  )

  const curTier = COLOSSEUM_TIERS[state.colosseum.tierIndex]
  const dungeonParty = state.hunters.filter((h) => state.dungeon.currentPartyIds.includes(h.id))
  const coloParty = state.hunters.filter((h) => state.colosseum.partyIds.includes(h.id))
  const activePower = (tab === 'dungeon' ? dungeonParty : coloParty).reduce(
    (s, h) => s + computeHunterStats(h, state).combatPower,
    0
  )

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Award size={18} />
            <span>지하 던전 & 콜로세움 아레나</span>
          </div>
          <button className="modal-close" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="modal-body col" style={{ gap: 12 }}>
          <div className="modal-tabs" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${tab === 'dungeon' ? 'active' : ''}`}
              onClick={() => setTab('dungeon')}
            >
              지하 던전 (최고 {state.dungeon.highestFloor}층)
            </button>
            <button
              className={`tab-btn ${tab === 'colosseum' ? 'active' : ''}`}
              onClick={() => setTab('colosseum')}
            >
              콜로세움 ({curTier.name})
            </button>
          </div>

          {/* 5-Hunter Party Selector */}
          <div className="card col">
            <div className="row-between">
              <strong>
                출전 파티 선택 (최대 5명 · 현재{' '}
                {(tab === 'dungeon' ? dungeonParty : coloParty).length}/5명)
              </strong>
              <span style={{ color: '#facc15', fontWeight: 800 }}>
                파티 총 전투력: {activePower.toLocaleString()}
              </span>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>
              {state.hunters.map((h) => {
                const selected = (
                  tab === 'dungeon'
                    ? state.dungeon.currentPartyIds
                    : state.colosseum.partyIds
                ).includes(h.id)
                const power = computeHunterStats(h, state).combatPower
                return (
                  <button
                    key={h.id}
                    className={`btn btn-sm ${selected ? 'btn-green' : ''}`}
                    onClick={() => onTogglePartyMember(tab, h.id)}
                  >
                    {h.name} ({HUNTER_CLASSES[h.hunterClass].name} · {power.toLocaleString()})
                  </button>
                )
              })}
            </div>
          </div>

          {tab === 'dungeon' && (
            <div className="grid-2">
              <div className="card col" style={{ gap: 10 }}>
                <div className="row">
                  <Skull size={16} color="#fb923c" />
                  <strong>지하 100층 던전 도전</strong>
                </div>
                {state.buildings.dungeon_gate.level < 1 ? (
                  <div style={{ color: '#fca5a5', fontSize: 12 }}>
                    타운홀 Lv.2 달성 후 [마을/건설]에서 지하 던전 입구를 먼저 건설하세요!
                  </div>
                ) : (
                  <>
                    <div className="row">
                      <span>도전 층수:</span>
                      <button
                        className="btn btn-sm"
                        onClick={() => setTargetFloor(Math.max(1, targetFloor - 1))}
                      >
                        -1
                      </button>
                      <strong style={{ fontSize: 16, color: '#fde047', minWidth: 44, textAlign: 'center' }}>
                        {targetFloor}층
                      </strong>
                      <button
                        className="btn btn-sm"
                        onClick={() =>
                          setTargetFloor(Math.min(Math.min(100, state.dungeon.highestFloor + 1), targetFloor + 1))
                        }
                      >
                        +1
                      </button>
                      <button
                        className="btn btn-sm btn-blue"
                        onClick={() => setTargetFloor(Math.min(100, state.dungeon.highestFloor + 1))}
                      >
                        다음 신규층 ({Math.min(100, state.dungeon.highestFloor + 1)}F)
                      </button>
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      권장 전투력: ~{Math.round(420 * Math.pow(1.24, targetFloor - 1)).toLocaleString()} ·
                      보상: 보석, 강화석, 골드, (5층마다 축복의 돌 확정!)
                    </div>
                    <button
                      className="btn btn-gold"
                      onClick={() => {
                        onRunDungeon(targetFloor)
                        if (targetFloor === state.dungeon.highestFloor + 1) {
                          setTargetFloor(Math.min(100, targetFloor + 1))
                        }
                      }}
                    >
                      <Swords size={14} /> {targetFloor}층 전투 개시!
                    </button>
                  </>
                )}
              </div>

              <div className="card col">
                <strong>최근 던전 전투 기록</strong>
                <div
                  className="col"
                  style={{
                    background: '#120d0a',
                    padding: 10,
                    borderRadius: 4,
                    fontSize: 11,
                    lineHeight: 1.5,
                    minHeight: 160,
                  }}
                >
                  {state.dungeon.lastBattleLog.map((line, i) => (
                    <div key={i} style={{ color: line.startsWith('★') ? '#4ade80' : line.startsWith('✕') ? '#f87171' : '#e7e5e4' }}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'colosseum' && (
            <div className="grid-2">
              <div className="card col" style={{ gap: 10 }}>
                <div className="row-between">
                  <div className="row">
                    <Shield size={16} color={curTier.color} />
                    <strong style={{ color: curTier.color, fontSize: 15 }}>{curTier.name}</strong>
                  </div>
                  <span style={{ fontSize: 11, color: '#4ade80', fontWeight: 700 }}>
                    영구 버프: 전 헌터 공격력 +{curTier.atkBuffPct}%
                  </span>
                </div>
                <div className="muted" style={{ fontSize: 11 }}>
                  전적: {state.colosseum.wins}승 {state.colosseum.losses}패 · 레이팅{' '}
                  {state.colosseum.rating} · 보유 코인 {state.colosseum.coins}
                </div>
                <div className="muted" style={{ fontSize: 11 }}>
                  상대 길드 권장 전투력: ~{curTier.powerReq.toLocaleString()} · 승리 보상: 보석 +
                  {curTier.gemReward} (3승마다 리그 승급!)
                </div>
                {state.buildings.colosseum.level < 1 ? (
                  <div style={{ color: '#fca5a5', fontSize: 12 }}>
                    타운홀 Lv.2 달성 후 [마을/건설]에서 콜로세움을 건설하세요!
                  </div>
                ) : (
                  <button className="btn btn-red" onClick={onRunColosseum}>
                    <Swords size={14} /> 5대5 아레나 결투 시작!
                  </button>
                )}
              </div>

              <div className="card col">
                <strong>최근 콜로세움 대결 기록</strong>
                <div
                  className="col"
                  style={{
                    background: '#120d0a',
                    padding: 10,
                    borderRadius: 4,
                    fontSize: 11,
                    lineHeight: 1.5,
                    minHeight: 150,
                  }}
                >
                  {state.colosseum.lastLog.map((line, i) => (
                    <div key={i} style={{ color: line.startsWith('★') || line.startsWith('▲') ? '#facc15' : line.startsWith('✕') ? '#f87171' : '#e7e5e4' }}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
