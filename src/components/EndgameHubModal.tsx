import React, { useState } from 'react'
import {
  Castle,
  Compass,
  Flame,
  Footprints,
  Lock,
  Shield,
  Skull,
  Sparkles,
  Swords,
  TowerControl,
} from 'lucide-react'
import {
  CASTLE_CREATURES,
  RIDING_GEAR_SET_META,
  RIDING_PET_ROLES,
  getTodayEvent,
} from '../data/endgame'
import type { DemonCastleCreature, GameState } from '../types/game'

interface EndgameHubModalProps {
  state: GameState
  onUnlockOrUpgradeCreature: (id: DemonCastleCreature['id']) => void
  onRunFrontYard: (stage: number) => void
  onRunFourKings: (boss: 'molar' | 'wisdom') => void
  onStartExpedition: (tier: 'short' | 'standard' | 'long') => void
  onClaimExpedition: (expId: string) => void
  onSummonPet: (useGems: boolean) => void
  onGrowPet: (petId: string) => void
  onUpgradePetTrait: (petId: string) => void
  onMountPet: (hunterId: string, petId: string) => void
  onReleasePet: (petId: string) => void
  onRunCorruptedRanch: (stage: number) => void
  onEquipRidingGear: (petId: string, gearId: string) => void
  onUpgradeOutpostTower: (tower: 'guardian' | 'ascension' | 'spirit') => void
  onRunOutpost: (stage: number) => void
  onBuyOutpostShop: (itemKey: 'paragon' | 'awaken' | 'shining' | 'engrave' | 'egg') => void
  onClose: () => void
}

export const EndgameHubModal: React.FC<EndgameHubModalProps> = ({
  state,
  onUnlockOrUpgradeCreature,
  onRunFrontYard,
  onRunFourKings,
  onStartExpedition,
  onClaimExpedition,
  onSummonPet,
  onGrowPet,
  onUpgradePetTrait,
  onMountPet,
  onReleasePet,
  onRunCorruptedRanch,
  onEquipRidingGear,
  onUpgradeOutpostTower,
  onRunOutpost,
  onBuyOutpostShop,
  onClose,
}) => {
  const [tab, setTab] = useState<'castle' | 'ranch' | 'outpost' | 'darkworld'>('castle')
  const [frontStage, setFrontStage] = useState<number>(
    Math.min(130, state.demonCastle.frontYardStage + 1)
  )
  const [ranchStage, setRanchStage] = useState<number>(
    Math.min(30, state.ranch.corruptedStage + 1)
  )
  const [outpostStage, setOutpostStage] = useState<number>(
    Math.min(20, state.outpost.highestStage + 1)
  )
  const [selectedPetId, setSelectedPetId] = useState<string>(state.ranch.pets[0]?.id ?? '')

  const dayEv = getTodayEvent(state.dayCount)
  const selectedPet =
    state.ranch.pets.find((p) => p.id === selectedPetId) ?? state.ranch.pets[0]

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Castle size={18} />
            <span>마왕성 · 목장 · 전초기지 · 다크월드</span>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <span className="res-chip">깃털 {state.phoenixFeathers}</span>
            <span className="res-chip">혼돈영혼 {state.chaosSouls}</span>
            <span className="res-chip">알 {state.shinyEggs}</span>
            <span className="res-chip">전초토큰 {state.outpost.tokens}</span>
            <button className="modal-close" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body col" style={{ gap: 12 }}>
          <div className="modal-tabs" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${tab === 'castle' ? 'active' : ''}`}
              onClick={() => setTab('castle')}
            >
              마왕성 (앞뜰 · 사천왕 · 크리처)
            </button>
            <button
              className={`tab-btn ${tab === 'ranch' ? 'active' : ''}`}
              onClick={() => setTab('ranch')}
            >
              목장 & 타락한 목장 ({state.ranch.corruptedStage}/30)
            </button>
            <button
              className={`tab-btn ${tab === 'outpost' ? 'active' : ''}`}
              onClick={() => setTab('outpost')}
            >
              전초기지 2라인 방어 ({state.outpost.highestStage}/20)
            </button>
            <button
              className={`tab-btn ${tab === 'darkworld' ? 'active' : ''}`}
              onClick={() => setTab('darkworld')}
            >
              다크월드 탐험 ({state.darkWorld.activeExpeditions.length}/2)
            </button>
          </div>

          {/* 1. DEMON CASTLE */}
          {tab === 'castle' && (
            <div className="col" style={{ gap: 10 }}>
              {/* Front Yard */}
              <div className="card row-between" style={{ borderColor: '#f59e0b', flexWrap: 'wrap' }}>
                <div className="col" style={{ gap: 3 }}>
                  <strong style={{ color: '#fde047', fontSize: 14 }}>
                    <Flame size={14} style={{ verticalAlign: -2 }} /> 마왕성 앞뜰 (최고 {state.demonCastle.frontYardStage}/130단계)
                    {dayEv.castleRewardMult > 1 && (
                      <span className="grade-badge" style={{ color: '#4ade80', marginLeft: 8 }}>
                        오늘 보상 +35%!
                      </span>
                    )}
                  </strong>
                  <div className="muted" style={{ fontSize: 11 }}>
                    핵심 보상: 60단계(전설 초대장) · 70단계(각성석 2) · 90단계(빛나는 신성돌 2) · 100단계(알 3) · 101단계+(스킬 룬 대량 드랍!)
                  </div>
                </div>
                <div className="row">
                  <button className="btn btn-sm" onClick={() => setFrontStage(Math.max(1, frontStage - 1))}>-1</button>
                  <strong style={{ minWidth: 46, textAlign: 'center', color: '#fde047' }}>{frontStage}단계</strong>
                  <button
                    className="btn btn-sm"
                    onClick={() =>
                      setFrontStage(Math.min(Math.min(130, state.demonCastle.frontYardStage + 1), frontStage + 1))
                    }
                  >
                    +1
                  </button>
                  <button
                    className="btn btn-gold btn-sm"
                    onClick={() => {
                      onRunFrontYard(frontStage)
                      if (frontStage === state.demonCastle.frontYardStage + 1) {
                        setFrontStage(Math.min(130, frontStage + 1))
                      }
                    }}
                  >
                    <Swords size={12} /> 도전
                  </button>
                </div>
              </div>

              {/* Four Great Kings (2 Active: Molar & Wisdom Tooth + 2 Coming Soon!) */}
              <div className="grid-2">
                <div className="card col" style={{ borderColor: '#ef4444' }}>
                  <div className="row-between">
                    <strong style={{ color: '#fca5a5' }}>
                      <Skull size={14} style={{ verticalAlign: -2 }} /> 제1사천왕 · 어금니 ({state.demonCastle.molarStage}단계)
                    </strong>
                    <button className="btn btn-sm btn-red" onClick={() => onRunFourKings('molar')}>
                      토벌 출격
                    </button>
                  </div>
                  <div className="muted" style={{ fontSize: 11 }}>
                    드랍: <strong>벨트 완제품(HP 대폭 증폭)</strong>, 피닉스 깃털, 신성의 돌, 비법서
                  </div>
                </div>

                <div className="card col" style={{ borderColor: '#c084fc' }}>
                  <div className="row-between">
                    <strong style={{ color: '#d8b4fe' }}>
                      <Skull size={14} style={{ verticalAlign: -2 }} /> 제2사천왕 · 사랑니 ({state.demonCastle.wisdomStage}단계)
                    </strong>
                    <button className="btn btn-sm btn-blue" onClick={() => onRunFourKings('wisdom')}>
                      토벌 출격
                    </button>
                  </div>
                  <div className="muted" style={{ fontSize: 11 }}>
                    드랍: <strong>혼돈의 영혼</strong>, 빛나는 신성의 돌, 파라곤 인장, 슬롯 각인석, 룬!
                  </div>
                </div>

                <div className="card row-between" style={{ opacity: 0.6 }}>
                  <div>
                    <strong><Lock size={12} style={{ verticalAlign: -1 }} /> 제3사천왕 · 송곳니 (예정)</strong>
                    <div className="muted" style={{ fontSize: 10 }}>추후 업데이트로 추가될 신규 사천왕 레이드 슬롯</div>
                  </div>
                  <span className="grade-badge">COMING SOON</span>
                </div>

                <div className="card row-between" style={{ opacity: 0.6 }}>
                  <div>
                    <strong><Lock size={12} style={{ verticalAlign: -1 }} /> 제4사천왕 · 심연의 군주 (예정)</strong>
                    <div className="muted" style={{ fontSize: 10 }}>추후 업데이트로 추가될 최종 사천왕 레이드 슬롯</div>
                  </div>
                  <span className="grade-badge">COMING SOON</span>
                </div>
              </div>

              {/* Demon Castle Creatures (4) */}
              <div className="card col">
                <strong>마왕성 크리처 (4종 · 마왕성 전투력 & 영구 보스 피해 버프)</strong>
                <div className="grid-2" style={{ marginTop: 4 }}>
                  {(Object.keys(CASTLE_CREATURES) as DemonCastleCreature['id'][]).map((cid) => {
                    const c = state.demonCastle.creatures[cid]
                    const meta = CASTLE_CREATURES[cid]
                    return (
                      <div key={cid} className="card row-between">
                        <div>
                          <strong style={{ color: c.unlocked ? '#fef08a' : '#a8a29e', fontSize: 12 }}>
                            {meta.name} {c.unlocked ? `Lv.${c.level}/20` : '(잠금)'}
                          </strong>
                          <div className="muted" style={{ fontSize: 10 }}>{meta.perLvlDesc}</div>
                        </div>
                        <button
                          className={`btn btn-sm ${c.unlocked ? 'btn-gold' : 'btn-blue'}`}
                          disabled={c.level >= 20}
                          onClick={() => onUnlockOrUpgradeCreature(cid)}
                        >
                          {!c.unlocked
                            ? `보석 ${meta.unlockGems}`
                            : c.level >= 20
                              ? 'MAX'
                              : `성장 (깃털 ${4 + c.level * 2})`}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="card" style={{ background: '#120d0a', fontSize: 11 }}>
                {state.demonCastle.lastLog.slice(0, 4).map((l, i) => (
                  <div key={i} style={{ color: l.startsWith('★') ? '#4ade80' : l.startsWith('✕') ? '#f87171' : '#e7e5e4' }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. RANCH & CORRUPTED RANCH 30F */}
          {tab === 'ranch' && (
            <div className="col" style={{ gap: 10 }}>
              <div className="card row-between" style={{ flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ color: '#fde047' }}>
                    <Footprints size={14} style={{ verticalAlign: -2 }} /> 목장 · 탈것 펫 소환 (탑승 시 이동속도 +30% + 고유 스킬)
                  </strong>
                  <div className="muted" style={{ fontSize: 11 }}>
                    보유 알: {state.shinyEggs}개 · 성장석: {state.petGrowthStones}개 · 영혼 결정: {state.ranch.soulCrystals}개
                  </div>
                </div>
                <div className="row">
                  <button
                    className="btn btn-sm btn-gold"
                    disabled={state.shinyEggs < 1}
                    onClick={() => onSummonPet(false)}
                  >
                    알 1개 소환
                  </button>
                  <button
                    className="btn btn-sm btn-blue"
                    disabled={state.gems < 50}
                    onClick={() => onSummonPet(true)}
                  >
                    50보석 소환
                  </button>
                </div>
              </div>

              {/* Corrupted Ranch 30F */}
              <div className="card row-between" style={{ borderColor: '#ef4444', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ color: '#fca5a5' }}>
                    타락한 목장 30단계 (최고 {state.ranch.corruptedStage}/30단계 · 최정예 3인 출격)
                  </strong>
                  <div className="muted" style={{ fontSize: 11 }}>
                    클리어 시 탈것 전용 장비(<strong>편자 · 안장 · 고삐</strong> + 강철돌격대/비열한사냥꾼/타락한저주/신성한결속) 드랍!
                  </div>
                </div>
                <div className="row">
                  <button className="btn btn-sm" onClick={() => setRanchStage(Math.max(1, ranchStage - 1))}>-1</button>
                  <strong style={{ minWidth: 44, textAlign: 'center', color: '#fde047' }}>{ranchStage}단계</strong>
                  <button
                    className="btn btn-sm"
                    onClick={() => setRanchStage(Math.min(Math.min(30, state.ranch.corruptedStage + 1), ranchStage + 1))}
                  >
                    +1
                  </button>
                  <button
                    className="btn btn-sm btn-red"
                    onClick={() => {
                      onRunCorruptedRanch(ranchStage)
                      if (ranchStage === state.ranch.corruptedStage + 1) setRanchStage(Math.min(30, ranchStage + 1))
                    }}
                  >
                    도전!
                  </button>
                </div>
              </div>

              {/* Pets + Riding Gear Split */}
              <div className="split-layout" style={{ minHeight: 240 }}>
                <div className="col" style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {state.ranch.pets.length === 0 ? (
                    <div className="card muted" style={{ textAlign: 'center', padding: 20 }}>
                      아직 탈것 펫이 없습니다. 위 버튼으로 소환해 보세요!
                    </div>
                  ) : (
                    state.ranch.pets.map((p) => {
                      const rider = p.mountedByHunterId
                        ? state.hunters.find((h) => h.id === p.mountedByHunterId)
                        : undefined
                      return (
                        <div
                          key={p.id}
                          className={`card ${selectedPet?.id === p.id ? 'selected' : ''}`}
                          style={{ cursor: 'pointer', padding: 8 }}
                          onClick={() => setSelectedPetId(p.id)}
                        >
                          <div className="row-between">
                            <strong style={{ color: p.tier === 'S' ? '#facc15' : p.tier === 'A' ? '#38bdf8' : '#d6d3d1' }}>
                              [{p.tier}] {p.name} {'★'.repeat(p.stars)}
                            </strong>
                            {rider && <span className="grade-badge" style={{ color: '#4ade80' }}>{rider.name}</span>}
                          </div>
                          <div className="muted" style={{ fontSize: 10 }}>
                            {RIDING_PET_ROLES[p.role].name} · 특성 Lv.{p.traitLevel}/20
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <div className="col" style={{ gap: 8 }}>
                  {selectedPet ? (
                    <>
                      <div className="card col">
                        <div className="row-between">
                          <strong style={{ color: '#fde047' }}>
                            [{selectedPet.tier}] {selectedPet.name} ({selectedPet.stars}성 · 특성 Lv.{selectedPet.traitLevel})
                          </strong>
                          <div className="row">
                            <button className="btn btn-sm btn-gold" onClick={() => onGrowPet(selectedPet.id)}>
                              승급 (석 {Math.pow(2, selectedPet.stars - 1)})
                            </button>
                            <button className="btn btn-sm btn-blue" onClick={() => onUpgradePetTrait(selectedPet.id)}>
                              특성 (결정 {3 + selectedPet.traitLevel * 2})
                            </button>
                            {!selectedPet.mountedByHunterId && (
                              <button className="btn btn-sm btn-red" onClick={() => onReleasePet(selectedPet.id)}>
                                방생
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="muted" style={{ fontSize: 11 }}>{RIDING_PET_ROLES[selectedPet.role].desc}</div>
                        <div style={{ fontSize: 11, marginTop: 4 }}>탑승할 헌터 선택:</div>
                        <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                          {state.hunters.map((h) => (
                            <button
                              key={h.id}
                              className={`btn btn-sm ${selectedPet.mountedByHunterId === h.id ? 'btn-green' : ''}`}
                              style={{ padding: '2px 7px', fontSize: 10 }}
                              onClick={() => onMountPet(h.id, selectedPet.id)}
                            >
                              {h.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="card col">
                        <strong style={{ fontSize: 12 }}>
                          탈것 장비 장착 ({state.ranch.ridingGear.length}개 보유 · 편자/안장/고삐)
                        </strong>
                        <div className="col" style={{ maxHeight: 110, overflowY: 'auto', gap: 4 }}>
                          {state.ranch.ridingGear.slice(0, 12).map((g) => (
                            <div key={g.id} className="row-between" style={{ fontSize: 11 }}>
                              <span style={{ color: RIDING_GEAR_SET_META[g.specialSet].color }}>
                                {g.name} <span className="muted">({RIDING_GEAR_SET_META[g.specialSet].desc})</span>
                              </span>
                              <button
                                className={`btn btn-sm ${g.equippedByPetId === selectedPet.id ? 'btn-green' : ''}`}
                                style={{ padding: '2px 6px', fontSize: 10 }}
                                onClick={() => onEquipRidingGear(selectedPet.id, g.id)}
                              >
                                {g.equippedByPetId === selectedPet.id ? '장착중' : '장착'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="card muted" style={{ padding: 24, textAlign: 'center' }}>
                      왼쪽에서 탈것 펫을 선택하세요.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. OUTPOST (2-LINE TOWER DEFENSE) */}
          {tab === 'outpost' && (
            <div className="col" style={{ gap: 10 }}>
              <div className="card row-between" style={{ borderColor: '#38bdf8', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ color: '#7dd3fc', fontSize: 14 }}>
                    <TowerControl size={15} style={{ verticalAlign: -2 }} /> 전초기지 2라인 방어전 (최고 {state.outpost.highestStage}/20단계)
                  </strong>
                  <div className="muted" style={{ fontSize: 11 }}>
                    2라인 수비 헌터 + 주둔 딜러 + 3종 타워(Lv.11 화력 급증!)로 마왕군 공세를 막고 기억의 파편·토큰·혼돈의 영혼을 파밍합니다!
                  </div>
                </div>
                <div className="row">
                  <button className="btn btn-sm" onClick={() => setOutpostStage(Math.max(1, outpostStage - 1))}>-1</button>
                  <strong style={{ minWidth: 44, textAlign: 'center', color: '#fde047' }}>{outpostStage}단계</strong>
                  <button
                    className="btn btn-sm"
                    onClick={() => setOutpostStage(Math.min(Math.min(20, state.outpost.highestStage + 1), outpostStage + 1))}
                  >
                    +1
                  </button>
                  <button
                    className="btn btn-blue btn-sm"
                    onClick={() => {
                      onRunOutpost(outpostStage)
                      if (outpostStage === state.outpost.highestStage + 1) setOutpostStage(Math.min(20, outpostStage + 1))
                    }}
                  >
                    <Shield size={12} /> 방어전 개시!
                  </button>
                </div>
              </div>

              <div className="grid-3">
                {(
                  [
                    { key: 'guardian', name: '수호 타워', lvl: state.outpost.guardianTowerLvl, desc: '중앙 라인 화력 핵심 (Lv.11 급증!)' },
                    { key: 'ascension', name: '승급 타워', lvl: state.outpost.ascensionTowerLvl, desc: '타워 등급 유지 광역 지원 (Lv.11 급증!)' },
                    { key: 'spirit', name: '정령 타워', lvl: state.outpost.spiritTowerLvl, desc: `정령 영혼 수집 (${state.outpost.soulsStored}/500)` },
                  ] as const
                ).map((t) => {
                  const cost = Math.round(1000 * Math.pow(1.32, t.lvl))
                  return (
                    <div key={t.key} className="card col">
                      <strong style={{ color: '#fde047' }}>{t.name} Lv.{t.lvl}/30</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{t.desc}</div>
                      <button
                        className="btn btn-sm btn-gold"
                        disabled={t.lvl >= 30 || state.townGold < cost}
                        onClick={() => onUpgradeOutpostTower(t.key)}
                      >
                        {t.lvl >= 30 ? 'MAX' : `강화 (${cost.toLocaleString()}G)`}
                      </button>
                    </div>
                  )
                })}
              </div>

              <div className="card col">
                <div className="row-between">
                  <strong>전초기지 교환 상점 (보유 토큰: {state.outpost.tokens} · 기억 파편: {state.outpost.memoryFragments})</strong>
                </div>
                <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {(
                    [
                      ['paragon', '파라곤 인장 x2 (20토큰)'],
                      ['awaken', '각성석 x1 (35토큰)'],
                      ['shining', '빛나는 신성돌 x1 (30토큰)'],
                      ['engrave', '슬롯 각인석 x1 (28토큰)'],
                      ['egg', '반짝이는 알 x2 (22토큰)'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button key={k} className="btn btn-sm btn-green" onClick={() => onBuyOutpostShop(k)}>
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card" style={{ background: '#120d0a', fontSize: 11 }}>
                {state.outpost.lastLog.slice(0, 4).map((l, i) => (
                  <div key={i} style={{ color: l.startsWith('★') ? '#4ade80' : l.startsWith('✕') ? '#f87171' : '#e7e5e4' }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. DARK WORLD EXPEDITION */}
          {tab === 'darkworld' && (
            <div className="col" style={{ gap: 10 }}>
              <div className="card col">
                <strong style={{ color: '#c4b5fd' }}>
                  <Compass size={15} style={{ verticalAlign: -2 }} /> 다크월드 탐험 파견 (완료 누적 {state.darkWorld.totalCompleted}회)
                </strong>
                <div className="muted" style={{ fontSize: 11 }}>
                  탐험 시간은 배속(1x~4x)에 맞춰 빠르게 흐릅니다. 완료 시 신성의 돌, 비법서, 어둠의 영혼, 펫 성장석, 각성석을 획득합니다!
                </div>
                <div className="grid-3" style={{ marginTop: 6 }}>
                  <button className="btn btn-sm" onClick={() => onStartExpedition('short')}>
                    단기 정찰 (30초)
                  </button>
                  <button className="btn btn-sm btn-blue" onClick={() => onStartExpedition('standard')}>
                    일반 탐험 (90초 · 보상 2.6x)
                  </button>
                  <button className="btn btn-sm btn-gold" onClick={() => onStartExpedition('long')}>
                    장기 원정 (180초 · 각성석 확정!)
                  </button>
                </div>
              </div>

              <div className="col" style={{ gap: 6 }}>
                <strong>진행 중인 탐험대 ({state.darkWorld.activeExpeditions.length}/2)</strong>
                {state.darkWorld.activeExpeditions.length === 0 ? (
                  <div className="card muted" style={{ textAlign: 'center', padding: 20 }}>
                    파견 중인 탐험대가 없습니다. 위 버튼을 눌러 탐험을 시작하세요!
                  </div>
                ) : (
                  state.darkWorld.activeExpeditions.map((exp) => {
                    const pct = Math.min(100, Math.round((exp.elapsedSec / exp.durationSec) * 100))
                    return (
                      <div key={exp.id} className="card row-between">
                        <div style={{ flex: 1 }}>
                          <strong>
                            {exp.tier === 'long' ? '장기 원정' : exp.tier === 'standard' ? '일반 탐험' : '단기 정찰'} ({pct}%)
                          </strong>
                          <div className="bar-track" style={{ marginTop: 4 }}>
                            <div className="bar-fill" style={{ width: `${pct}%`, background: exp.completed ? '#4ade80' : '#a78bfa' }} />
                          </div>
                        </div>
                        <button
                          className={`btn btn-sm ${exp.completed ? 'btn-green' : ''}`}
                          disabled={!exp.completed}
                          onClick={() => onClaimExpedition(exp.id)}
                        >
                          <Sparkles size={12} /> {exp.completed ? '보상 수령!' : `${Math.ceil(exp.durationSec - exp.elapsedSec)}s`}
                        </button>
                      </div>
                    )
                  })
                )}
              </div>

              <div className="card" style={{ background: '#120d0a', fontSize: 11 }}>
                {state.darkWorld.lastLog.slice(0, 4).map((l, i) => (
                  <div key={i} style={{ color: '#c4b5fd' }}>{l}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
