import { HUNTER_CLASS_LIST, HUNTER_CLASSES } from '../data/hunters'
import type {
  AiArchetype,
  AiGuildRecord,
  AiPlayerRecord,
  GameState,
  ServerEcosystemState,
} from '../types/game'
import { computeHunterStats, nextUid } from './hunterFactory'

const GUILD_PREFIXES = [
  '붉은', '황혼', '새벽', '심연', '은빛', '검은', '화염', '태초', '철혈', '별빛',
  '폭풍', '서리', '진홍', '성광', '암흑', '황금', '창공', '불멸', '전설', '용맹',
]
const GUILD_SUFFIXES = [
  '송곳니', '기사단', '수호대', '사냥꾼', '포병단', '방패', '유성', '군단', '선봉대', '결사대',
]
const GUILD_COLORS = [
  '#ef4444', '#f97316', '#facc15', '#4ade80', '#2dd4bf', '#38bdf8', '#a78bfa', '#fb7185',
]

const NICK_A = [
  '달빛', '검성', '불꽃', '은빛', '고독한', '전설의', '새벽', '치명적', '거너', '암흑',
  '황금', '철벽', '폭주', '신속', '겨울', '노을', '강철', '별빛', '바람', '천둥',
  '무적', '야생', '용감한', '푸른', '붉은', '고행', '심연', '마왕', '성광', '헌터',
]
const NICK_B = [
  '촌장', '사냥꾼', '기사', '궁수', '아재', '장인', '대장장이', '용사', '저격수', '검사',
  '마법사', '랜서', '포수', '수호자', '개척자', '지휘관', '왕', '신', '초보', '고수',
  '덕후', '타이쿤', '영주', '파수꾼', '사도', '헌터', '히어로', '로드', '마스터', '킬러',
]
const TOWN_SUFFIX = ['마을', '성채', '요새', '광장', '길드성', '영지', '전초기지', '안식처']

function seededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function getGuildRaidMaxHp(stage: number): number {
  return Math.round(14000 * Math.pow(1.62, stage - 1))
}

export function createInitialServerEcosystem(): ServerEcosystemState {
  const rand = seededRandom(20261230)

  // 1. Create 40 AI Guilds
  const guilds: AiGuildRecord[] = []
  for (let i = 0; i < 40; i++) {
    const p = GUILD_PREFIXES[i % GUILD_PREFIXES.length]
    const s = GUILD_SUFFIXES[Math.floor(i / GUILD_PREFIXES.length) % GUILD_SUFFIXES.length]
    const isTopGuild = i < 4
    const isMidGuild = i < 16
    const level = isTopGuild
      ? 6 + Math.floor(rand() * 4)
      : isMidGuild
        ? 3 + Math.floor(rand() * 4)
        : 1 + Math.floor(rand() * 3)
    const raidStage = isTopGuild ? 3 + Math.floor(rand() * 3) : isMidGuild ? 1 + Math.floor(rand() * 2) : 1
    const maxHp = getGuildRaidMaxHp(raidStage)

    guilds.push({
      id: `guild_${i + 1}`,
      name: `${p}${s}${i >= 20 ? ` ${i - 19}단` : ''}`,
      tag: `${p.slice(0, 1)}${s.slice(0, 1)}`,
      color: GUILD_COLORS[i % GUILD_COLORS.length],
      level,
      xp: Math.floor(rand() * 600),
      leaderName: '',
      isPlayerGuild: false,
      raidStage,
      raidBossHp: Math.round(maxHp * (0.45 + rand() * 0.55)),
      raidBossMaxHp: maxHp,
      playerRaidDamage: 0,
      totalRaidClears: raidStage - 1,
    })
  }

  // 2. Create 1,000 Living AI Town Chiefs
  const players: AiPlayerRecord[] = []
  const guildCounts: Record<string, number> = {}

  for (let i = 0; i < 1000; i++) {
    const r = rand()
    let archetype: AiArchetype = 'casual'
    if (i < 20) archetype = 'whale' // Top 2%
    else if (i < 200) archetype = 'hardcore' // 18%
    else if (i < 700) archetype = 'casual' // 50%
    else archetype = 'newbie' // 30%

    const na = NICK_A[Math.floor(rand() * NICK_A.length)]
    const nb = NICK_B[Math.floor(rand() * NICK_B.length)]
    const numSuffix = i >= 150 ? `${(i % 89) + 10}` : ''
    const name = `${na}${nb}${numSuffix}`
    const townName = `${na}의 ${TOWN_SUFFIX[Math.floor(rand() * TOWN_SUFFIX.length)]}`

    let townPower = 900
    let difficultyIndex = 0
    let dungeonFloor = 1
    let colosseumRating = 1000
    let aceReinc = 0
    let growthRate = 1.0

    if (archetype === 'whale') {
      townPower = Math.round(28000 + rand() * 55000)
      difficultyIndex = 3 + Math.floor(rand() * 3)
      dungeonFloor = 22 + Math.floor(rand() * 24)
      colosseumRating = 1650 + Math.floor(rand() * 480)
      aceReinc = 3 + Math.floor(rand() * 5)
      growthRate = 1.65 + rand() * 0.45
    } else if (archetype === 'hardcore') {
      townPower = Math.round(6500 + rand() * 19000)
      difficultyIndex = 1 + Math.floor(rand() * 3)
      dungeonFloor = 8 + Math.floor(rand() * 16)
      colosseumRating = 1220 + Math.floor(rand() * 420)
      aceReinc = Math.floor(rand() * 3)
      growthRate = 1.2 + rand() * 0.35
    } else if (archetype === 'casual') {
      townPower = Math.round(1600 + rand() * 5200)
      difficultyIndex = Math.floor(rand() * 2)
      dungeonFloor = 1 + Math.floor(rand() * 9)
      colosseumRating = 960 + Math.floor(rand() * 290)
      aceReinc = 0
      growthRate = 0.85 + rand() * 0.3
    } else {
      townPower = Math.round(650 + rand() * 1300)
      difficultyIndex = 0
      dungeonFloor = Math.floor(rand() * 3)
      colosseumRating = 820 + Math.floor(rand() * 180)
      aceReinc = 0
      growthRate = 0.5 + rand() * 0.28
    }

    // Assign ~82% of AI players into the 40 Guilds (cap 22/25 so player can join!)
    let guildId: string | null = null
    if (r < 0.82) {
      const startIdx =
        archetype === 'whale' ? 0 : archetype === 'hardcore' ? 2 : archetype === 'casual' ? 8 : 18
      for (let attempt = 0; attempt < 10; attempt++) {
        const gIdx = (startIdx + Math.floor(rand() * (40 - startIdx))) % 40
        const gid = guilds[gIdx].id
        if ((guildCounts[gid] ?? 0) < 22) {
          guildId = gid
          guildCounts[gid] = (guildCounts[gid] ?? 0) + 1
          if (!guilds[gIdx].leaderName) guilds[gIdx].leaderName = name
          break
        }
      }
    }

    const aceClass = HUNTER_CLASS_LIST[Math.floor(rand() * HUNTER_CLASS_LIST.length)]
    const worldBossScore = Math.round(townPower * (2.6 + rand() * 1.4))

    players.push({
      id: `ai_${i + 1}`,
      name,
      townName,
      guildId,
      archetype,
      difficultyIndex,
      townPower,
      dungeonFloor,
      colosseumRating,
      worldBossScore,
      aceClass,
      aceReinc,
      growthRate,
      raidContrib: Math.round(townPower * (0.2 + rand() * 0.6)),
    })
  }

  for (const g of guilds) {
    if (!g.leaderName) g.leaderName = '미지정 촌장'
  }

  return {
    initialized: true,
    players,
    guilds,
    playerGuildId: null,
    guildCheckInDay: 0,
    worldBossSeason: 1,
    playerWorldBossBest: 0,
    worldBossRewardClaimedSeason: 0,
    worldBossLog: ['전 서버 1,000명의 촌장들과 월드 보스 [심연의 마룡 발리언트] 딜량을 겨루세요!'],
    guildRaidLog: ['연합에 가입하거나 직접 창설하면 AI 동료들과 함께 어금니 레이드에 참전할 수 있습니다.'],
    feed: [
      {
        id: nextUid('feed'),
        timeDay: 1,
        channel: 'server',
        text: '서버 오픈! 1,000명의 AI 촌장들과 40개 연합이 실시간으로 마을을 성장시키고 있습니다.',
      },
      {
        id: nextUid('feed'),
        timeDay: 1,
        channel: 'server',
        text: `${players[0].name} 촌장님이 현재 전 서버 전투력 1위(${players[0].townPower.toLocaleString()})를 기록 중입니다!`,
      },
    ],
  }
}

export function getPlayerTownPower(state: GameState): number {
  return state.hunters.reduce((sum, h) => sum + computeHunterStats(h, state).combatPower, 0)
}

export function getPlayerGuild(state: GameState): AiGuildRecord | undefined {
  if (!state.server.playerGuildId) return undefined
  return state.server.guilds.find((g) => g.id === state.server.playerGuildId)
}

export function getPlayerGuildBuffs(state: GameState): {
  atkPct: number
  defPct: number
  xpPct: number
  goldPct: number
} {
  const g = getPlayerGuild(state)
  if (!g) return { atkPct: 0, defPct: 0, xpPct: 0, goldPct: 0 }
  return {
    atkPct: 4 + g.level * 2,
    defPct: 4 + g.level * 2,
    xpPct: 5 + g.level * 2.5,
    goldPct: 5 + g.level * 2.5,
  }
}

export function pushFeed(
  state: GameState,
  channel: 'server' | 'guild',
  text: string
) {
  state.server.feed.unshift({
    id: nextUid('feed'),
    timeDay: state.dayCount,
    channel,
    text,
  })
  if (state.server.feed.length > 35) {
    state.server.feed.length = 35
  }
}

// Ultra-fast rolling batch tick (~0.2ms for 250 AI players every 3.5s)
let aiTickAccum = 0
let aiBatchCursor = 0

export function tickAiServer(state: GameState, dt: number) {
  if (!state.server.initialized || state.server.players.length === 0) return

  aiTickAccum += dt
  if (aiTickAccum < 3.5) return
  aiTickAccum = 0

  const players = state.server.players
  const batchSize = 250
  const start = aiBatchCursor
  const end = Math.min(players.length, start + batchSize)
  aiBatchCursor = end >= players.length ? 0 : end

  const playerPower = Math.max(1200, getPlayerTownPower(state))
  const guildMap = new Map(state.server.guilds.map((g) => [g.id, g]))

  for (let i = start; i < end; i++) {
    const p = players[i]
    // Gentle organic power growth with soft cap relative to player progression so rankings stay competitive!
    const cap =
      p.archetype === 'whale'
        ? Math.max(95000, playerPower * 3.8)
        : p.archetype === 'hardcore'
          ? Math.max(30000, playerPower * 1.9)
          : p.archetype === 'casual'
            ? Math.max(10000, playerPower * 1.15)
            : Math.max(3500, playerPower * 0.7)

    const pctStep = p.townPower < cap ? 0.0045 * p.growthRate : 0.0006 * p.growthRate
    p.townPower = Math.round(p.townPower * (1 + pctStep * (0.6 + Math.random() * 0.8)))

    if (Math.random() < 0.04 * p.growthRate && p.dungeonFloor < 100) {
      const targetFloor = Math.min(100, Math.floor(Math.log(Math.max(1, p.townPower / 320)) / Math.log(1.24)) + 1)
      if (p.dungeonFloor < targetFloor) {
        p.dungeonFloor += 1
        if (p.dungeonFloor >= 30 && Math.random() < 0.05) {
          pushFeed(state, 'server', `[서버] ${p.name} 촌장님이 지하 던전 ${p.dungeonFloor}층을 돌파했습니다!`)
        }
      }
    }

    // Colosseum fluctuation
    if (Math.random() < 0.08) {
      p.colosseumRating = Math.max(800, p.colosseumRating + Math.round((Math.random() - 0.48) * 26))
    }

    // World boss attempt
    if (Math.random() < 0.1) {
      const score = Math.round(p.townPower * (2.5 + Math.random() * 1.6))
      if (score > p.worldBossScore) p.worldBossScore = score
    }

    // Guild Raid contribution!
    if (p.guildId && Math.random() < 0.18) {
      const g = guildMap.get(p.guildId)
      if (g) {
        const dmg = Math.round(p.townPower * (0.28 + Math.random() * 0.35))
        g.raidBossHp -= dmg
        p.raidContrib += dmg
        g.xp += 12

        if (g.id === state.server.playerGuildId && Math.random() < 0.12) {
          pushFeed(
            state,
            'guild',
            `[연합] ${p.name}님이 어금니 ${g.raidStage}단계에 ${dmg.toLocaleString()} 피해를 입혔습니다!`
          )
        }

        if (g.raidBossHp <= 0) {
          const clearedStage = g.raidStage
          g.raidStage += 1
          g.totalRaidClears += 1
          g.raidBossMaxHp = getGuildRaidMaxHp(g.raidStage)
          g.raidBossHp = g.raidBossMaxHp
          g.xp += 250
          if (g.xp >= g.level * 1000 && g.level < 20) {
            g.xp -= g.level * 1000
            g.level += 1
          }

          if (g.id === state.server.playerGuildId) {
            const gemBonus = 30 + clearedStage * 12
            const stoneBonus = 6 + clearedStage * 3
            const sealBonus = Math.max(1, Math.floor(clearedStage / 2))
            state.gems += gemBonus
            state.enhanceStones += stoneBonus
            state.paragonSeals += sealBonus
            state.darkSouls += 15 + clearedStage * 8
            g.playerRaidDamage = 0
            state.server.guildRaidLog.unshift(
              `★ 연합원 합동으로 [어금니 ${clearedStage}단계] 격파! 보상: 보석 +${gemBonus}, 강화석 +${stoneBonus}, 파라곤 인장 +${sealBonus}`
            )
            if (state.server.guildRaidLog.length > 10) state.server.guildRaidLog.length = 10
            pushFeed(
              state,
              'guild',
              `★ 우리 연합 [${g.name}]이 어금니 ${clearedStage}단계를 토벌했습니다! (+${gemBonus} 보석)`
            )
          } else if (clearedStage >= 4 && Math.random() < 0.15) {
            pushFeed(
              state,
              'server',
              `[서버] [${g.name}] 연합이 마왕군 어금니 ${clearedStage}단계를 격파했습니다!`
            )
          }
        }
      }
    }
  }
}

export function joinGuildAction(state: GameState, guildId: string): { ok: boolean; message: string } {
  const target = state.server.guilds.find((g) => g.id === guildId)
  if (!target) return { ok: false, message: '연합을 찾을 수 없습니다.' }
  const memberCount = state.server.players.filter((p) => p.guildId === guildId).length
  if (memberCount >= 24) return { ok: false, message: '해당 연합의 정원(25명)이 가득 찼습니다.' }

  state.server.playerGuildId = guildId
  pushFeed(state, 'guild', `[연합] ${state.townName} 촌장님이 [${target.name}] 연합에 가입했습니다!`)
  return { ok: true, message: `[${target.name}] 연합(Lv.${target.level})에 가입했습니다!` }
}

export function createPlayerGuildAction(
  state: GameState,
  name: string,
  tag: string
): { ok: boolean; message: string } {
  const cleanName = name.trim()
  if (cleanName.length < 2) return { ok: false, message: '연합 이름을 2글자 이상 입력하세요.' }
  if (state.townGold < 1500) return { ok: false, message: '연합 창설 비용 1,500G가 필요합니다.' }

  state.townGold -= 1500
  const gid = nextUid('pguild')
  const maxHp = getGuildRaidMaxHp(1)
  const newGuild: AiGuildRecord = {
    id: gid,
    name: cleanName,
    tag: (tag.trim() || cleanName.slice(0, 2)).slice(0, 3),
    color: '#facc15',
    level: 1,
    xp: 0,
    leaderName: state.townName,
    isPlayerGuild: true,
    raidStage: 1,
    raidBossHp: maxHp,
    raidBossMaxHp: maxHp,
    playerRaidDamage: 0,
    totalRaidClears: 0,
  }
  state.server.guilds.unshift(newGuild)
  state.server.playerGuildId = gid

  // Immediately attract 5 free-agent AI chiefs to join the player's new guild!
  const freeAgents = state.server.players.filter((p) => !p.guildId).slice(0, 5)
  for (const fa of freeAgents) {
    fa.guildId = gid
  }

  pushFeed(
    state,
    'guild',
    `[연합] [${cleanName}] 연합이 창설되었습니다! AI 촌장 ${freeAgents.length}명이 초기 창립 멤버로 합류했습니다.`
  )
  return { ok: true, message: `[${cleanName}] 연합 창설 완료! (초기 AI 연합원 ${freeAgents.length}명 합류)` }
}

export function leaveGuildAction(state: GameState): { ok: boolean; message: string } {
  if (!state.server.playerGuildId) return { ok: false, message: '가입된 연합이 없습니다.' }
  state.server.playerGuildId = null
  return { ok: true, message: '연합에서 탈퇴했습니다.' }
}

export function recruitAiToPlayerGuildAction(
  state: GameState,
  aiId: string
): { ok: boolean; message: string } {
  const guild = getPlayerGuild(state)
  if (!guild || !guild.isPlayerGuild) {
    return { ok: false, message: '직접 창설한 연합의 연합장만 스카우트할 수 있습니다.' }
  }
  const currentMembers = state.server.players.filter((p) => p.guildId === guild.id).length
  if (currentMembers >= 24) return { ok: false, message: '연합 정원(25명)이 가득 찼습니다.' }
  const ai = state.server.players.find((p) => p.id === aiId)
  if (!ai) return { ok: false, message: '해당 AI 촌장을 찾을 수 없습니다.' }

  ai.guildId = guild.id
  pushFeed(state, 'guild', `[연합] ${ai.name} 촌장님(전투력 ${ai.townPower.toLocaleString()})을 스카우트했습니다!`)
  return { ok: true, message: `${ai.name} 촌장님이 우리 연합에 합류했습니다!` }
}

export function guildCheckInAction(state: GameState): { ok: boolean; message: string } {
  const guild = getPlayerGuild(state)
  if (!guild) return { ok: false, message: '먼저 연합에 가입하세요.' }
  if (state.server.guildCheckInDay >= state.dayCount) {
    return { ok: false, message: `오늘(DAY ${state.dayCount}) 연합 출석을 이미 완료했습니다.` }
  }
  state.server.guildCheckInDay = state.dayCount
  const gemReward = 15 + guild.level * 3
  state.gems += gemReward
  state.darkSouls += 12 + guild.level * 4
  guild.xp += 120
  return { ok: true, message: `연합 출석 완료! (보석 +${gemReward}, 어둠의 영혼 +${12 + guild.level * 4})` }
}

export function attackGuildRaidAction(state: GameState): { ok: boolean; message: string } {
  const guild = getPlayerGuild(state)
  if (!guild) return { ok: false, message: '먼저 연합에 가입하거나 연합을 창설하세요!' }
  const party = [...state.hunters]
    .sort((a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower)
    .slice(0, 5)
  if (party.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  const totalPower = party.reduce((s, h) => s + computeHunterStats(h, state).combatPower, 0)
  const damage = Math.round(totalPower * (1.85 + Math.random() * 0.45))
  guild.raidBossHp -= damage
  guild.playerRaidDamage += damage

  state.server.guildRaidLog.unshift(
    `⚔️ [${state.townName}] 정예 5인 출격! 어금니 ${guild.raidStage}단계에 ${damage.toLocaleString()} 피해! (내 누적 ${guild.playerRaidDamage.toLocaleString()})`
  )

  if (guild.raidBossHp <= 0) {
    const cleared = guild.raidStage
    guild.raidStage += 1
    guild.totalRaidClears += 1
    guild.raidBossMaxHp = getGuildRaidMaxHp(guild.raidStage)
    guild.raidBossHp = guild.raidBossMaxHp
    guild.xp += 300
    if (guild.xp >= guild.level * 1000 && guild.level < 20) {
      guild.xp -= guild.level * 1000
      guild.level += 1
    }

    const gemBonus = 40 + cleared * 14
    const stoneBonus = 8 + cleared * 3
    const sealBonus = 1 + Math.floor(cleared / 2)
    state.gems += gemBonus
    state.enhanceStones += stoneBonus
    state.paragonSeals += sealBonus
    state.darkSouls += 25 + cleared * 10
    guild.playerRaidDamage = 0

    state.server.guildRaidLog.unshift(
      `★ [어금니 ${cleared}단계] 직접 격파! 보석 +${gemBonus}, 강화석 +${stoneBonus}, 파라곤 인장 +${sealBonus}, 어둠의 영혼 +${25 + cleared * 10}`
    )
    if (state.server.guildRaidLog.length > 10) state.server.guildRaidLog.length = 10
    return { ok: true, message: `어금니 ${cleared}단계 격파 성공! (+${gemBonus} 보석, +${sealBonus} 파라곤 인장)` }
  }

  if (state.server.guildRaidLog.length > 10) state.server.guildRaidLog.length = 10
  return { ok: true, message: `어금니 ${guild.raidStage}단계에 ${damage.toLocaleString()} 피해! (남은 HP ${guild.raidBossHp.toLocaleString()})` }
}

export function challengeWorldBossAction(state: GameState): { ok: boolean; message: string } {
  const party = [...state.hunters]
    .sort((a, b) => computeHunterStats(b, state).combatPower - computeHunterStats(a, state).combatPower)
    .slice(0, 5)
  if (party.length === 0) return { ok: false, message: '출전할 헌터가 없습니다.' }

  let totalDmg = 0
  for (const h of party) {
    const s = computeHunterStats(h, state)
    const burst = s.atk * s.atkSpd * s.bossDmgMult * (1 + s.critChance * (s.critDmg - 1)) * 12.5
    totalDmg += Math.round(burst * (0.9 + Math.random() * 0.22))
  }

  const isRecord = totalDmg > state.server.playerWorldBossBest
  if (isRecord) state.server.playerWorldBossBest = totalDmg

  const higherCount = state.server.players.filter(
    (p) => p.worldBossScore > state.server.playerWorldBossBest
  ).length
  const rank = higherCount + 1
  const pct = ((rank / (state.server.players.length + 1)) * 100).toFixed(1)

  state.server.worldBossLog.unshift(
    `🐉 [시즌 ${state.server.worldBossSeason}] 발리언트에게 ${totalDmg.toLocaleString()} 피해! 현재 전 서버 ${rank}위 / 1,001명 (상위 ${pct}%)`
  )
  if (state.server.worldBossLog.length > 10) state.server.worldBossLog.length = 10

  // Small immediate participation reward
  state.gems += 8
  state.darkSouls += 8
  return {
    ok: true,
    message: `월드 보스 ${totalDmg.toLocaleString()} 딜 기록! (전 서버 ${rank}위 · 상위 ${pct}%)`,
  }
}

export function claimWorldBossSeasonRewardAction(state: GameState): { ok: boolean; message: string } {
  if (state.server.playerWorldBossBest <= 0) {
    return { ok: false, message: '먼저 월드 보스에 1회 이상 도전해 기록을 남기세요!' }
  }
  const higherCount = state.server.players.filter(
    (p) => p.worldBossScore > state.server.playerWorldBossBest
  ).length
  const rank = higherCount + 1
  const pct = (rank / (state.server.players.length + 1)) * 100

  let tierName = '참가상'
  let gems = 35
  let seals = 1
  let souls = 25
  let legScrolls = 0

  if (pct <= 1) {
    tierName = '상위 1% (그랜드 마스터)'
    gems = 260
    seals = 6
    souls = 180
    legScrolls = 1
  } else if (pct <= 5) {
    tierName = '상위 5% (마스터)'
    gems = 160
    seals = 4
    souls = 110
  } else if (pct <= 15) {
    tierName = '상위 15% (다이아)'
    gems = 100
    seals = 2
    souls = 65
  } else if (pct <= 40) {
    tierName = '상위 40% (골드)'
    gems = 60
    seals = 1
    souls = 40
  }

  state.gems += gems
  state.paragonSeals += seals
  state.darkSouls += souls
  if (legScrolls > 0) state.scrolls.legendary += legScrolls

  const finishedSeason = state.server.worldBossSeason
  state.server.worldBossSeason += 1
  state.server.worldBossRewardClaimedSeason = finishedSeason
  state.server.playerWorldBossBest = 0

  pushFeed(
    state,
    'server',
    `🏆 [월드 보스 시즌 ${finishedSeason} 결산] ${state.townName} — ${rank}위 (${tierName}) 보상 수령!`
  )
  return {
    ok: true,
    message: `시즌 ${finishedSeason} [${tierName}] 보상 수령! (보석 +${gems}, 파라곤 인장 +${seals}, 어둠의 영혼 +${souls}${legScrolls ? ', 전설 초대장 +1' : ''})`,
  }
}

export function findRealColosseumOpponent(state: GameState): AiPlayerRecord {
  const myRating = state.colosseum.rating
  const candidates = state.server.players.filter(
    (p) => Math.abs(p.colosseumRating - myRating) <= 140
  )
  const pool = candidates.length > 0 ? candidates : state.server.players
  return pool[Math.floor(Math.random() * pool.length)]
}

export function formatAiClassTag(ai: AiPlayerRecord): string {
  const cls = HUNTER_CLASSES[ai.aceClass]?.name ?? '버서커'
  return ai.aceReinc > 0 ? `${cls} ${ai.aceReinc}환` : cls
}
