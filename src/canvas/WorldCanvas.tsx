import React, { useEffect, useRef } from 'react'
import { DIFFICULTIES } from '../data/combat'
import { HUNTER_CLASSES, HUNTER_RANK_META } from '../data/hunters'
import {
  BOSS_ARENA,
  BUILDINGS,
  BUILDING_LIST,
  HUNTING_ZONE_LIST,
  TOWN_BOUNDS,
  WAITING_GATE_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  isZoneUnlocked,
} from '../data/world'
import type { BuildingId, GameState, Hunter, MonsterEntity } from '../types/game'

interface WorldCanvasProps {
  stateRef: React.MutableRefObject<GameState>
  selectedHunterId: string | null
  cameraFocusTarget: { x: number; y: number; nonce: number } | null
  onSelectBuilding: (id: BuildingId) => void
  onSelectHunter: (id: string) => void
  onClickWaitingGate: () => void
}

interface TreeProp {
  x: number
  y: number
  size: number
  hue: number
}

const WORLD_PROPS: TreeProp[] = (() => {
  const props: TreeProp[] = []
  let seed = 4219
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < 150; i++) {
    const x = 40 + rand() * (WORLD_WIDTH - 80)
    const y = 40 + rand() * (WORLD_HEIGHT - 80)
    if (
      x > TOWN_BOUNDS.x - 45 &&
      x < TOWN_BOUNDS.x + TOWN_BOUNDS.w + 45 &&
      y > TOWN_BOUNDS.y - 45 &&
      y < TOWN_BOUNDS.y + TOWN_BOUNDS.h + 115
    ) {
      continue
    }
    if (
      x > BOSS_ARENA.x - 20 &&
      x < BOSS_ARENA.x + BOSS_ARENA.w + 20 &&
      y > BOSS_ARENA.y - 35 &&
      y < BOSS_ARENA.y + BOSS_ARENA.h + 30
    ) {
      continue
    }
    const inZoneCenter = HUNTING_ZONE_LIST.some(
      (z) => x > z.x - 10 && x < z.x + z.w + 10 && y > z.y - 10 && y < z.y + z.h + 10
    )
    if (inZoneCenter) continue

    props.push({
      x: Math.round(x),
      y: Math.round(y),
      size: 16 + Math.floor(rand() * 14),
      hue: Math.floor(rand() * 3),
    })
  }
  return props
})()

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawPixelTree(ctx: CanvasRenderingContext2D, t: TreeProp) {
  const { x, y, size, hue } = t
  const leafDark = hue === 0 ? '#1b3522' : hue === 1 ? '#253c20' : '#2d2b22'
  const leafMid = hue === 0 ? '#274d30' : hue === 1 ? '#36582a' : '#403b2a'
  const leafLight = hue === 0 ? '#3b6d43' : hue === 1 ? '#4d7738' : '#574f35'
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.fillRect(x - size * 0.55, y + 4, size * 1.1, 8)
  pxRect(ctx, x - 4, y - 6, 8, 14, '#4a3222')
  pxRect(ctx, x - 2, y - 6, 3, 14, '#634430')
  pxRect(ctx, x - size * 0.65, y - size * 0.85, size * 1.3, size * 0.72, leafDark)
  pxRect(ctx, x - size * 0.5, y - size * 1.2, size, size * 0.65, leafMid)
  pxRect(ctx, x - size * 0.3, y - size * 1.45, size * 0.6, size * 0.4, leafLight)
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  bId: BuildingId,
  level: number,
  occupiedCount: number,
  time: number,
  isNight: boolean
) {
  const def = BUILDINGS[bId]
  const { x, y, w, h, roofColor, wallColor, accentColor } = def
  const locked = level <= 0

  ctx.fillStyle = 'rgba(0,0,0,0.34)'
  ctx.fillRect(x + 6, y + h - 8, w, 14)

  if (locked) {
    pxRect(ctx, x, y + 18, w, h - 18, '#3f3832')
    ctx.strokeStyle = '#78716c'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 4])
    ctx.strokeRect(x + 2, y + 20, w - 4, h - 22)
    ctx.setLineDash([])
    ctx.fillStyle = '#d6d3d1'
    ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${def.shortName} (미건설)`, x + w / 2, y + h / 2 + 6)
    ctx.fillStyle = '#facc15'
    ctx.font = '10px "Noto Sans KR", sans-serif'
    ctx.fillText(`타운홀 Lv.${def.unlockTownHallLevel}`, x + w / 2, y + h / 2 + 21)
    return
  }

  pxRect(ctx, x - 2, y + h - 12, w + 4, 12, '#57534e')
  pxRect(ctx, x, y + h - 10, w, 8, '#78716c')

  const wallTop = y + Math.floor(h * 0.36)
  const wallH = h - Math.floor(h * 0.36) - 8
  pxRect(ctx, x + 4, wallTop, w - 8, wallH, wallColor)

  pxRect(ctx, x + 4, wallTop, 5, wallH, '#4a3222')
  pxRect(ctx, x + w - 9, wallTop, 5, wallH, '#4a3222')
  pxRect(ctx, x + 4, wallTop, w - 8, 4, '#4a3222')

  const roofH = Math.floor(h * 0.42)
  pxRect(ctx, x - 4, y + roofH - 8, w + 8, 12, '#292524')
  pxRect(ctx, x - 2, y + roofH - 12, w + 4, 14, roofColor)
  pxRect(ctx, x + 6, y + roofH - 22, w - 12, 12, roofColor)
  pxRect(ctx, x + 16, y + roofH - 30, w - 32, 10, roofColor)
  pxRect(ctx, x + 18, y + roofH - 30, w - 36, 3, accentColor)

  const doorW = 18
  const doorH = 22
  const doorX = x + Math.floor(w / 2 - doorW / 2)
  const doorY = y + h - doorH - 8
  pxRect(ctx, doorX - 2, doorY - 2, doorW + 4, doorH + 2, '#3b2416')
  pxRect(ctx, doorX, doorY, doorW, doorH, occupiedCount > 0 ? '#f59e0b' : '#6b4226')

  const winColor = isNight || occupiedCount > 0 ? '#fef08a' : '#38bdf8'
  pxRect(ctx, x + 14, wallTop + 10, 12, 12, '#3b2416')
  pxRect(ctx, x + 16, wallTop + 12, 8, 8, winColor)
  pxRect(ctx, x + w - 26, wallTop + 10, 12, 12, '#3b2416')
  pxRect(ctx, x + w - 24, wallTop + 12, 8, 8, winColor)

  if (isNight) {
    const grad = ctx.createRadialGradient(
      x + w / 2,
      y + h / 2,
      8,
      x + w / 2,
      y + h / 2,
      w * 0.85
    )
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.22)')
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - w * 0.4, y - h * 0.3, w * 1.8, h * 1.6)
  }

  if (bId === 'forge' || bId === 'restaurant' || bId === 'inn') {
    pxRect(ctx, x + w - 20, y - 4, 10, 16, '#57534e')
    const puff = (time * 18) % 24
    ctx.fillStyle = `rgba(226, 232, 240, ${0.55 - (puff / 24) * 0.5})`
    ctx.fillRect(x + w - 18 + Math.sin(time * 3) * 3, y - 8 - puff, 8, 8)
  }

  const cx = x + w / 2
  const cy = y + 14
  pxRect(ctx, cx - 10, cy - 8, 20, 16, '#1c1917')
  pxRect(ctx, cx - 8, cy - 6, 16, 12, accentColor)
  ctx.fillStyle = '#1c1917'
  ctx.font = 'bold 10px "Silkscreen", monospace'
  ctx.textAlign = 'center'
  const iconChar: Record<BuildingId, string> = {
    town_hall: 'W',
    infirmary: '+',
    restaurant: 'F',
    tavern: 'B',
    inn: 'Z',
    trading_post: '$',
    forge: 'A',
    anvil: '^',
    academy: 'S',
    training: 'T',
    sanctuary: '*',
    dungeon_gate: 'D',
    colosseum: 'C',
  }
  ctx.fillText(iconChar[bId], cx, cy + 4)

  const plateW = Math.max(76, def.shortName.length * 13 + 32)
  pxRect(ctx, cx - plateW / 2, y + h + 2, plateW, 18, 'rgba(20, 16, 13, 0.88)')
  ctx.strokeStyle = '#785a3a'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - plateW / 2 + 0.5, y + h + 2.5, plateW - 1, 17)

  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
  ctx.fillText(`${def.shortName} Lv.${level}`, cx, y + h + 15)

  if (occupiedCount > 0) {
    for (let i = 0; i < Math.min(4, occupiedCount); i++) {
      pxRect(ctx, x + 8 + i * 9, y - 6, 6, 6, '#4ade80')
    }
  }
}

function drawPixelHunter(
  ctx: CanvasRenderingContext2D,
  h: Hunter,
  isSelected: boolean,
  timeSec: number
) {
  const cls = HUNTER_CLASSES[h.hunterClass] ?? HUNTER_CLASSES.berserker
  const rankMeta = HUNTER_RANK_META[h.rank]
  const bob = h.aiState === 'dead' ? 0 : Math.sin(h.animPhase) * 2
  const x = Math.round(h.x)
  const y = Math.round(h.y)
  const dir = h.facing === 'right' ? 1 : -1

  // Reincarnation / Paragon Aura underneath hunter!
  if (h.aiState !== 'dead' && (h.reincarnations >= 10 || h.advancementTier >= 4)) {
    const pulse = 0.65 + Math.sin(timeSec * 4) * 0.25
    ctx.strokeStyle =
      h.reincarnations >= 20
        ? `rgba(244, 63, 94, ${pulse})`
        : h.advancementTier >= 4
          ? `rgba(56, 189, 248, ${pulse})`
          : `rgba(250, 204, 21, ${pulse})`
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(x, y + 6, 17, 8, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  if (isSelected) {
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(x, y + 6, 20, 10, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(0,0,0,0.38)'
  ctx.fillRect(x - 10, y + 4, 20, 6)

  if (h.aiState === 'dead') {
    pxRect(ctx, x - 7, y - 10, 14, 16, '#78716c')
    pxRect(ctx, x - 5, y - 12, 10, 4, '#a8a29e')
    pxRect(ctx, x - 1, y - 7, 2, 8, '#292524')
    pxRect(ctx, x - 4, y - 5, 8, 2, '#292524')
    ctx.fillStyle = '#fca5a5'
    ctx.font = 'bold 10px "Noto Sans KR", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`부활 ${Math.ceil(h.reviveTimer)}s`, x, y - 16)
    return
  }

  // Legs
  const legSwing = Math.sin(h.animPhase) * 2
  pxRect(ctx, x - 5, y - 2 + legSwing * 0.5, 4, 8, '#292524')
  pxRect(ctx, x + 1, y - 2 - legSwing * 0.5, 4, 8, '#292524')

  // Body armor
  pxRect(ctx, x - 7, y - 14 + bob, 14, 13, cls.color)
  pxRect(ctx, x - 5, y - 12 + bob, 10, 9, cls.accentColor)
  if (h.advancementTier >= 2) {
    pxRect(ctx, x - 8 * dir, y - 13 + bob, 3, 12, h.advancementTier >= 4 ? '#38bdf8' : '#facc15')
  }

  // Head & Class Headgear
  pxRect(ctx, x - 6, y - 25 + bob, 12, 11, h.skinColor)
  if (h.hunterClass === 'sorcerer') {
    pxRect(ctx, x - 9, y - 27 + bob, 18, 4, '#1d4ed8')
    pxRect(ctx, x - 6, y - 34 + bob, 12, 7, '#2563eb')
    pxRect(ctx, x - 2, y - 38 + bob, 5, 4, '#60a5fa')
  } else if (h.hunterClass === 'paladin') {
    pxRect(ctx, x - 7, y - 28 + bob, 14, 6, '#facc15')
    pxRect(ctx, x - 2, y - 32 + bob, 4, 4, '#fef08a')
  } else if (h.hunterClass === 'ranger') {
    pxRect(ctx, x - 7, y - 28 + bob, 14, 6, '#15803d')
    pxRect(ctx, x - 5, y - 30 + bob, 10, 3, '#22c55e')
  } else if (h.hunterClass === 'dark_knight') {
    // Dark obsidian horned helm + glowing violet visor
    pxRect(ctx, x - 7, y - 28 + bob, 14, 8, '#1e1b4b')
    pxRect(ctx, x - 9, y - 32 + bob, 3, 6, '#a78bfa')
    pxRect(ctx, x + 6, y - 32 + bob, 3, 6, '#a78bfa')
    pxRect(ctx, x - 4, y - 22 + bob, 8, 2, '#c084fc')
  } else if (h.hunterClass === 'gunner') {
    // Wide-brim gunslinger hat + goggles
    pxRect(ctx, x - 10, y - 27 + bob, 20, 3, '#292524')
    pxRect(ctx, x - 6, y - 32 + bob, 12, 5, '#0f766e')
    pxRect(ctx, x - 5, y - 28 + bob, 10, 2, '#facc15')
  } else {
    pxRect(ctx, x - 7, y - 28 + bob, 14, 5, h.hairColor)
    pxRect(ctx, x - 9, y - 31 + bob, 3, 4, '#e7e5e4')
    pxRect(ctx, x + 6, y - 31 + bob, 3, 4, '#e7e5e4')
  }

  if (h.hunterClass !== 'dark_knight') {
    const eyeX = dir > 0 ? x + 1 : x - 4
    pxRect(ctx, eyeX, y - 20 + bob, 2, 2, '#1c1917')
  }

  // Weapon (including Dark Knight Spear & Gunner 3 Gun Types!)
  const swingOffset = h.attackSwingTimer > 0 ? dir * 8 : 0
  const wx = x + dir * 9 + swingOffset
  const wy = y - 14 + bob
  if (h.hunterClass === 'berserker') {
    pxRect(ctx, wx - 2, wy - 10, 5, 18, '#e2e8f0')
    pxRect(ctx, wx - 4, wy + 2, 9, 3, '#f59e0b')
  } else if (h.hunterClass === 'paladin') {
    pxRect(ctx, wx - 1, wy - 6, 3, 14, '#78350f')
    pxRect(ctx, wx - 4, wy - 10, 9, 6, '#fbbf24')
    pxRect(ctx, x - dir * 9 - 3, wy - 2, 6, 10, '#facc15')
  } else if (h.hunterClass === 'ranger') {
    pxRect(ctx, wx - 1, wy - 8, 3, 16, '#a16207')
    pxRect(ctx, wx + dir * 2, wy - 6, 1, 12, '#e7e5e4')
  } else if (h.hunterClass === 'dark_knight') {
    // Long shadow spear/lance
    pxRect(ctx, wx - 1, wy - 14, 3, 26, '#312e81')
    pxRect(ctx, wx - 3, wy - 18, 7, 6, '#c084fc')
  } else if (h.hunterClass === 'gunner') {
    const branch = h.advancementTier >= 2 ? h.advancementBranch : 'A'
    if (branch === 'B') {
      // Sniper Rifle (long sleek barrel + red scope)
      pxRect(ctx, x + dir * 4, wy + 1, dir * 18, 3, '#334155')
      pxRect(ctx, x + dir * 8, wy - 2, dir * 6, 2, '#ef4444')
    } else if (branch === 'C') {
      // Heavy Cannon / Launcher on shoulder
      pxRect(ctx, x - dir * 2, wy - 5, dir * 16, 7, '#44403c')
      pxRect(ctx, x + dir * 11, wy - 6, 4, 9, '#f97316')
    } else {
      // Dual Pistols (both hands!)
      pxRect(ctx, x + dir * 7, wy + 1, dir * 7, 3, '#e2e8f0')
      pxRect(ctx, x + dir * 7, wy + 3, 2, 4, '#78350f')
      pxRect(ctx, x - dir * 11, wy + 2, dir * 6, 3, '#cbd5e1')
    }
  } else {
    pxRect(ctx, wx - 1, wy - 10, 3, 18, '#78350f')
    pxRect(ctx, wx - 3, wy - 14, 7, 6, '#38bdf8')
  }

  // HP Bar
  const hpRatio = Math.max(0, Math.min(1, h.hp / Math.max(1, h.maxHp)))
  pxRect(ctx, x - 14, y - 41, 28, 4, '#1c1917')
  pxRect(ctx, x - 13, y - 40, Math.round(26 * hpRatio), 2, hpRatio > 0.35 ? '#4ade80' : '#ef4444')

  ctx.font = 'bold 10px "Noto Sans KR", sans-serif'
  ctx.textAlign = 'center'
  const label =
    h.reincarnations > 0
      ? `${h.name} ${h.reincarnations}환 Lv.${h.level}`
      : `${h.name} Lv.${h.level}`
  ctx.fillStyle = 'rgba(0,0,0,0.75)'
  ctx.fillText(label, x + 1, y - 45)
  ctx.fillStyle = rankMeta.color
  ctx.fillText(label, x, y - 46)

  let bubble: string | null = null
  if (h.aiState === 'using_building' || h.aiState === 'moving_to_building') {
    if (h.targetBuilding === 'infirmary') bubble = '❤️'
    else if (h.targetBuilding === 'restaurant') bubble = '🍖'
    else if (h.targetBuilding === 'tavern') bubble = '🍺'
    else if (h.targetBuilding === 'inn') bubble = '💤'
    else if (h.targetBuilding === 'trading_post') bubble = '💰'
  } else if (h.aiState === 'boss_raid') {
    bubble = '🔥'
  }
  if (bubble) {
    ctx.font = '12px sans-serif'
    ctx.fillText(bubble, x + 16, y - 30)
  }
}

function drawPixelMonster(ctx: CanvasRenderingContext2D, m: MonsterEntity) {
  const x = Math.round(m.x)
  const y = Math.round(m.y)
  const s = m.size
  const bob = Math.sin(m.animPhase) * 2
  const fill = m.hitFlash > 0 ? '#ffffff' : m.color
  const acc = m.hitFlash > 0 ? '#fef08a' : m.accentColor

  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(x - 12 * s, y + 4 * s, 24 * s, 7 * s)

  if (m.isElite) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(x, y + 5, 22, 10, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  if (m.spriteType === 'slime') {
    pxRect(ctx, x - 11 * s, y - 10 * s + bob, 22 * s, 14 * s, fill)
    pxRect(ctx, x - 8 * s, y - 14 * s + bob, 16 * s, 6 * s, acc)
    pxRect(ctx, x - 5 * s, y - 8 * s + bob, 3 * s, 3 * s, '#1c1917')
    pxRect(ctx, x + 2 * s, y - 8 * s + bob, 3 * s, 3 * s, '#1c1917')
  } else if (m.isBoss) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(x, y + 6, 36, 16, 0, 0, Math.PI * 2)
    ctx.stroke()

    pxRect(ctx, x - 18 * s, y - 28 * s + bob, 36 * s, 30 * s, fill)
    pxRect(ctx, x - 24 * s, y - 34 * s + bob, 9 * s, 14 * s, acc)
    pxRect(ctx, x + 15 * s, y - 34 * s + bob, 9 * s, 14 * s, acc)
    pxRect(ctx, x - 9 * s, y - 21 * s + bob, 5 * s, 4 * s, '#fde047')
    pxRect(ctx, x + 4 * s, y - 21 * s + bob, 5 * s, 4 * s, '#fde047')
    pxRect(ctx, x + 16 * s, y - 22 * s + bob, 7 * s, 26 * s, '#d6d3d1')
  } else if (m.spriteType === 'golem' || m.spriteType === 'orc') {
    pxRect(ctx, x - 12 * s, y - 22 * s + bob, 24 * s, 24 * s, fill)
    pxRect(ctx, x - 9 * s, y - 26 * s + bob, 18 * s, 8 * s, acc)
    pxRect(ctx, x - 6 * s, y - 18 * s + bob, 3 * s, 3 * s, '#ef4444')
    pxRect(ctx, x + 3 * s, y - 18 * s + bob, 3 * s, 3 * s, '#ef4444')
  } else if (m.spriteType === 'wolf') {
    pxRect(ctx, x - 13 * s, y - 12 * s + bob, 26 * s, 12 * s, fill)
    pxRect(ctx, x + 8 * s, y - 18 * s + bob, 8 * s, 8 * s, acc)
    pxRect(ctx, x + 11 * s, y - 16 * s + bob, 2 * s, 2 * s, '#ef4444')
  } else {
    pxRect(ctx, x - 8 * s, y - 18 * s + bob, 16 * s, 18 * s, fill)
    pxRect(ctx, x - 6 * s, y - 25 * s + bob, 12 * s, 9 * s, acc)
    pxRect(ctx, x - 4 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
    pxRect(ctx, x + 2 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
  }

  const barW = m.isBoss ? 76 : m.isElite ? 38 : 28
  const barY = m.isBoss ? y - 38 * s - 12 : y - 28 * s - 6
  const ratio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)))
  pxRect(ctx, x - barW / 2, barY, barW, m.isBoss ? 7 : 4, '#1c1917')
  pxRect(
    ctx,
    x - barW / 2 + 1,
    barY + 1,
    Math.round((barW - 2) * ratio),
    m.isBoss ? 5 : 2,
    m.isBoss ? '#ef4444' : m.isElite ? '#facc15' : '#f97316'
  )

  if (m.isBoss) {
    ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fef08a'
    ctx.fillText(m.name, x, barY - 6)
  }
}

export const WorldCanvas: React.FC<WorldCanvasProps> = ({
  stateRef,
  selectedHunterId,
  cameraFocusTarget,
  onSelectBuilding,
  onSelectHunter,
  onClickWaitingGate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraRef = useRef({ x: 1060, y: 745, zoom: 0.82 })
  const dragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
  })
  const keysRef = useRef<Record<string, boolean>>({})

  useEffect(() => {
    if (cameraFocusTarget) {
      cameraRef.current.x = cameraFocusTarget.x
      cameraRef.current.y = cameraFocusTarget.y
    }
  }, [cameraFocusTarget])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      keysRef.current[e.key.toLowerCase()] = true
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  useEffect(() => {
    let rafId = 0
    const render = (nowMs: number) => {
      const canvas = canvasRef.current
      if (!canvas) {
        rafId = requestAnimationFrame(render)
        return
      }
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.round(rect.width * dpr)
        canvas.height = Math.round(rect.height * dpr)
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.imageSmoothingEnabled = false

      const panSpeed = 9 / cameraRef.current.zoom
      if (keysRef.current['w'] || keysRef.current['arrowup']) cameraRef.current.y -= panSpeed
      if (keysRef.current['s'] || keysRef.current['arrowdown']) cameraRef.current.y += panSpeed
      if (keysRef.current['a'] || keysRef.current['arrowleft']) cameraRef.current.x -= panSpeed
      if (keysRef.current['d'] || keysRef.current['arrowright']) cameraRef.current.x += panSpeed

      cameraRef.current.x = Math.max(180, Math.min(WORLD_WIDTH - 180, cameraRef.current.x))
      cameraRef.current.y = Math.max(140, Math.min(WORLD_HEIGHT - 140, cameraRef.current.y))

      const cam = cameraRef.current
      const vw = rect.width
      const vh = rect.height
      const state = stateRef.current
      const timeSec = nowMs * 0.001

      ctx.fillStyle = '#1d251b'
      ctx.fillRect(0, 0, vw, vh)

      ctx.save()
      ctx.translate(vw / 2, vh / 2)
      ctx.scale(cam.zoom, cam.zoom)
      ctx.translate(-cam.x, -cam.y)

      // 1. Base grassland
      pxRect(ctx, 0, 0, WORLD_WIDTH, WORLD_HEIGHT, '#283623')
      ctx.fillStyle = '#2d3d28'
      for (let gx = 0; gx < WORLD_WIDTH; gx += 64) {
        for (let gy = 0; gy < WORLD_HEIGHT; gy += 64) {
          if (((gx / 64 + gy / 64) & 1) === 0) ctx.fillRect(gx, gy, 64, 64)
        }
      }

      // 2. Dirt roads connecting Town to all 5 Zones & Boss Arena
      ctx.fillStyle = '#6b533b'
      ctx.fillRect(420, 680, 1740, 48) // East-West highway all the way to Zone 5!
      ctx.fillRect(1034, 240, 52, 920) // North-South main road
      ctx.fillRect(420, 940, 160, 42) // SW branch to Zone 3
      ctx.fillRect(500, 710, 42, 260)
      ctx.fillRect(1560, 940, 120, 42) // SE branch to Zone 4
      ctx.fillRect(1580, 710, 42, 260)

      // 3. All 5 Hunting Zones (Zones 4 & 5 show locked seal before Torment!)
      const diff = DIFFICULTIES[state.difficultyIndex] ?? DIFFICULTIES[0]
      for (const z of HUNTING_ZONE_LIST) {
        const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
        pxRect(ctx, z.x, z.y, z.w, z.h, unlocked ? z.groundColor : '#1f1c1c')
        ctx.strokeStyle = unlocked ? z.borderColor : '#57534e'
        ctx.lineWidth = unlocked ? 4 : 2
        if (!unlocked) ctx.setLineDash([8, 6])
        ctx.strokeRect(z.x, z.y, z.w, z.h)
        ctx.setLineDash([])

        pxRect(ctx, z.x + 10, z.y + 10, z.w - 20, 26, 'rgba(15, 12, 10, 0.86)')
        ctx.fillStyle = unlocked ? diff.color : '#a8a29e'
        ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
        ctx.textAlign = 'left'
        ctx.fillText(
          unlocked ? `${z.name} [${z.specialtyTag}]` : `🔒 ${z.name} (고행 해금)`,
          z.x + 18,
          z.y + 27
        )

        if (!unlocked) {
          ctx.fillStyle = '#a8a29e'
          ctx.font = 'bold 13px "Noto Sans KR", sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText('고행(Torment) 난이도 진입 시 개방', z.x + z.w / 2, z.y + z.h / 2)
          ctx.fillStyle = '#fde68a'
          ctx.font = '11px "Noto Sans KR", sans-serif'
          ctx.fillText(z.specialtyTag, z.x + z.w / 2, z.y + z.h / 2 + 20)
        }
      }

      // 4. Boss Arena (North)
      pxRect(ctx, BOSS_ARENA.x, BOSS_ARENA.y, BOSS_ARENA.w, BOSS_ARENA.h, '#311a1e')
      ctx.strokeStyle = state.bossRaidActive ? '#ef4444' : '#7f1d1d'
      ctx.lineWidth = state.bossRaidActive ? 5 : 3
      ctx.strokeRect(BOSS_ARENA.x, BOSS_ARENA.y, BOSS_ARENA.w, BOSS_ARENA.h)
      ctx.strokeStyle = state.bossRaidActive ? '#f97316' : '#57282c'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(BOSS_ARENA.spawnX, BOSS_ARENA.spawnY, 85, 42, 0, 0, Math.PI * 2)
      ctx.stroke()

      pxRect(ctx, BOSS_ARENA.spawnX - 150, BOSS_ARENA.y - 26, 300, 22, 'rgba(28, 12, 14, 0.9)')
      ctx.strokeStyle = state.bossRaidActive ? '#f87171' : '#7f1d1d'
      ctx.lineWidth = 1.5
      ctx.strokeRect(BOSS_ARENA.spawnX - 150, BOSS_ARENA.y - 26, 300, 22)
      ctx.fillStyle = '#fca5a5'
      ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        state.bossRaidActive ? '🔥 필드 보스 레이드 진행 중! 🔥' : `마왕군 보스 제단 · ${diff.boss.name}`,
        BOSS_ARENA.spawnX,
        BOSS_ARENA.y - 11
      )

      // 5. Town Plaza
      pxRect(ctx, TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h, '#52473b')
      ctx.fillStyle = '#5e5245'
      for (let cx = TOWN_BOUNDS.x + 12; cx < TOWN_BOUNDS.x + TOWN_BOUNDS.w - 12; cx += 32) {
        for (let cy = TOWN_BOUNDS.y + 12; cy < TOWN_BOUNDS.y + TOWN_BOUNDS.h - 12; cy += 32) {
          if (((cx + cy) & 32) === 0) ctx.fillRect(cx, cy, 26, 26)
        }
      }
      ctx.strokeStyle = '#3b281c'
      ctx.lineWidth = 8
      ctx.strokeRect(TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h)
      ctx.strokeStyle = '#855c3c'
      ctx.lineWidth = 3
      ctx.strokeRect(TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h)

      // Waiting Gate
      pxRect(ctx, WAITING_GATE_POS.x - 110, WAITING_GATE_POS.y - 26, 220, 62, '#493c31')
      ctx.strokeStyle = '#d97706'
      ctx.lineWidth = 2
      ctx.strokeRect(WAITING_GATE_POS.x - 110, WAITING_GATE_POS.y - 26, 220, 62)
      ctx.fillStyle = '#fde68a'
      ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        `헌터 대기소 (${state.waitingHunters.length}명 대기중 · 클릭하여 영입)`,
        WAITING_GATE_POS.x,
        WAITING_GATE_POS.y + 28
      )

      state.waitingHunters.slice(0, 5).forEach((w, idx) => {
        const wx = WAITING_GATE_POS.x - 68 + idx * 34
        const wy = WAITING_GATE_POS.y + 4
        const cls = HUNTER_CLASSES[w.hunter.hunterClass] ?? HUNTER_CLASSES.berserker
        pxRect(ctx, wx - 5, wy - 12, 10, 12, cls.color)
        pxRect(ctx, wx - 4, wy - 20, 8, 8, w.hunter.skinColor)
        pxRect(ctx, wx - 5, wy - 22, 10, 3, HUNTER_RANK_META[w.hunter.rank].color)
      })

      for (const tree of WORLD_PROPS) drawPixelTree(ctx, tree)

      const nightFactor = Math.max(0, Math.sin(state.dayTime * Math.PI * 2 - Math.PI * 0.5) * -1)
      const isNight = nightFactor > 0.35

      for (const b of BUILDING_LIST) {
        const bs = state.buildings[b.id]
        drawBuilding(ctx, b.id, bs.level, bs.occupiedBy.length, timeSec, isNight)
      }

      const renderables: { y: number; draw: () => void }[] = []
      for (const m of state.monsters) {
        renderables.push({ y: m.y, draw: () => drawPixelMonster(ctx, m) })
      }
      for (const h of state.hunters) {
        renderables.push({
          y: h.y,
          draw: () => drawPixelHunter(ctx, h, h.id === selectedHunterId, timeSec),
        })
      }
      renderables.sort((a, b) => a.y - b.y)
      for (const r of renderables) r.draw()

      // 10. Projectiles & Gun/Spear/Magic VFX
      for (const p of state.projectiles) {
        const t = 1 - p.life / p.maxLife
        const cx = p.x + (p.targetX - p.x) * t
        const cy = p.y + (p.targetY - p.y) * t
        if (p.kind === 'slash') {
          ctx.strokeStyle = p.color
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.arc(p.targetX, p.targetY - 10, (p.radius ?? 26) * (0.5 + t * 0.6), -0.9, 1.4)
          ctx.stroke()
        } else if (p.kind === 'sniper') {
          ctx.strokeStyle = `rgba(239, 68, 68, ${1 - t * 0.85})`
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(p.x, p.y - 12)
          ctx.lineTo(p.targetX, p.targetY - 10)
          ctx.stroke()
          pxRect(ctx, p.targetX - 4, p.targetY - 14, 8, 8, '#fef08a')
        } else if (p.kind === 'shadow_spear') {
          ctx.strokeStyle = `rgba(192, 132, 252, ${1 - t * 0.7})`
          ctx.lineWidth = 3.5
          ctx.beginPath()
          ctx.moveTo(cx - (p.targetX - p.x) * 0.16, cy - (p.targetY - p.y) * 0.16 - 10)
          ctx.lineTo(cx, cy - 10)
          ctx.stroke()
        } else if (p.kind === 'bullet') {
          pxRect(ctx, cx - 3, cy - 11, 6, 3, '#fde047')
        } else if (p.kind === 'cannon') {
          if (t < 0.55) {
            pxRect(ctx, cx - 4, cy - 12, 8, 8, '#f97316')
          } else {
            const rad = (p.radius ?? 68) * ((t - 0.5) * 2)
            ctx.fillStyle = `rgba(249, 115, 22, ${0.42 * (1 - t)})`
            ctx.beginPath()
            ctx.arc(p.targetX, p.targetY, Math.max(8, rad), 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#fde047'
            ctx.lineWidth = 2
            ctx.stroke()
          }
        } else if (p.kind === 'meteor' || p.kind === 'blizzard' || p.kind === 'holy') {
          const rad = (p.radius ?? 70) * (0.35 + t * 0.75)
          ctx.fillStyle =
            p.kind === 'meteor'
              ? `rgba(249, 115, 22, ${0.42 * (1 - t)})`
              : p.kind === 'blizzard'
                ? `rgba(56, 189, 248, ${0.38 * (1 - t)})`
                : `rgba(250, 204, 21, ${0.4 * (1 - t)})`
          ctx.beginPath()
          ctx.arc(p.targetX, p.targetY, rad, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = p.color
          ctx.lineWidth = 2
          ctx.stroke()
        } else if (p.kind === 'arrow') {
          pxRect(ctx, cx - 4, cy - 10, 8, 3, '#fef08a')
        } else {
          pxRect(ctx, cx - 5, cy - 12, 10, 10, '#f97316')
          pxRect(ctx, cx - 3, cy - 10, 6, 6, '#fef08a')
        }
      }

      // 11. Floating Combat Numbers
      for (const ft of state.floatingTexts) {
        const alpha = Math.min(1, ft.life / (ft.maxLife * 0.45))
        ctx.globalAlpha = alpha
        const sizePx = Math.round(12 * (ft.scale ?? 1))
        ctx.font = `900 ${sizePx}px "Noto Sans KR", monospace`
        ctx.textAlign = 'center'
        ctx.fillStyle = '#0c0a09'
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1)
        ctx.fillStyle = ft.color
        ctx.fillText(ft.text, ft.x, ft.y)
        ctx.globalAlpha = 1
      }

      ctx.restore()

      if (nightFactor > 0.05) {
        ctx.fillStyle = `rgba(12, 22, 48, ${nightFactor * 0.28})`
        ctx.fillRect(0, 0, vw, vh)
      }

      // 13. Minimap showing Town + Boss Arena + all 5 Hunting Zones
      const mmW = 180
      const mmH = 108
      const mmX = vw - mmW - 14
      const mmY = 74
      ctx.fillStyle = 'rgba(18, 14, 11, 0.88)'
      ctx.fillRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4)
      ctx.strokeStyle = '#92704b'
      ctx.lineWidth = 2
      ctx.strokeRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4)

      const sx = mmW / WORLD_WIDTH
      const sy = mmH / WORLD_HEIGHT
      ctx.fillStyle = '#786653'
      ctx.fillRect(
        mmX + TOWN_BOUNDS.x * sx,
        mmY + TOWN_BOUNDS.y * sy,
        TOWN_BOUNDS.w * sx,
        TOWN_BOUNDS.h * sy
      )
      for (const z of HUNTING_ZONE_LIST) {
        const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
        ctx.fillStyle = unlocked ? z.borderColor : '#3f3f46'
        ctx.fillRect(mmX + z.x * sx, mmY + z.y * sy, z.w * sx, z.h * sy)
      }
      ctx.fillStyle = state.bossRaidActive ? '#ef4444' : '#7f1d1d'
      ctx.fillRect(
        mmX + BOSS_ARENA.x * sx,
        mmY + BOSS_ARENA.y * sy,
        BOSS_ARENA.w * sx,
        BOSS_ARENA.h * sy
      )
      for (const m of state.monsters) {
        const dot = m.isBoss ? 5 : 2
        ctx.fillStyle = m.isBoss ? '#ef4444' : m.isElite ? '#facc15' : '#fb923c'
        ctx.fillRect(mmX + m.x * sx - dot / 2, mmY + m.y * sy - dot / 2, dot, dot)
      }
      ctx.fillStyle = '#4ade80'
      for (const h of state.hunters) {
        ctx.fillRect(mmX + h.x * sx - 1.5, mmY + h.y * sy - 1.5, 3, 3)
      }
      const vpW = (vw / cam.zoom) * sx
      const vpH = (vh / cam.zoom) * sy
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 1.2
      ctx.strokeRect(
        mmX + cam.x * sx - vpW / 2,
        mmY + cam.y * sy - vpH / 2,
        vpW,
        vpH
      )

      ctx.restore()
      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [stateRef, selectedHunterId])

  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return { wx: 1060, wy: 745, lx: 0, ly: 0, rect: { width: 1, height: 1 } }
    const rect = canvas.getBoundingClientRect()
    const lx = clientX - rect.left
    const ly = clientY - rect.top
    const cam = cameraRef.current
    const wx = (lx - rect.width / 2) / cam.zoom + cam.x
    const wy = (ly - rect.height / 2) / cam.zoom + cam.y
    return { wx, wy, lx, ly, rect }
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { lx, ly, rect } = screenToWorld(e.clientX, e.clientY)
    const mmW = 180
    const mmH = 108
    const mmX = rect.width - mmW - 14
    const mmY = 74
    if (lx >= mmX && lx <= mmX + mmW && ly >= mmY && ly <= mmY + mmH) {
      cameraRef.current.x = ((lx - mmX) / mmW) * WORLD_WIDTH
      cameraRef.current.y = ((ly - mmY) / mmH) * WORLD_HEIGHT
      return
    }

    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camStartX: cameraRef.current.x,
      camStartY: cameraRef.current.y,
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true
    cameraRef.current.x = dragRef.current.camStartX - dx / cameraRef.current.zoom
    cameraRef.current.y = dragRef.current.camStartY - dy / cameraRef.current.zoom
  }

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved
    dragRef.current.dragging = false
    if (wasMoved) return

    const { wx, wy } = screenToWorld(e.clientX, e.clientY)
    const state = stateRef.current

    for (const h of state.hunters) {
      if (Math.hypot(h.x - wx, h.y - 12 - wy) <= 24) {
        onSelectHunter(h.id)
        return
      }
    }

    if (
      wx >= WAITING_GATE_POS.x - 110 &&
      wx <= WAITING_GATE_POS.x + 110 &&
      wy >= WAITING_GATE_POS.y - 26 &&
      wy <= WAITING_GATE_POS.y + 36
    ) {
      onClickWaitingGate()
      return
    }

    for (const b of BUILDING_LIST) {
      if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h + 18) {
        onSelectBuilding(b.id)
        return
      }
    }
  }

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.08 : 0.08
    cameraRef.current.zoom = Math.max(0.45, Math.min(1.55, cameraRef.current.zoom + delta))
  }

  return (
    <canvas
      ref={canvasRef}
      id="world-canvas"
      className="world-canvas"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        dragRef.current.dragging = false
      }}
      onWheel={handleWheel}
    />
  )
}
