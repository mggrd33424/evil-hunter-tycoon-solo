import React from 'react'
import { Flame, Lock, MapPin, ShieldAlert, Skull, Swords, Trophy } from 'lucide-react'
import { DIFFICULTIES } from '../data/combat'
import {
  BOSS_ARENA,
  DEMON_CASTLE_PORTAL,
  HUNTING_ZONE_LIST,
  isZoneSpecialtyActive,
  isZoneUnlocked,
} from '../data/world'
import type { GameState, HuntingZoneId } from '../types/game'

interface HuntBossModalProps {
  state: GameState
  onAssignZone: (hunterId: string, zoneId: HuntingZoneId) => void
  onSummonBoss: () => void
  onChangeDifficulty: (diffIndex: number) => void
  onFocusCamera: (x: number, y: number) => void
  onClose: () => void
}

export const HuntBossModal: React.FC<HuntBossModalProps> = ({
  state,
  onAssignZone,
  onSummonBoss,
  onChangeDifficulty,
  onFocusCamera,
  onClose,
}) => {
  const curDiff = DIFFICULTIES[state.difficultyIndex] ?? DIFFICULTIES[0]
  const specialtyOn = isZoneSpecialtyActive(state.difficultyIndex)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Swords size={18} />
            <span>5대 사냥터 · 필드 보스 · 난이도 승급</span>
          </div>
          <div className="row">
            <span className="res-chip" style={{ color: curDiff.color }}>
              현재 난이도: {curDiff.name} ({curDiff.recommendedLevel})
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body col" style={{ gap: 12 }}>
          {/* Field Boss Summon Card */}
          <div
            className="card row-between"
            style={{
              background: 'linear-gradient(90deg, rgba(127,29,29,0.55), rgba(30,18,14,0.8))',
              borderColor: '#f87171',
              flexWrap: 'wrap',
            }}
          >
            <div className="col" style={{ gap: 4 }}>
              <div className="row">
                <Skull size={18} color="#f87171" />
                <strong style={{ fontSize: 15, color: '#fef08a' }}>
                  필드 보스: {curDiff.boss.name} (마을 ~ 파멸의 땅 사이 위쪽 제단)
                </strong>
                {state.bossDefeatedAtDifficulty.includes(curDiff.index) && (
                  <span className="grade-badge" style={{ color: '#4ade80' }}>
                    토벌 완료
                  </span>
                )}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>
                보스 처치 시 <strong>{curDiff.materials[3].name}</strong>, 보석, 강화석, 축복석 획득 및{' '}
                <strong>다음 난이도 해금!</strong>
              </div>
              <div style={{ fontSize: 11, color: '#fb923c' }}>
                보유 뿔피리: <strong>{state.bossHorns}개</strong> (뿔 조각 {state.bossHornFragments}/10)
              </div>
            </div>
            <div className="row">
              <button
                className="btn btn-sm"
                onClick={() => {
                  onFocusCamera(BOSS_ARENA.spawnX, BOSS_ARENA.spawnY)
                  onClose()
                }}
              >
                <MapPin size={12} /> 보스 제단
              </button>
              <button
                className="btn btn-red"
                disabled={state.bossRaidActive || state.bossHorns < 1}
                onClick={() => {
                  onSummonBoss()
                  onFocusCamera(BOSS_ARENA.spawnX, BOSS_ARENA.spawnY)
                  onClose()
                }}
              >
                <Flame size={14} /> {state.bossRaidActive ? '레이드 진행 중' : '보스 소환 (뿔피리 1)'}
              </button>
            </div>
          </div>

          {/* Pre-Torment vs Torment+ Field Rules Notice */}
          <div
            className="card"
            style={{
              padding: '8px 12px',
              borderColor: specialtyOn ? '#facc15' : '#38bdf8',
              background: specialtyOn ? 'rgba(113, 63, 18, 0.25)' : 'rgba(12, 74, 110, 0.22)',
              fontSize: 11,
            }}
          >
            {specialtyOn ? (
              <span style={{ color: '#fde047' }}>
                ★ <strong>고행 특화 모드 활성!</strong> 사냥터 레벨캡(초과 EXP 감소)이 완전히 해제되었으며, 5개 사냥터 각각의 고유 특화 효과가 모두 적용됩니다.
              </span>
            ) : (
              <span style={{ color: '#bae6fd' }}>
                📌 <strong>고행 전 성장 구간:</strong> 권장 레벨을 초과한 헌터가 하위 사냥터를 잡으면 EXP가 감소합니다(저레벨 상위 도전 디버프 없음). <strong>고행(Torment)</strong> 진입 시 레벨캡이 해제되고 5대 사냥터 특화 효과가 활성화됩니다!
              </span>
            )}
          </div>

          {/* 5 Hunting Zones */}
          <div className="grid-3">
            {HUNTING_ZONE_LIST.map((z) => {
              const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
              const mob = curDiff.zoneMonsters[Math.min(2, z.index)]
              const mat = curDiff.materials[Math.min(2, z.index)]
              const assignedHunters = state.hunters.filter((h) => h.assignedZone === z.id)
              return (
                <div
                  key={z.id}
                  className="card col"
                  style={{ opacity: unlocked ? 1 : 0.72, borderColor: unlocked ? z.borderColor : '#57534e' }}
                >
                  <div className="row-between">
                    <div>
                      <strong style={{ color: unlocked ? '#fef08a' : '#a8a29e', fontSize: 12 }}>
                        {!unlocked && <Lock size={11} style={{ marginRight: 4, verticalAlign: -1 }} />}
                        {z.name}
                      </strong>
                      <div
                        style={{
                          fontSize: 10,
                          color: specialtyOn ? '#fde047' : '#38bdf8',
                          fontWeight: 700,
                        }}
                      >
                        {specialtyOn ? `특화 활성 · ${z.specialtyTag}` : `권장 ${z.levelGuide} (고행 시 특화 활성)`}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 4 }}>
                      {z.id === 'zone_2' && (
                        <button
                          className="icon-btn"
                          title="망자의 땅 내부 마왕성 입구 포탈 보기"
                          onClick={() => {
                            onFocusCamera(DEMON_CASTLE_PORTAL.x, DEMON_CASTLE_PORTAL.y)
                            onClose()
                          }}
                        >
                          🌀
                        </button>
                      )}
                      <button
                        className="icon-btn"
                        onClick={() => {
                          onFocusCamera(z.x + z.w / 2, z.y + z.h / 2)
                          onClose()
                        }}
                      >
                        <MapPin size={12} />
                      </button>
                    </div>
                  </div>

                  <p className="muted" style={{ fontSize: 10, lineHeight: 1.4 }}>
                    {specialtyOn ? z.subtitle : z.preTormentDesc}
                  </p>

                  {unlocked ? (
                    <>
                      <div className="muted" style={{ fontSize: 10 }}>
                        출현: <strong style={{ color: '#f8fafc' }}>{z.index === 4 ? `[정예] 태초의 ${mob.name}` : z.index === 3 ? `심연의 ${mob.name}` : mob.name}</strong> · 재료{' '}
                        <span style={{ color: mat.color }}>● {mat.name}</span>
                      </div>
                      <div style={{ fontSize: 10, marginTop: 2 }}>배치 ({assignedHunters.length}명):</div>
                      <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                        {state.hunters.map((h) => (
                          <button
                            key={h.id}
                            className={`btn btn-sm ${h.assignedZone === z.id ? 'btn-gold' : ''}`}
                            style={{ padding: '2px 6px', fontSize: 10 }}
                            onClick={() => onAssignZone(h.id, z.id)}
                          >
                            {h.name}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: '#f59e0b', fontSize: 11, fontWeight: 700, marginTop: 4 }}>
                      🔒 [고행] 난이도 진입 시 개방됩니다!
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Difficulty Ascension Grid */}
          <div className="card col">
            <div className="row">
              <Trophy size={15} color="#facc15" />
              <strong>난이도 선택 & 승급 (쉬움 ~ 달인: 3개 구역 / 고행~: 5대 특화 사냥터 개방!)</strong>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: 8,
                marginTop: 4,
              }}
            >
              {DIFFICULTIES.map((d) => {
                const isCurrent = state.difficultyIndex === d.index
                const bossClearedPrev = d.index <= state.highestDifficultyUnlocked
                const thOk = state.buildings.town_hall.level >= d.reqTownHallLevel
                const canEnter = bossClearedPrev && thOk && !isCurrent
                return (
                  <div
                    key={d.id}
                    className={`card col ${isCurrent ? 'selected' : ''}`}
                    style={{ padding: 8 }}
                  >
                    <div className="row-between">
                      <strong style={{ color: d.color, fontSize: 12 }}>{d.name}</strong>
                      <span className="muted" style={{ fontSize: 10 }}>{d.recommendedLevel}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 10 }}>
                      [{d.equipSetName}] · 마을회관 Lv.{d.reqTownHallLevel}
                      {d.index === 4 && <span style={{ color: '#facc15' }}> · 5사냥터 개방!</span>}
                    </div>
                    <button
                      className={`btn btn-sm ${isCurrent ? 'btn-green' : canEnter ? 'btn-gold' : ''}`}
                      disabled={!canEnter}
                      onClick={() => onChangeDifficulty(d.index)}
                    >
                      {isCurrent
                        ? '현재 난이도'
                        : !bossClearedPrev
                          ? '이전 보스 필요'
                          : !thOk
                            ? `타운홀 Lv.${d.reqTownHallLevel}`
                            : '이동하기'}
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="muted row" style={{ fontSize: 11, marginTop: 4 }}>
              <ShieldAlert size={13} color="#fb923c" />
              솔로 에디션에서는 난이도를 올려도 마을 건물·헌터·장비가 초기화되지 않고 그대로 이어집니다!
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
