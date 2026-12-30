import React, { useState } from 'react'
import {
  CheckCircle2,
  Download,
  Gift,
  RotateCcw,
  ScrollText,
  Sliders,
  Upload,
  Wrench,
} from 'lucide-react'
import { MAIN_QUESTS } from '../data/combat'
import { isQuestCompleted } from '../engine/actions'
import { serializeGameState } from '../storage/saveManager'
import type { GameState } from '../types/game'

interface QuestSettingsModalProps {
  state: GameState
  initialTab?: 'quests' | 'settings'
  onClaimQuest: (questId: string) => void
  onClaimRepeatable: () => void
  onSandbox: (
    kind:
      | 'gold'
      | 'gems'
      | 'materials'
      | 'scrolls'
      | 'legendary_hunter'
      | 'heal_all'
      | 'level_up_all'
      | 'boss_horn'
  ) => void
  onImportSave: (json: string) => void
  onResetSave: () => void
  onRenameTown: (name: string) => void
  onClose: () => void
}

export const QuestSettingsModal: React.FC<QuestSettingsModalProps> = ({
  state,
  initialTab = 'quests',
  onClaimQuest,
  onClaimRepeatable,
  onSandbox,
  onImportSave,
  onResetSave,
  onRenameTown,
  onClose,
}) => {
  const [tab, setTab] = useState<'quests' | 'settings'>(initialTab)
  const [townInput, setTownInput] = useState(state.townName)
  const [importText, setImportText] = useState('')
  const [showSandbox, setShowSandbox] = useState(true)

  const repClaimed = state.repeatableClaimCount['hunt_50'] ?? 0
  const repTarget = (repClaimed + 1) * 50
  const repReady = state.stats.totalKills >= repTarget

  const handleExport = () => {
    const json = serializeGameState(state)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `evil-hunter-tycoon-solo-day${state.dayCount}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {tab === 'quests' ? <ScrollText size={18} /> : <Sliders size={18} />}
            <span>{tab === 'quests' ? '퀘스트 & 솔로 현상금' : '솔로 설정 & 샌드박스 도구'}</span>
          </div>
          <button className="modal-close" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="modal-body col" style={{ gap: 12 }}>
          <div className="modal-tabs" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${tab === 'quests' ? 'active' : ''}`}
              onClick={() => setTab('quests')}
            >
              퀘스트 · 현상금
            </button>
            <button
              className={`tab-btn ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => setTab('settings')}
            >
              세이브 · 솔로 치트/샌드박스
            </button>
          </div>

          {tab === 'quests' && (
            <div className="col" style={{ gap: 10 }}>
              {/* Repeatable Solo Gem Bounty */}
              <div
                className="card row-between"
                style={{ borderColor: repReady ? '#4ade80' : '#c99449' }}
              >
                <div>
                  <strong style={{ color: '#fde047', fontSize: 14 }}>
                    <Gift size={14} style={{ verticalAlign: -2 }} /> [반복] 솔로 사냥 현상금 (무과금 보석 수급)
                  </strong>
                  <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                    몬스터 50마리 처치마다 보석 +45, 고급 초대장 +1, 강화석 +5, 보스 뿔 조각 +3!
                  </div>
                  <div style={{ fontSize: 11, color: '#86efac', marginTop: 3 }}>
                    진행도: {state.stats.totalKills.toLocaleString()} / {repTarget.toLocaleString()} 마리
                  </div>
                </div>
                <button
                  className={`btn ${repReady ? 'btn-green' : ''}`}
                  disabled={!repReady}
                  onClick={onClaimRepeatable}
                >
                  보상 수령
                </button>
              </div>

              {/* Main Progression Quests */}
              <div className="grid-2">
                {MAIN_QUESTS.map((q) => {
                  const claimed = !!state.questsClaimed[q.id]
                  const done = isQuestCompleted(state, q.id)
                  return (
                    <div key={q.id} className="card row-between">
                      <div className="col" style={{ gap: 3 }}>
                        <strong style={{ color: claimed ? '#a8a29e' : '#fef08a', fontSize: 13 }}>
                          {q.title}
                        </strong>
                        <div className="muted" style={{ fontSize: 11 }}>{q.description}</div>
                        <div style={{ fontSize: 11, color: '#38bdf8' }}>
                          보상: {q.rewardGold.toLocaleString()}G · 보석 {q.rewardGems}
                          {q.rewardStones ? ` · 강화석 ${q.rewardStones}` : ''}
                          {q.rewardScroll ? ` · 초대장 ${q.rewardScroll.count}` : ''}
                        </div>
                      </div>
                      <button
                        className={`btn btn-sm ${done && !claimed ? 'btn-gold' : ''}`}
                        disabled={!done || claimed}
                        onClick={() => onClaimQuest(q.id)}
                      >
                        {claimed ? (
                          <>
                            <CheckCircle2 size={12} /> 완료
                          </>
                        ) : done ? (
                          '수령'
                        ) : (
                          q.goalLabel
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* Town Statistics */}
              <div className="card grid-3" style={{ fontSize: 11 }}>
                <div>총 몬스터 처치: <strong>{state.stats.totalKills.toLocaleString()}</strong></div>
                <div>필드 보스 토벌: <strong>{state.stats.bossesSlain}</strong></div>
                <div>누적 마을 수입: <strong>{state.stats.totalGoldEarned.toLocaleString()}G</strong></div>
                <div>장비 제작 횟수: <strong>{state.stats.itemsCrafted}</strong></div>
                <div>강화 성공 횟수: <strong>{state.stats.enhancementsSucceeded}</strong></div>
                <div>총 환생 횟수: <strong>{state.stats.reincarnationsDone}</strong></div>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="col" style={{ gap: 12 }}>
              {/* Town Rename & Save Export/Import */}
              <div className="grid-2">
                <div className="card col">
                  <strong>마을 이름 설정</strong>
                  <div className="row">
                    <input
                      value={townInput}
                      onChange={(e) => setTownInput(e.target.value)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        background: '#140f0c',
                        border: '1px solid #7b592c',
                        borderRadius: 4,
                        color: '#f4ebd7',
                      }}
                    />
                    <button className="btn btn-gold btn-sm" onClick={() => onRenameTown(townInput)}>
                      변경
                    </button>
                  </div>
                </div>

                <div className="card col">
                  <strong>로컬 세이브 백업 / 초기화</strong>
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <button className="btn btn-sm btn-blue" onClick={handleExport}>
                      <Download size={12} /> JSON 내보내기
                    </button>
                    <button
                      className="btn btn-sm btn-red"
                      onClick={() => {
                        if (window.confirm('정말 모든 진행도를 초기화하고 새 마을을 시작할까요?')) {
                          onResetSave()
                        }
                      }}
                    >
                      <RotateCcw size={12} /> 새 게임 초기화
                    </button>
                  </div>
                </div>
              </div>

              <div className="card col">
                <strong>JSON 세이브 불러오기</strong>
                <div className="row">
                  <input
                    placeholder="백업한 JSON 문자열을 붙여넣으세요..."
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      background: '#140f0c',
                      border: '1px solid #7b592c',
                      borderRadius: 4,
                      color: '#f4ebd7',
                    }}
                  />
                  <button
                    className="btn btn-sm btn-green"
                    disabled={!importText.trim()}
                    onClick={() => {
                      onImportSave(importText)
                      setImportText('')
                    }}
                  >
                    <Upload size={12} /> 불러오기
                  </button>
                </div>
              </div>

              {/* Optional Solo Sandbox / Cheat Panel */}
              <div className="card col" style={{ borderColor: '#f59e0b' }}>
                <div className="row-between">
                  <strong style={{ color: '#fde047' }}>
                    <Wrench size={14} style={{ verticalAlign: -2 }} /> 솔로 샌드박스 / 치트 도구 (원할 때만 자유롭게 사용!)
                  </strong>
                  <button className="btn btn-sm" onClick={() => setShowSandbox(!showSandbox)}>
                    {showSandbox ? '접기' : '펼치기'}
                  </button>
                </div>
                {showSandbox && (
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    <button className="btn btn-sm btn-gold" onClick={() => onSandbox('gold')}>
                      +마을 골드 대량
                    </button>
                    <button className="btn btn-sm btn-blue" onClick={() => onSandbox('gems')}>
                      +보석 1,000 & 강화석 100
                    </button>
                    <button className="btn btn-sm" onClick={() => onSandbox('materials')}>
                      +현재 티어 재료 50개씩
                    </button>
                    <button className="btn btn-sm btn-gold" onClick={() => onSandbox('scrolls')}>
                      +고급/비전/전설 초대장
                    </button>
                    <button
                      className="btn btn-sm btn-green"
                      onClick={() => onSandbox('legendary_hunter')}
                    >
                      +올보라 레전더리 헌터 소환
                    </button>
                    <button className="btn btn-sm btn-red" onClick={() => onSandbox('boss_horn')}>
                      +보스 뿔피리 3개
                    </button>
                    <button className="btn btn-sm btn-green" onClick={() => onSandbox('heal_all')}>
                      전 헌터 완전 회복
                    </button>
                    <button className="btn btn-sm btn-blue" onClick={() => onSandbox('level_up_all')}>
                      전 헌터 레벨 +10
                    </button>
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
