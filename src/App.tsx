import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Award,
  Building2,
  Castle,
  Coins,
  FastForward,
  Flame,
  Gem,
  Globe,
  Hammer,
  Moon,
  Pause,
  Play,
  ScrollText,
  Skull,
  Sliders,
  Sparkles,
  Sun,
  Swords,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { sfx } from './audio/sfx'
import { WorldCanvas } from './canvas/WorldCanvas'
import { DungeonColosseumModal } from './components/DungeonColosseumModal'
import { EndgameHubModal } from './components/EndgameHubModal'
import { ForgeModal } from './components/ForgeModal'
import { GuildServerModal } from './components/GuildServerModal'
import { HuntBossModal } from './components/HuntBossModal'
import { HuntersModal } from './components/HuntersModal'
import { QuestSettingsModal } from './components/QuestSettingsModal'
import { RecruitModal } from './components/RecruitModal'
import { TownModal } from './components/TownModal'
import { DIFFICULTIES, MAIN_QUESTS } from './data/combat'
import { getTodayEvent } from './data/endgame'
import { HUNTER_RANK_META } from './data/hunters'
import { BOSS_ARENA, BUILDINGS, getMaxHunterCapacity } from './data/world'
import {
  advanceHunterClass,
  assignHunterZone,
  banishHunter,
  buyScrollWithGems,
  changeDifficulty,
  claimQuestAction,
  claimRepeatableBounty,
  craftItemAction,
  dismissWaitingHunter,
  enhanceItemAction,
  equipItemAction,
  isQuestCompleted,
  recruitWaitingHunter,
  reincarnateHunter,
  rerollHunterTrait,
  runColosseumMatch,
  runDungeonFloor,
  sandboxAction,
  sellEquipmentAction,
  setAutoRejectRankAction,
  summonFieldBoss,
  summonWithScroll,
  unequipItemAction,
  upgradeBuilding,
  upgradeHunterSkill,
  upgradeParagonNode,
  upgradeSoulMastery,
} from './engine/actions'
import {
  attackGuildRaidAction,
  challengeWorldBossAction,
  claimWorldBossSeasonRewardAction,
  createPlayerGuildAction,
  getPlayerGuild,
  guildCheckInAction,
  joinGuildAction,
  leaveGuildAction,
  recruitAiToPlayerGuildAction,
} from './engine/aiServer'
import {
  awakenHunterStatAction,
  buyOutpostShopAction,
  claimBountyAction,
  claimDarkWorldExpeditionAction,
  craftUniqueOrSpecialAction,
  engraveHunterSlotAction,
  equipRidingGearAction,
  growRidingPetAction,
  inheritEquipmentChaosCubeAction,
  merchantBuyOfferAction,
  merchantSellOldMaterialsAction,
  mountRidingPetAction,
  releaseRidingPetAction,
  rollEquipmentImprovementAction,
  runCorruptedRanchAction,
  runFourKingsAction,
  runFrontYardStageAction,
  runOutpostDefenseAction,
  sacredEnhanceItemAction,
  socketRuneAction,
  startDarkWorldExpeditionAction,
  summonRidingPetAction,
  unlockOrUpgradeCreatureAction,
  upgradeOutpostTowerAction,
  upgradeRidingPetTraitAction,
  upgradeTownBuffAction,
} from './engine/endgameActions'
import { computeHunterStats } from './engine/hunterFactory'
import { createInitialGameState, tickSimulation } from './engine/simulation'
import {
  clearSavedGame,
  loadSavedGame,
  parseGameState,
  saveGameState,
} from './storage/saveManager'
import type { BuildingId, GameState } from './types/game'

type ModalKind =
  | null
  | 'town'
  | 'hunters'
  | 'recruit'
  | 'forge'
  | 'enhance'
  | 'hunt'
  | 'dungeon'
  | 'colosseum'
  | 'endgame'
  | 'guild'
  | 'quests'
  | 'souls'
  | 'settings'

interface ToastMsg {
  id: number
  text: string
  isError?: boolean
}

export function App() {
  const stateRef = useRef<GameState>(createInitialGameState())
  const [, setRenderTick] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [activeModal, setActiveModal] = useState<ModalKind>(null)
  const [focusedBuildingId, setFocusedBuildingId] = useState<BuildingId | null>(null)
  const [selectedHunterId, setSelectedHunterId] = useState<string | null>(null)
  const [cameraFocus, setCameraFocus] = useState<{ x: number; y: number; nonce: number } | null>(
    null
  )
  const [toasts, setToasts] = useState<ToastMsg[]>([])

  const forceUi = useCallback(() => setRenderTick((t) => (t + 1) % 1000000), [])

  const pushToast = useCallback((text: string, isError = false) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-3), { id, text, isError }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3000)
  }, [])

  useEffect(() => {
    loadSavedGame().then((saved) => {
      stateRef.current = saved
      sfx.enabled = saved.soundEnabled
      setLoaded(true)
      forceUi()
    })
  }, [forceUi])

  useEffect(() => {
    if (!loaded) return
    let rafId = 0
    let lastTime = performance.now()
    let uiSyncAccum = 0
    let saveAccum = 0

    const simEvents = {
      onHit: () => sfx.playHit(),
      onCrit: () => sfx.playCrit(),
      onKill: () => sfx.playKill(),
      onCoin: () => sfx.playCoin(),
      onLevelUp: () => sfx.playLevelUp(),
      onBossDefeated: () => sfx.playBossWin(),
    }

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000)
      lastTime = now

      tickSimulation(stateRef.current, dt, simEvents)

      uiSyncAccum += dt
      if (uiSyncAccum >= 0.25) {
        uiSyncAccum = 0
        forceUi()
      }

      saveAccum += dt
      if (saveAccum >= 8) {
        saveAccum = 0
        saveGameState(stateRef.current)
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    const onUnload = () => {
      saveGameState(stateRef.current)
    }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [loaded, forceUi])

  const runAction = (res: { ok: boolean; message: string }, playSound?: () => void) => {
    if (res.ok) {
      playSound?.()
      pushToast(res.message, false)
    } else {
      pushToast(res.message, true)
    }
    saveGameState(stateRef.current)
    forceUi()
  }

  const focusCamera = (x: number, y: number) => {
    setCameraFocus({ x, y, nonce: Date.now() })
  }

  const state = stateRef.current
  const curDiff = DIFFICULTIES[state.difficultyIndex] ?? DIFFICULTIES[0]
  const maxHunters = getMaxHunterCapacity(state.buildings.town_hall.level)
  const isNight = Math.sin(state.dayTime * Math.PI * 2 - Math.PI * 0.5) * -1 > 0.35
  const playerGuild = getPlayerGuild(state)
  const dayEv = getTodayEvent(state.dayCount)

  const activeBoss = state.activeBossId
    ? state.monsters.find((m) => m.id === state.activeBossId)
    : undefined

  const claimableMainQuests = MAIN_QUESTS.filter(
    (q) => !state.questsClaimed[q.id] && isQuestCompleted(state, q.id)
  ).length
  const repClaimed = state.repeatableClaimCount['hunt_50'] ?? 0
  const repReady = state.stats.totalKills >= (repClaimed + 1) * 50
  const totalQuestBadge = claimableMainQuests + (repReady ? 1 : 0)

  const readyExpeditions = state.darkWorld.activeExpeditions.filter((e) => e.completed).length

  const selectedHunter = selectedHunterId
    ? state.hunters.find((h) => h.id === selectedHunterId)
    : undefined

  const handleSelectBuildingOnMap = (id: BuildingId) => {
    setFocusedBuildingId(id)
    if (id === 'forge' && state.buildings.forge.level > 0) {
      setActiveModal('forge')
    } else if (id === 'anvil' && state.buildings.anvil.level > 0) {
      setActiveModal('enhance')
    } else if (id === 'dungeon_gate' && state.buildings.dungeon_gate.level > 0) {
      setActiveModal('dungeon')
    } else if (id === 'colosseum' && state.buildings.colosseum.level > 0) {
      setActiveModal('colosseum')
    } else {
      setActiveModal('town')
    }
  }

  return (
    <main className="app-shell">
      <WorldCanvas
        stateRef={stateRef}
        selectedHunterId={selectedHunterId}
        cameraFocusTarget={cameraFocus}
        onSelectBuilding={handleSelectBuildingOnMap}
        onSelectHunter={(id) => setSelectedHunterId(id)}
        onClickWaitingGate={() => setActiveModal('recruit')}
        onClickDemonCastlePortal={() => setActiveModal('endgame')}
        onClickBossArena={() => setActiveModal('hunt')}
      />

      {/* Top HUD */}
      <header className="top-hud wood-box">
        <div className="hud-group">
          <div className="town-badge">
            <h1 className="town-title">{state.townName}</h1>
            <button
              className="diff-pill"
              style={{ color: curDiff.color }}
              title="클릭하여 5대 사냥터 & 난이도 승급"
              onClick={() => setActiveModal('hunt')}
            >
              {curDiff.name}
            </button>
            <span className="res-chip" style={{ padding: '2px 7px' }} title={dayEv.desc}>
              {isNight ? <Moon size={12} color="#93c5fd" /> : <Sun size={12} color="#fde047" />}
              DAY {state.dayCount} ({dayEv.dayLabel}) · <span style={{ color: '#4ade80' }}>{dayEv.title}</span>
            </span>
          </div>

          <span className="res-chip" title="마을 골드">
            <Coins size={13} color="#facc15" /> {Math.floor(state.townGold).toLocaleString()}
          </span>
          <span className="res-chip" title="보석">
            <Gem size={13} color="#38bdf8" /> {state.gems.toLocaleString()}
          </span>
          <span className="res-chip" title="강화석">
            <Sparkles size={13} color="#a5f3fc" /> {state.enhanceStones}
          </span>
          <span
            className="res-chip"
            style={{ cursor: 'pointer', color: '#c4b5fd' }}
            title="어둠의 영혼"
            onClick={() => setActiveModal('souls')}
          >
            영혼 {state.darkSouls.toLocaleString()}
          </span>
          <span
            className="res-chip"
            style={{ cursor: 'pointer' }}
            title="필드 보스 뿔피리"
            onClick={() => setActiveModal('hunt')}
          >
            <Flame size={13} color="#f97316" /> {state.bossHorns}
            <span className="sub">({state.bossHornFragments}/10)</span>
          </span>
          <span className="res-chip" title="헌터 정원">
            <Users size={13} color="#86efac" /> {state.hunters.length}/{maxHunters}
          </span>
        </div>

        <div className="speed-controls">
          {([0, 1, 2, 4] as const).map((spd) => (
            <button
              key={spd}
              className={`icon-btn ${state.gameSpeed === spd ? 'active' : ''}`}
              onClick={() => {
                stateRef.current.gameSpeed = spd
                forceUi()
              }}
            >
              {spd === 0 ? <Pause size={12} /> : spd === 1 ? <Play size={12} /> : <FastForward size={12} />}
              {spd === 0 ? '정지' : `${spd}x`}
            </button>
          ))}
          <button
            className="icon-btn"
            title="사운드"
            onClick={() => {
              stateRef.current.soundEnabled = !stateRef.current.soundEnabled
              sfx.enabled = stateRef.current.soundEnabled
              forceUi()
            }}
          >
            {state.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>
          <button
            className="icon-btn"
            title="마을 중앙"
            onClick={() => focusCamera(1120, 460)}
          >
            중앙
          </button>
        </div>
      </header>

      {/* Original-Style Top-Right Quick Status Badges (헌터 대기중 · 콜로세움 · 필드보스) */}
      <div className="eht-quick-badges">
        <button
          className={`eht-badge-btn ${
            state.waitingHunters.some((w) => w.status !== 'walking_out') ? 'waiting-active' : ''
          }`}
          onClick={() => setActiveModal('recruit')}
          title="헌터 대기소 열기"
        >
          <span style={{ fontSize: 15 }}>🏛️</span>
          <span style={{ color: '#7dd3fc' }}>헌터 대기중</span>
          <span style={{ fontSize: 9, color: '#fef08a' }}>
            {state.waitingHunters.filter((w) => w.status !== 'walking_out').length}/5명
          </span>
        </button>

        <button
          className="eht-badge-btn"
          onClick={() => setActiveModal('colosseum')}
          title="콜로세움 입장하기"
        >
          <span style={{ fontSize: 15 }}>🛡️</span>
          <span style={{ color: '#fde68a' }}>콜로세움</span>
          <span style={{ fontSize: 9, color: '#cbd5e1' }}>입장하기</span>
        </button>

        <button
          className={`eht-badge-btn ${activeBoss ? 'boss-active' : ''}`}
          onClick={() => {
            if (activeBoss) focusCamera(activeBoss.x, activeBoss.y)
            else setActiveModal('hunt')
          }}
          title="필드 보스 소환 / 위치 이동"
        >
          <span style={{ fontSize: 15 }}>👹</span>
          <span style={{ color: activeBoss ? '#fca5a5' : '#fb923c' }}>
            {activeBoss ? '진행중!' : '필드보스'}
          </span>
          <span style={{ fontSize: 9, color: '#fef08a' }}>
            {activeBoss ? curDiff.boss.name : `뿔피리 ${state.bossHorns}`}
          </span>
        </button>
      </div>

      {/* Active Boss Raid HP Alert Bar */}
      {activeBoss && (
        <div
          className="boss-banner"
          onClick={() => focusCamera(activeBoss.x, activeBoss.y)}
          title="클릭하여 보스 위치로 이동"
        >
          <div className="boss-banner-head">
            <span className="row">
              <Skull size={14} color="#f87171" /> {activeBoss.name}
            </span>
            <span>
              {Math.max(0, Math.round(activeBoss.hp)).toLocaleString()} /{' '}
              {activeBoss.maxHp.toLocaleString()}
            </span>
          </div>
          <div className="boss-hp-track">
            <div
              className="boss-hp-fill"
              style={{ width: `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Left Quick Overlay */}
      <aside className="left-overlay">
        <div className="wood-box quest-chip" onClick={() => setActiveModal('quests')}>
          <div className="row-between">
            <strong style={{ color: '#fde047', fontSize: 12 }}>
              {repReady ? '★ 현상금 보상 수령 가능!' : '솔로 보석 현상금'}
            </strong>
            {totalQuestBadge > 0 && (
              <span className="grade-badge" style={{ color: '#4ade80' }}>
                +{totalQuestBadge}
              </span>
            )}
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
            몬스터 처치 {state.stats.totalKills.toLocaleString()} / {((repClaimed + 1) * 50).toLocaleString()}
          </div>
        </div>

        <div className="wood-box quest-chip" onClick={() => setActiveModal('guild')}>
          <div className="row-between">
            <strong style={{ color: '#38bdf8', fontSize: 11 }}>
              <Globe size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
              {playerGuild ? `연합 [${playerGuild.name}]` : '1,000명 AI 서버 · 연합 미가입'}
            </strong>
          </div>
          <div
            className="muted"
            style={{
              fontSize: 10,
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {state.server.feed[0]?.text ?? 'AI 촌장들이 실시간으로 성장 중...'}
          </div>
        </div>

        {selectedHunter && (
          <div className="wood-box hunter-mini-card col">
            <div className="row-between">
              <div className="row" style={{ gap: 5 }}>
                <span
                  className="grade-badge"
                  style={{ color: HUNTER_RANK_META[selectedHunter.rank].color }}
                >
                  {HUNTER_RANK_META[selectedHunter.rank].label}
                </span>
                <strong>{selectedHunter.name}</strong>
              </div>
              <button
                className="icon-btn"
                style={{ padding: '1px 5px' }}
                onClick={() => setSelectedHunterId(null)}
              >
                ×
              </button>
            </div>
            <div className="muted" style={{ fontSize: 11 }}>
              Lv.{selectedHunter.level} {selectedHunter.advancementName} · 전투력{' '}
              {computeHunterStats(selectedHunter, state).combatPower.toLocaleString()}
            </div>
            <div className="col" style={{ gap: 4 }}>
              <div className="bar-row">
                <span style={{ width: 32 }}>HP</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(selectedHunter.hp / Math.max(1, selectedHunter.maxHp)) * 100}%`,
                      background: '#4ade80',
                    }}
                  />
                </div>
              </div>
              <div className="bar-row">
                <span style={{ width: 32 }}>만복</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${selectedHunter.satiety}%`, background: '#fb923c' }}
                  />
                </div>
              </div>
              <div className="bar-row">
                <span style={{ width: 32 }}>기분</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${selectedHunter.mood}%`, background: '#facc15' }}
                  />
                </div>
              </div>
              <div className="bar-row">
                <span style={{ width: 32 }}>기력</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${selectedHunter.stamina}%`, background: '#38bdf8' }}
                  />
                </div>
              </div>
            </div>
            <button className="btn btn-sm btn-gold" onClick={() => setActiveModal('hunters')}>
              상세 / 각성 / 파라곤
            </button>
          </div>
        )}
      </aside>

      {/* Bottom Action Dock */}
      <nav className="bottom-dock wood-box" aria-label="게임 관리 메뉴">
        <button
          id="nav-town"
          className={`dock-btn ${activeModal === 'town' ? 'active' : ''}`}
          onClick={() => {
            setFocusedBuildingId(null)
            setActiveModal('town')
          }}
        >
          <Building2 size={18} color="#fde047" />
          <span>마을/의뢰</span>
        </button>

        <button
          id="nav-hunters"
          className={`dock-btn ${activeModal === 'hunters' ? 'active' : ''}`}
          onClick={() => setActiveModal('hunters')}
        >
          <Users size={18} color="#86efac" />
          <span>헌터 관리</span>
        </button>

        <button
          id="nav-recruit"
          className={`dock-btn ${activeModal === 'recruit' ? 'active' : ''}`}
          onClick={() => setActiveModal('recruit')}
        >
          <UserPlus size={18} color="#38bdf8" />
          <span>영입/소환</span>
          {state.waitingHunters.length > 0 && (
            <span className="dock-badge">{state.waitingHunters.length}</span>
          )}
        </button>

        <button
          id="nav-forge"
          className={`dock-btn ${activeModal === 'forge' || activeModal === 'enhance' ? 'active' : ''}`}
          onClick={() => setActiveModal('forge')}
        >
          <Hammer size={18} color="#fb923c" />
          <span>대장간/신성</span>
        </button>

        <button
          id="nav-hunt"
          className={`dock-btn ${activeModal === 'hunt' ? 'active' : ''}`}
          onClick={() => setActiveModal('hunt')}
        >
          <Swords size={18} color="#f87171" />
          <span>사냥/보스</span>
          {state.bossHorns > 0 && !state.bossRaidActive && (
            <span className="dock-badge">{state.bossHorns}</span>
          )}
        </button>

        <button
          id="nav-dungeon"
          className={`dock-btn ${activeModal === 'dungeon' || activeModal === 'colosseum' ? 'active' : ''}`}
          onClick={() => setActiveModal('dungeon')}
        >
          <Award size={18} color="#facc15" />
          <span>던전/콜로</span>
        </button>

        <button
          id="nav-endgame"
          className={`dock-btn ${activeModal === 'endgame' ? 'active' : ''}`}
          onClick={() => setActiveModal('endgame')}
        >
          <Castle size={18} color="#c084fc" />
          <span>마왕성/목장</span>
          {readyExpeditions > 0 && <span className="dock-badge">{readyExpeditions}</span>}
        </button>

        <button
          id="nav-guild"
          className={`dock-btn ${activeModal === 'guild' ? 'active' : ''}`}
          onClick={() => setActiveModal('guild')}
        >
          <Globe size={18} color="#38bdf8" />
          <span>연합/랭킹</span>
        </button>

        <button
          id="nav-quests"
          className={`dock-btn ${activeModal === 'quests' || activeModal === 'souls' ? 'active' : ''}`}
          onClick={() => setActiveModal('quests')}
        >
          <ScrollText size={18} color="#fde68a" />
          <span>퀘스트/영혼</span>
          {totalQuestBadge > 0 && <span className="dock-badge">{totalQuestBadge}</span>}
        </button>

        <button
          id="nav-settings"
          className={`dock-btn ${activeModal === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveModal('settings')}
        >
          <Sliders size={18} color="#d6d3d1" />
          <span>솔로/치트</span>
        </button>
      </nav>

      {/* Toast Stack */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item ${t.isError ? 'error' : ''}`}>
            {t.text}
          </div>
        ))}
      </div>

      {/* Modals */}
      {activeModal === 'town' && (
        <TownModal
          state={state}
          focusedBuildingId={focusedBuildingId}
          onUpgrade={(id) => runAction(upgradeBuilding(stateRef.current, id), () => sfx.playAnvil(true))}
          onUpgradeTownBuff={(k) =>
            runAction(upgradeTownBuffAction(stateRef.current, k), () => sfx.playLevelUp())
          }
          onClaimBounty={(bid) =>
            runAction(claimBountyAction(stateRef.current, bid), () => sfx.playCoin())
          }
          onMerchantBuy={(oid) =>
            runAction(merchantBuyOfferAction(stateRef.current, oid), () => sfx.playCoin())
          }
          onMerchantSellSurplus={() =>
            runAction(merchantSellOldMaterialsAction(stateRef.current), () => sfx.playCoin())
          }
          onFocusCamera={focusCamera}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'hunters' && (
        <HuntersModal
          state={state}
          initialHunterId={selectedHunterId}
          onAssignZone={(hid, zid) => runAction(assignHunterZone(stateRef.current, hid, zid))}
          onEquipItem={(hid, itemId) =>
            runAction(equipItemAction(stateRef.current, hid, itemId), () => sfx.playAnvil(true))
          }
          onUnequipItem={(hid, slot) => runAction(unequipItemAction(stateRef.current, hid, slot))}
          onUpgradeSkill={(hid, sk) =>
            runAction(upgradeHunterSkill(stateRef.current, hid, sk), () => sfx.playLevelUp())
          }
          onAdvanceClass={(hid, br) =>
            runAction(advanceHunterClass(stateRef.current, hid, br), () => sfx.playBossWin())
          }
          onUpgradeParagon={(hid, nk) =>
            runAction(upgradeParagonNode(stateRef.current, hid, nk), () => sfx.playLevelUp())
          }
          onAwakenStat={(hid, sk) =>
            runAction(awakenHunterStatAction(stateRef.current, hid, sk), () => sfx.playBossWin())
          }
          onEngraveSlot={(hid, slot) =>
            runAction(engraveHunterSlotAction(stateRef.current, hid, slot), () => sfx.playAnvil(true))
          }
          onReincarnate={(hid) =>
            runAction(reincarnateHunter(stateRef.current, hid), () => sfx.playBossWin())
          }
          onRerollTrait={(hid) =>
            runAction(rerollHunterTrait(stateRef.current, hid), () => sfx.playSummon())
          }
          onBanish={(hid) => {
            runAction(banishHunter(stateRef.current, hid))
            if (selectedHunterId === hid) setSelectedHunterId(null)
          }}
          onFocusCamera={focusCamera}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'recruit' && (
        <RecruitModal
          state={state}
          onRecruit={(wid) =>
            runAction(recruitWaitingHunter(stateRef.current, wid), () => sfx.playLevelUp())
          }
          onDismiss={(wid) => runAction(dismissWaitingHunter(stateRef.current, wid))}
          onSummon={(st, cnt) =>
            runAction(summonWithScroll(stateRef.current, st, cnt), () => sfx.playSummon())
          }
          onBuyScroll={(st, qty) =>
            runAction(buyScrollWithGems(stateRef.current, st, qty), () => sfx.playCoin())
          }
          onSetAutoReject={(rank) => runAction(setAutoRejectRankAction(stateRef.current, rank))}
          onFocusCamera={focusCamera}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'forge' || activeModal === 'enhance') && (
        <ForgeModal
          state={state}
          initialTab={activeModal === 'enhance' ? 'enhance' : 'craft'}
          onCraft={(slot, tier, cls) =>
            runAction(craftItemAction(stateRef.current, slot, tier, cls), () => sfx.playAnvil(true))
          }
          onEnhance={(itemId, useB) => {
            const res = enhanceItemAction(stateRef.current, itemId, useB)
            runAction(res, () => sfx.playAnvil(res.ok))
          }}
          onSacredEnhance={(itemId) => {
            const res = sacredEnhanceItemAction(stateRef.current, itemId)
            runAction(res, () => sfx.playAnvil(res.ok))
          }}
          onImprove={(itemId, target) =>
            runAction(rollEquipmentImprovementAction(stateRef.current, itemId, target), () => sfx.playAnvil(true))
          }
          onSocketRune={(itemId, rune) =>
            runAction(socketRuneAction(stateRef.current, itemId, rune), () => sfx.playSummon())
          }
          onInheritCube={(donorId, targetId) =>
            runAction(inheritEquipmentChaosCubeAction(stateRef.current, donorId, targetId), () => sfx.playBossWin())
          }
          onCraftUnique={(bpId) =>
            runAction(craftUniqueOrSpecialAction(stateRef.current, bpId), () => sfx.playBossWin())
          }
          onEquip={(hid, itemId) =>
            runAction(equipItemAction(stateRef.current, hid, itemId), () => sfx.playCoin())
          }
          onSell={(itemId) =>
            runAction(sellEquipmentAction(stateRef.current, itemId), () => sfx.playCoin())
          }
          onToggleAutoEquip={() => {
            stateRef.current.autoEquipBetter = !stateRef.current.autoEquipBetter
            forceUi()
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'hunt' && (
        <HuntBossModal
          state={state}
          onAssignZone={(hid, zid) => runAction(assignHunterZone(stateRef.current, hid, zid))}
          onSummonBoss={() => runAction(summonFieldBoss(stateRef.current), () => sfx.playBossSpawn())}
          onChangeDifficulty={(idx) =>
            runAction(changeDifficulty(stateRef.current, idx), () => sfx.playBossWin())
          }
          onFocusCamera={focusCamera}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'dungeon' || activeModal === 'colosseum') && (
        <DungeonColosseumModal
          state={state}
          initialTab={activeModal}
          onTogglePartyMember={(mode, hid) => {
            const list =
              mode === 'dungeon'
                ? stateRef.current.dungeon.currentPartyIds
                : stateRef.current.colosseum.partyIds
            if (list.includes(hid)) {
              const next = list.filter((id) => id !== hid)
              if (mode === 'dungeon') stateRef.current.dungeon.currentPartyIds = next
              else stateRef.current.colosseum.partyIds = next
            } else if (list.length < 5) {
              list.push(hid)
            } else {
              pushToast('파티는 최대 5명까지 편성할 수 있습니다.', true)
            }
            forceUi()
          }}
          onRunDungeon={(floor) => {
            const res = runDungeonFloor(stateRef.current, floor)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onRunColosseum={() => {
            const res = runColosseumMatch(stateRef.current)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'endgame' && (
        <EndgameHubModal
          state={state}
          onUnlockOrUpgradeCreature={(cid) =>
            runAction(unlockOrUpgradeCreatureAction(stateRef.current, cid), () => sfx.playLevelUp())
          }
          onRunFrontYard={(st) => {
            const res = runFrontYardStageAction(stateRef.current, st)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onRunFourKings={(boss) => {
            const res = runFourKingsAction(stateRef.current, boss)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onStartExpedition={(tier) =>
            runAction(startDarkWorldExpeditionAction(stateRef.current, tier), () => sfx.playSummon())
          }
          onClaimExpedition={(eid) =>
            runAction(claimDarkWorldExpeditionAction(stateRef.current, eid), () => sfx.playBossWin())
          }
          onSummonPet={(useGems) =>
            runAction(summonRidingPetAction(stateRef.current, useGems), () => sfx.playSummon())
          }
          onGrowPet={(pid) =>
            runAction(growRidingPetAction(stateRef.current, pid), () => sfx.playLevelUp())
          }
          onUpgradePetTrait={(pid) =>
            runAction(upgradeRidingPetTraitAction(stateRef.current, pid), () => sfx.playLevelUp())
          }
          onMountPet={(hid, pid) =>
            runAction(mountRidingPetAction(stateRef.current, hid, pid), () => sfx.playCoin())
          }
          onReleasePet={(pid) =>
            runAction(releaseRidingPetAction(stateRef.current, pid), () => sfx.playCoin())
          }
          onRunCorruptedRanch={(st) => {
            const res = runCorruptedRanchAction(stateRef.current, st)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onEquipRidingGear={(pid, gid) =>
            runAction(equipRidingGearAction(stateRef.current, pid, gid), () => sfx.playAnvil(true))
          }
          onUpgradeOutpostTower={(t) =>
            runAction(upgradeOutpostTowerAction(stateRef.current, t), () => sfx.playAnvil(true))
          }
          onRunOutpost={(st) => {
            const res = runOutpostDefenseAction(stateRef.current, st)
            runAction(res, () => (res.ok ? sfx.playBossWin() : sfx.playAnvil(false)))
          }}
          onBuyOutpostShop={(k) =>
            runAction(buyOutpostShopAction(stateRef.current, k), () => sfx.playCoin())
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'guild' && (
        <GuildServerModal
          state={state}
          onJoinGuild={(gid) => runAction(joinGuildAction(stateRef.current, gid), () => sfx.playLevelUp())}
          onCreateGuild={(name, tag) =>
            runAction(createPlayerGuildAction(stateRef.current, name, tag), () => sfx.playBossWin())
          }
          onLeaveGuild={() => runAction(leaveGuildAction(stateRef.current))}
          onRecruitAi={(aiId) =>
            runAction(recruitAiToPlayerGuildAction(stateRef.current, aiId), () => sfx.playCoin())
          }
          onGuildCheckIn={() => runAction(guildCheckInAction(stateRef.current), () => sfx.playCoin())}
          onAttackGuildRaid={() =>
            runAction(attackGuildRaidAction(stateRef.current), () => sfx.playBossWin())
          }
          onChallengeWorldBoss={() =>
            runAction(challengeWorldBossAction(stateRef.current), () => sfx.playBossSpawn())
          }
          onClaimWorldBossReward={() =>
            runAction(claimWorldBossSeasonRewardAction(stateRef.current), () => sfx.playBossWin())
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'quests' || activeModal === 'souls' || activeModal === 'settings') && (
        <QuestSettingsModal
          state={state}
          initialTab={activeModal}
          onClaimQuest={(qid) =>
            runAction(claimQuestAction(stateRef.current, qid), () => sfx.playLevelUp())
          }
          onClaimRepeatable={() =>
            runAction(claimRepeatableBounty(stateRef.current), () => sfx.playLevelUp())
          }
          onUpgradeSoulMastery={(k) =>
            runAction(upgradeSoulMastery(stateRef.current, k), () => sfx.playLevelUp())
          }
          onSandbox={(kind) =>
            runAction(sandboxAction(stateRef.current, kind), () => sfx.playSummon())
          }
          onImportSave={(json) => {
            const parsed = parseGameState(json)
            if (!parsed) {
              pushToast('올바른 세이브 JSON 형식이 아닙니다.', true)
              return
            }
            stateRef.current = parsed
            saveGameState(parsed)
            pushToast('세이브 데이터를 성공적으로 불러왔습니다!')
            forceUi()
          }}
          onResetSave={() => {
            clearSavedGame()
            stateRef.current = createInitialGameState()
            saveGameState(stateRef.current)
            setSelectedHunterId(null)
            pushToast('새 마을을 시작했습니다!')
            focusCamera(BOSS_ARENA.spawnX, 745)
            forceUi()
          }}
          onRenameTown={(name) => {
            if (!name.trim()) return
            stateRef.current.townName = name.trim()
            saveGameState(stateRef.current)
            pushToast('마을 이름을 변경했습니다!')
            forceUi()
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
    </main>
  )
}

export default App
