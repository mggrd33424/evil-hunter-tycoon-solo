import React, { useMemo, useState } from 'react'
import {
  Crown,
  Flame,
  Globe,
  LogOut,
  PlusCircle,
  Radio,
  Search,
  Shield,
  Skull,
  Swords,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  formatAiClassTag,
  getPlayerGuild,
  getPlayerGuildBuffs,
  getPlayerTownPower,
} from '../engine/aiServer'
import type { GameState } from '../types/game'

interface GuildServerModalProps {
  state: GameState
  onJoinGuild: (guildId: string) => void
  onCreateGuild: (name: string, tag: string) => void
  onLeaveGuild: () => void
  onRecruitAi: (aiId: string) => void
  onGuildCheckIn: () => void
  onAttackGuildRaid: () => void
  onChallengeWorldBoss: () => void
  onClaimWorldBossReward: () => void
  onClose: () => void
}

type MainTab = 'guild' | 'worldboss' | 'rankings' | 'feed'
type RankCategory = 'power' | 'dungeon' | 'colosseum' | 'worldboss' | 'guilds'

interface RankRow {
  id: string
  isPlayer: boolean
  name: string
  sub: string
  guildTag: string
  score: number
  scoreLabel: string
}

export const GuildServerModal: React.FC<GuildServerModalProps> = ({
  state,
  onJoinGuild,
  onCreateGuild,
  onLeaveGuild,
  onRecruitAi,
  onGuildCheckIn,
  onAttackGuildRaid,
  onChallengeWorldBoss,
  onClaimWorldBossReward,
  onClose,
}) => {
  const [tab, setTab] = useState<MainTab>('guild')
  const [rankCat, setRankCat] = useState<RankCategory>('power')
  const [rankView, setRankView] = useState<'top' | 'around'>('top')
  const [searchText, setSearchText] = useState('')
  const [newGuildName, setNewGuildName] = useState('')
  const [newGuildTag, setNewGuildTag] = useState('')

  const playerGuild = getPlayerGuild(state)
  const guildBuffs = getPlayerGuildBuffs(state)
  const playerPower = getPlayerTownPower(state)

  const guildMembers = useMemo(() => {
    if (!playerGuild) return []
    return state.server.players
      .filter((p) => p.guildId === playerGuild.id)
      .sort((a, b) => b.townPower - a.townPower)
  }, [playerGuild, state.server.players])

  const freeAgents = useMemo(() => {
    return state.server.players
      .filter((p) => !p.guildId)
      .sort((a, b) => b.townPower - a.townPower)
      .slice(0, 12)
  }, [state.server.players])

  // Build unified 1,001-player (or 40-guild) ranking list cleanly
  const { visibleRows, playerRank, totalEntries } = useMemo(() => {
    const guildMap = new Map(state.server.guilds.map((g) => [g.id, g]))

    if (rankCat === 'guilds') {
      const gRows: RankRow[] = state.server.guilds.map((g) => {
        const mems = state.server.players.filter((p) => p.guildId === g.id)
        const sumPower =
          mems.reduce((s, m) => s + m.townPower, 0) +
          (g.id === state.server.playerGuildId ? playerPower : 0)
        return {
          id: g.id,
          isPlayer: g.id === state.server.playerGuildId,
          name: `[${g.tag}] ${g.name}`,
          sub: `Lv.${g.level} · 어금니 ${g.raidStage}단계 · 인원 ${mems.length + (g.id === state.server.playerGuildId ? 1 : 0)}/25`,
          guildTag: g.leaderName,
          score: sumPower,
          scoreLabel: `${sumPower.toLocaleString()} 총전투력`,
        }
      })
      gRows.sort((a, b) => b.score - a.score)
      const pIdx = gRows.findIndex((r) => r.isPlayer)
      return {
        visibleRows: gRows.map((r, i) => ({ ...r, rank: i + 1 })),
        playerRank: pIdx >= 0 ? pIdx + 1 : 0,
        totalEntries: gRows.length,
      }
    }

    const rows: RankRow[] = state.server.players.map((p) => {
      const g = p.guildId ? guildMap.get(p.guildId) : undefined
      const score =
        rankCat === 'power'
          ? p.townPower
          : rankCat === 'dungeon'
            ? p.dungeonFloor
            : rankCat === 'colosseum'
              ? p.colosseumRating
              : p.worldBossScore
      const scoreLabel =
        rankCat === 'power'
          ? `${score.toLocaleString()} 전투력`
          : rankCat === 'dungeon'
            ? `${score}층`
            : rankCat === 'colosseum'
              ? `${score} RP`
              : `${score.toLocaleString()} 딜`
      return {
        id: p.id,
        isPlayer: false,
        name: p.name,
        sub: `${p.townName} · ${formatAiClassTag(p)}`,
        guildTag: g ? `[${g.name}]` : '무소속',
        score,
        scoreLabel,
      }
    })

    const myScore =
      rankCat === 'power'
        ? playerPower
        : rankCat === 'dungeon'
          ? state.dungeon.highestFloor
          : rankCat === 'colosseum'
            ? state.colosseum.rating
            : state.server.playerWorldBossBest

    rows.push({
      id: 'PLAYER_SELF',
      isPlayer: true,
      name: `★ ${state.townName} (나)`,
      sub: `헌터 ${state.hunters.length}명 · DAY ${state.dayCount}`,
      guildTag: playerGuild ? `[${playerGuild.name}]` : '무소속',
      score: myScore,
      scoreLabel:
        rankCat === 'power'
          ? `${myScore.toLocaleString()} 전투력`
          : rankCat === 'dungeon'
            ? `${myScore}층`
            : rankCat === 'colosseum'
              ? `${myScore} RP`
              : `${myScore.toLocaleString()} 딜`,
    })

    rows.sort((a, b) => b.score - a.score)
    const pIdx = rows.findIndex((r) => r.isPlayer)
    const ranked = rows.map((r, i) => ({ ...r, rank: i + 1 }))

    const q = searchText.trim().toLowerCase()
    let filtered = ranked
    if (q) {
      filtered = ranked.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.sub.toLowerCase().includes(q) ||
          r.guildTag.toLowerCase().includes(q)
      ).slice(0, 60)
    } else if (rankView === 'around' && pIdx >= 0) {
      const s = Math.max(0, pIdx - 12)
      const e = Math.min(ranked.length, pIdx + 13)
      filtered = ranked.slice(s, e)
    } else {
      filtered = ranked.slice(0, 50)
    }

    return {
      visibleRows: filtered,
      playerRank: pIdx + 1,
      totalEntries: rows.length,
    }
  }, [
    rankCat,
    rankView,
    searchText,
    state.server.players,
    state.server.guilds,
    state.server.playerGuildId,
    state.server.playerWorldBossBest,
    state.dungeon.highestFloor,
    state.colosseum.rating,
    state.townName,
    state.hunters.length,
    state.dayCount,
    playerPower,
    playerGuild,
  ])

  const wbRank =
    state.server.players.filter((p) => p.worldBossScore > state.server.playerWorldBossBest).length + 1
  const wbPct = ((wbRank / (state.server.players.length + 1)) * 100).toFixed(1)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Globe size={18} />
            <span>1,000명 AI 서버 · 연합 · 월드 보스 · 통합 랭킹</span>
          </div>
          <div className="row">
            <span className="res-chip">
              <Users size={13} color="#4ade80" /> 접속 AI 촌장 {state.server.players.length.toLocaleString()}명
            </span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body col" style={{ gap: 12 }}>
          <div className="modal-tabs" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${tab === 'guild' ? 'active' : ''}`}
              onClick={() => setTab('guild')}
            >
              연합 & 어금니 레이드 {playerGuild ? `[${playerGuild.name}]` : ''}
            </button>
            <button
              className={`tab-btn ${tab === 'worldboss' ? 'active' : ''}`}
              onClick={() => setTab('worldboss')}
            >
              월드 보스 (시즌 {state.server.worldBossSeason})
            </button>
            <button
              className={`tab-btn ${tab === 'rankings' ? 'active' : ''}`}
              onClick={() => setTab('rankings')}
            >
              통합 서버 랭킹 (1,001명)
            </button>
            <button
              className={`tab-btn ${tab === 'feed' ? 'active' : ''}`}
              onClick={() => setTab('feed')}
            >
              실시간 서버/연합 소식
            </button>
          </div>

          {/* TAB 1: GUILD & GUILD RAID */}
          {tab === 'guild' && (
            <div className="col" style={{ gap: 10 }}>
              {!playerGuild ? (
                <>
                  {/* Create Own Guild */}
                  <div className="card col" style={{ borderColor: '#facc15' }}>
                    <strong style={{ color: '#fde047' }}>
                      <PlusCircle size={14} style={{ verticalAlign: -2 }} /> 직접 연합 창설하기 (비용 1,500G · AI 창립 멤버 5명 자동 합류)
                    </strong>
                    <div className="row" style={{ flexWrap: 'wrap' }}>
                      <input
                        placeholder="연합 이름 (예: 황금헌터단)"
                        value={newGuildName}
                        onChange={(e) => setNewGuildName(e.target.value)}
                        style={{
                          flex: 2,
                          minWidth: 180,
                          padding: '6px 8px',
                          background: '#140f0c',
                          border: '1px solid #7b592c',
                          borderRadius: 4,
                          color: '#f4ebd7',
                        }}
                      />
                      <input
                        placeholder="태그 2자"
                        value={newGuildTag}
                        onChange={(e) => setNewGuildTag(e.target.value)}
                        style={{
                          width: 90,
                          padding: '6px 8px',
                          background: '#140f0c',
                          border: '1px solid #7b592c',
                          borderRadius: 4,
                          color: '#f4ebd7',
                        }}
                      />
                      <button
                        className="btn btn-gold"
                        disabled={state.townGold < 1500 || newGuildName.trim().length < 2}
                        onClick={() => {
                          onCreateGuild(newGuildName, newGuildTag)
                          setNewGuildName('')
                          setNewGuildTag('')
                        }}
                      >
                        연합 창설 (1,500G)
                      </button>
                    </div>
                  </div>

                  {/* Browse 40 AI Guilds */}
                  <div className="col" style={{ gap: 6 }}>
                    <strong>활성 AI 연합 목록 (40개 중 가입 가능 연합)</strong>
                    <div className="grid-2" style={{ maxHeight: 350, overflowY: 'auto' }}>
                      {state.server.guilds.slice(0, 24).map((g) => {
                        const cnt = state.server.players.filter((p) => p.guildId === g.id).length
                        return (
                          <div key={g.id} className="card row-between">
                            <div>
                              <strong style={{ color: g.color, fontSize: 13 }}>
                                [{g.tag}] {g.name} <span style={{ color: '#fde047' }}>Lv.{g.level}</span>
                              </strong>
                              <div className="muted" style={{ fontSize: 11 }}>
                                연합장: {g.leaderName} · 인원 {cnt}/25 · 어금니 {g.raidStage}단계
                              </div>
                              <div style={{ fontSize: 10, color: '#86efac' }}>
                                버프: 공/방 +{4 + g.level * 2}%, EXP/골드 +{5 + g.level * 2.5}%
                              </div>
                            </div>
                            <button
                              className="btn btn-sm btn-green"
                              disabled={cnt >= 24}
                              onClick={() => onJoinGuild(g.id)}
                            >
                              가입
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Joined Guild Header & Buffs */}
                  <div className="card row-between" style={{ borderColor: playerGuild.color, flexWrap: 'wrap' }}>
                    <div>
                      <div className="row">
                        <Shield size={16} color={playerGuild.color} />
                        <strong style={{ fontSize: 16, color: '#fef08a' }}>
                          [{playerGuild.tag}] {playerGuild.name} (Lv.{playerGuild.level})
                        </strong>
                        <span className="grade-badge" style={{ color: '#4ade80' }}>
                          인원 {guildMembers.length + 1}/25
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: '#86efac', marginTop: 4 }}>
                        적용 중인 연합 버프: 공격력 +{guildBuffs.atkPct}% · 방어력 +{guildBuffs.defPct}% · 경험치 +{guildBuffs.xpPct}% · 골드 +{guildBuffs.goldPct}%
                      </div>
                    </div>
                    <div className="row">
                      <button
                        className="btn btn-sm btn-gold"
                        disabled={state.server.guildCheckInDay >= state.dayCount}
                        onClick={onGuildCheckIn}
                      >
                        {state.server.guildCheckInDay >= state.dayCount ? '오늘 출석 완료' : '일일 연합 출석'}
                      </button>
                      <button className="btn btn-sm btn-red" onClick={onLeaveGuild}>
                        <LogOut size={12} /> 탈퇴
                      </button>
                    </div>
                  </div>

                  {/* Guild Raid Boss (어금니) */}
                  <div
                    className="card col"
                    style={{
                      background: 'linear-gradient(90deg, rgba(127,29,29,0.5), rgba(20,15,12,0.85))',
                      borderColor: '#f87171',
                    }}
                  >
                    <div className="row-between" style={{ flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontSize: 15, color: '#fef08a' }}>
                          <Skull size={15} color="#f87171" style={{ verticalAlign: -2 }} /> 연합 레이드 : 마왕군 대보스 [어금니 {playerGuild.raidStage}단계]
                        </strong>
                        <div className="muted" style={{ fontSize: 11 }}>
                          AI 연합원 {guildMembers.length}명이 실시간으로 보스 체력을 함께 깎고 있습니다! 격파 시 보석·강화석·파라곤 인장·어둠의 영혼 전원 지급!
                        </div>
                      </div>
                      <button className="btn btn-red" onClick={onAttackGuildRaid}>
                        <Swords size={14} /> 정예 5인 레이드 출격!
                      </button>
                    </div>
                    <div className="boss-hp-track" style={{ height: 14, marginTop: 4 }}>
                      <div
                        className="boss-hp-fill"
                        style={{
                          width: `${Math.max(0, (playerGuild.raidBossHp / Math.max(1, playerGuild.raidBossMaxHp)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="row-between" style={{ fontSize: 11 }}>
                      <span style={{ color: '#fca5a5', fontWeight: 700 }}>
                        남은 HP: {Math.max(0, playerGuild.raidBossHp).toLocaleString()} / {playerGuild.raidBossMaxHp.toLocaleString()}
                      </span>
                      <span style={{ color: '#fde047' }}>
                        내 누적 딜량: {playerGuild.playerRaidDamage.toLocaleString()}
                      </span>
                    </div>
                    <div
                      style={{
                        background: 'rgba(0,0,0,0.45)',
                        padding: '6px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        maxHeight: 90,
                        overflowY: 'auto',
                      }}
                    >
                      {state.server.guildRaidLog.map((line, i) => (
                        <div key={i} style={{ color: line.startsWith('★') ? '#4ade80' : '#e7e5e4' }}>
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Guild Members & Scout (if player guild) */}
                  <div className={playerGuild.isPlayerGuild ? 'grid-2' : 'col'}>
                    <div className="card col">
                      <strong>우리 연합 AI 동료 ({guildMembers.length}명)</strong>
                      <div className="col" style={{ maxHeight: 190, overflowY: 'auto', gap: 4 }}>
                        {guildMembers.map((m) => (
                          <div key={m.id} className="row-between" style={{ fontSize: 11, padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <span>
                              <strong>{m.name}</strong> <span className="muted">({formatAiClassTag(m)})</span>
                            </span>
                            <span style={{ color: '#fde68a' }}>전투력 {m.townPower.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {playerGuild.isPlayerGuild && (
                      <div className="card col">
                        <strong>무소속 AI 촌장 스카우트 ({guildMembers.length + 1}/25)</strong>
                        <div className="col" style={{ maxHeight: 190, overflowY: 'auto', gap: 4 }}>
                          {freeAgents.map((fa) => (
                            <div key={fa.id} className="row-between" style={{ fontSize: 11 }}>
                              <span>
                                <strong>{fa.name}</strong> <span className="muted">전투력 {fa.townPower.toLocaleString()}</span>
                              </span>
                              <button
                                className="btn btn-sm btn-green"
                                style={{ padding: '2px 7px' }}
                                disabled={guildMembers.length >= 24}
                                onClick={() => onRecruitAi(fa.id)}
                              >
                                <UserPlus size={11} /> 영입
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: WORLD BOSS (1,001 PLAYERS) */}
          {tab === 'worldboss' && (
            <div className="grid-2">
              <div className="card col" style={{ gap: 10 }}>
                <div className="row">
                  <Flame size={18} color="#f97316" />
                  <strong style={{ fontSize: 15, color: '#fef08a' }}>
                    월드 보스 : 심연의 마룡 발리언트 (시즌 {state.server.worldBossSeason})
                  </strong>
                </div>
                <p className="muted" style={{ fontSize: 11, lineHeight: 1.5 }}>
                  전 서버 1,000명의 AI 촌장들과 동일한 월드 보스에게 최정예 5인 파티의 폭딜을 겨룹니다!
                  언제든 시즌 결산 보상을 수령하고 다음 시즌을 시작할 수 있습니다.
                </p>
                <div className="card col" style={{ background: 'rgba(0,0,0,0.4)' }}>
                  <div className="row-between">
                    <span>내 시즌 최고 딜량:</span>
                    <strong style={{ color: '#facc15', fontSize: 15 }}>
                      {state.server.playerWorldBossBest.toLocaleString()}
                    </strong>
                  </div>
                  <div className="row-between">
                    <span>현재 전 서버 순위:</span>
                    <strong style={{ color: '#4ade80' }}>
                      {state.server.playerWorldBossBest > 0
                        ? `${wbRank}위 / 1,001명 (상위 ${wbPct}%)`
                        : '미참여'}
                    </strong>
                  </div>
                </div>
                <div className="row">
                  <button className="btn btn-red" style={{ flex: 1 }} onClick={onChallengeWorldBoss}>
                    <Swords size={14} /> 정예 5인 도전!
                  </button>
                  <button
                    className="btn btn-gold"
                    disabled={state.server.playerWorldBossBest <= 0}
                    onClick={onClaimWorldBossReward}
                  >
                    <Trophy size={14} /> 시즌 결산 수령
                  </button>
                </div>
                <div className="muted" style={{ fontSize: 10 }}>
                  보상 기준: 상위 1%(보석 260·인장 6·전설초대장 1) / 상위 5%(보석 160·인장 4) / 상위 15%(보석 100·인장 2) / 상위 40%(보석 60·인장 1)
                </div>
              </div>

              <div className="card col">
                <strong>월드 보스 전투 기록</strong>
                <div
                  className="col"
                  style={{
                    background: '#120d0a',
                    padding: 10,
                    borderRadius: 4,
                    fontSize: 11,
                    lineHeight: 1.5,
                    minHeight: 200,
                  }}
                >
                  {state.server.worldBossLog.map((line, i) => (
                    <div key={i} style={{ color: i === 0 ? '#fde047' : '#d6d3d1' }}>
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: UNIFIED 1,001-PLAYER RANKINGS */}
          {tab === 'rankings' && (
            <div className="col" style={{ gap: 8 }}>
              <div className="row-between" style={{ flexWrap: 'wrap' }}>
                <div className="row" style={{ flexWrap: 'wrap', gap: 5 }}>
                  {(
                    [
                      ['power', '마을 전투력'],
                      ['dungeon', '지하 던전'],
                      ['colosseum', '콜로세움'],
                      ['worldboss', '월드 보스'],
                      ['guilds', '연합 종합'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      className={`btn btn-sm ${rankCat === k ? 'btn-gold' : ''}`}
                      onClick={() => setRankCat(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="row">
                  <button
                    className={`btn btn-sm ${rankView === 'top' ? 'btn-blue' : ''}`}
                    onClick={() => setRankView('top')}
                  >
                    TOP 50
                  </button>
                  <button
                    className={`btn btn-sm ${rankView === 'around' ? 'btn-blue' : ''}`}
                    onClick={() => setRankView('around')}
                  >
                    내 주변 순위
                  </button>
                  <div className="row" style={{ position: 'relative' }}>
                    <Search size={12} style={{ position: 'absolute', left: 7, color: '#a8a29e' }} />
                    <input
                      placeholder="촌장/연합 검색..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      style={{
                        width: 145,
                        padding: '4px 8px 4px 24px',
                        background: '#140f0c',
                        border: '1px solid #7b592c',
                        borderRadius: 4,
                        color: '#f4ebd7',
                        fontSize: 11,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="card row-between" style={{ padding: '7px 12px', borderColor: '#facc15' }}>
                <span>
                  <Crown size={14} color="#facc15" style={{ verticalAlign: -2 }} /> 현재 내 순위:{' '}
                  <strong style={{ color: '#fde047' }}>
                    {playerRank > 0
                      ? `${playerRank}위 / ${totalEntries.toLocaleString()} (상위 ${((playerRank / totalEntries) * 100).toFixed(1)}%)`
                      : '연합 미가입'}
                  </strong>
                </span>
                <span className="muted" style={{ fontSize: 11 }}>
                  1,000명의 AI 촌장들이 실시간으로 사냥·던전·콜로세움을 진행 중입니다
                </span>
              </div>

              <div className="col" style={{ maxHeight: 330, overflowY: 'auto', gap: 4 }}>
                {visibleRows.map((row) => (
                  <div
                    key={row.id}
                    className={`card row-between ${row.isPlayer ? 'selected' : ''}`}
                    style={{ padding: '6px 10px' }}
                  >
                    <div className="row" style={{ gap: 10 }}>
                      <strong
                        style={{
                          minWidth: 44,
                          color:
                            row.rank === 1
                              ? '#facc15'
                              : row.rank === 2
                                ? '#e2e8f0'
                                : row.rank === 3
                                  ? '#fb923c'
                                  : '#a8a29e',
                        }}
                      >
                        #{row.rank}
                      </strong>
                      <div>
                        <strong style={{ color: row.isPlayer ? '#fde047' : '#f4ebd7', fontSize: 12 }}>
                          {row.name}
                        </strong>{' '}
                        <span style={{ fontSize: 11, color: '#38bdf8' }}>{row.guildTag}</span>
                        <div className="muted" style={{ fontSize: 10 }}>{row.sub}</div>
                      </div>
                    </div>
                    <strong style={{ color: '#86efac', fontSize: 12 }}>{row.scoreLabel}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: LIVE SERVER / GUILD FEED */}
          {tab === 'feed' && (
            <div className="card col" style={{ maxHeight: 420, overflowY: 'auto', gap: 6 }}>
              <strong>
                <Radio size={14} color="#4ade80" style={{ verticalAlign: -2 }} /> 실시간 서버 & 연합 활동 로그
              </strong>
              {state.server.feed.map((f) => (
                <div
                  key={f.id}
                  style={{
                    fontSize: 12,
                    padding: '5px 8px',
                    background: 'rgba(0,0,0,0.35)',
                    borderRadius: 4,
                    color: f.channel === 'guild' ? '#86efac' : '#fde68a',
                  }}
                >
                  <span className="muted" style={{ marginRight: 8 }}>[DAY {f.timeDay}]</span>
                  {f.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
