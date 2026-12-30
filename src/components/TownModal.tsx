import React from 'react'
import { ArrowUpCircle, Building2, Coins, MapPin } from 'lucide-react'
import {
  BUILDING_LIST,
  getBuildingUpgradeCost,
  getMaxHunterCapacity,
  getServicePrice,
  getServiceRestoreAmount,
} from '../data/world'
import type { BuildingId, GameState } from '../types/game'

interface TownModalProps {
  state: GameState
  focusedBuildingId?: BuildingId | null
  onUpgrade: (id: BuildingId) => void
  onFocusCamera: (x: number, y: number) => void
  onClose: () => void
}

export const TownModal: React.FC<TownModalProps> = ({
  state,
  focusedBuildingId,
  onUpgrade,
  onFocusCamera,
  onClose,
}) => {
  const thLevel = state.buildings.town_hall.level
  const maxHunters = getMaxHunterCapacity(thLevel)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Building2 size={18} />
            <span>마을 시설 건설 & 업그레이드</span>
          </div>
          <div className="row">
            <span className="res-chip">
              <Coins size={13} color="#facc15" /> {state.townGold.toLocaleString()} G
            </span>
            <span className="res-chip">
              타운홀 Lv.{thLevel} · 헌터 정원 {state.hunters.length}/{maxHunters}명
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body">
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
                          ? `미건설 (타운홀 Lv.${def.unlockTownHallLevel} 필요)`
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
                        · 회복량: <strong style={{ color: '#4ade80' }}>+{getServiceRestoreAmount(def.id, bState.level)}%</strong>
                      </div>
                      <div className="muted">
                        누적 수입: {bState.totalRevenue.toLocaleString()}G · 이용 중: {bState.occupiedBy.length}명
                      </div>
                    </div>
                  )}

                  {def.id === 'town_hall' && (
                    <div style={{ fontSize: 11, color: '#86efac' }}>
                      다음 레벨: 정원 {getMaxHunterCapacity(bState.level + 1)}명 · 수입 보너스 +
                      {bState.level * 8}%
                    </div>
                  )}

                  {def.id === 'sanctuary' && bState.level > 0 && (
                    <div style={{ fontSize: 11, color: '#fde047' }}>
                      현재 축복: 전 헌터 공/방/체 +{(bState.level - 1) * 5}%
                    </div>
                  )}

                  {def.id === 'training' && bState.level > 0 && (
                    <div style={{ fontSize: 11, color: '#fca5a5' }}>
                      현재 수련 효과: 경험치 획득 +{(bState.level - 1) * 14}%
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
        </div>
      </div>
    </div>
  )
}
