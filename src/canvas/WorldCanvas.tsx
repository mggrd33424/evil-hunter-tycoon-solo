import React, { useEffect, useRef } from 'react'
import { DIFFICULTIES } from '../data/combat'
import { HUNTER_CLASSES, HUNTER_RANK_META } from '../data/hunters'
import {
  BOSS_ARENA,
  BUILDINGS,
  BUILDING_LIST,
  DEMON_CASTLE_PORTAL,
  HUNTER_WAITING_HALL,
  HUNTING_ZONE_LIST,
  MAX_WAITING_QUEUE,
  SOUTH_GATE_POS,
  TOWN_BOUNDS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  isZoneSpecialtyActive,
  isZoneUnlocked,
} from '../data/world'
import type { BuildingId, GameState, Hunter, MonsterEntity, WaitingHunter } from '../types/game'

interface WorldCanvasProps {
  stateRef: React.MutableRefObject<GameState>
  selectedHunterId: string | null
  cameraFocusTarget: { x: number; y: number; nonce: number } | null
  onSelectBuilding: (id: BuildingId) => void
  onSelectHunter: (id: string) => void
  onClickWaitingGate: () => void
  onClickDemonCastlePortal: () => void
  onClickBossArena: () => void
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
  for (let i = 0; i < 180; i++) {
    const x = 40 + rand() * (WORLD_WIDTH - 80)
    const y = 40 + rand() * (WORLD_HEIGHT - 80)
    // Keep Town & North Hunter Waiting Hall clear
    if (
      x > TOWN_BOUNDS.x - 45 &&
      x < TOWN_BOUNDS.x + TOWN_BOUNDS.w + 45 &&
      y > 10 &&
      y < TOWN_BOUNDS.y + TOWN_BOUNDS.h + 50
    ) {
      continue
    }
    // Keep South Expedition road clear
    if (Math.abs(x - SOUTH_GATE_POS.x) < 60 && y > TOWN_BOUNDS.y + TOWN_BOUNDS.h - 20 && y < 1660) {
      continue
    }
    // Keep Boss Arena clear
    if (
      x > BOSS_ARENA.x - 30 &&
      x < BOSS_ARENA.x + BOSS_ARENA.w + 30 &&
      y > BOSS_ARENA.y - 40 &&
      y < BOSS_ARENA.y + BOSS_ARENA.h + 30
    ) {
      continue
    }
    const inZoneCenter = HUNTING_ZONE_LIST.some(
      (z) => x > z.x - 16 && x < z.x + z.w + 16 && y > z.y - 16 && y < z.y + z.h + 16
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
  const cx = x + w / 2

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)'
  ctx.fillRect(x + 6, y + h - 8, w, 14)

  if (locked) {
    // Ruined wooden scaffolding (matching unbuilt plots in reference screenshot!)
    pxRect(ctx, x + 2, y + 22, w - 4, h - 24, '#443a31')
    ctx.strokeStyle = '#78716c'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 4])
    ctx.strokeRect(x + 4, y + 24, w - 8, h - 28)
    ctx.setLineDash([])
    // Broken timber beams
    pxRect(ctx, x + 10, y + 30, 5, h - 38, '#785a3a')
    pxRect(ctx, x + w - 15, y + 30, 5, h - 38, '#785a3a')
    pxRect(ctx, x + 10, y + 34, w - 20, 4, '#926f47')
    ctx.fillStyle = '#e7e5e4'
    ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`${def.shortName} (미건설)`, cx, y + h / 2 + 8)
    ctx.fillStyle = '#facc15'
    ctx.font = '10px "Noto Sans KR", sans-serif'
    ctx.fillText(`마을회관 Lv.${def.unlockTownHallLevel}`, cx, y + h / 2 + 23)
    return
  }

  const winColor = isNight || occupiedCount > 0 ? '#fef08a' : '#7dd3fc'

  // === BESPOKE AUTHENTIC BUILDING PIXEL ART (modeled after uploaded EHT screenshot) ===
  if (bId === 'sanctuary') {
    // 부활의 성소: Stepped circular stone altar + Stone Angel Statue with golden halo & glowing arch!
    ctx.fillStyle = '#57534e'
    ctx.beginPath()
    ctx.ellipse(cx, y + h - 10, 46, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#78716c'
    ctx.beginPath()
    ctx.ellipse(cx, y + h - 18, 36, 14, 0, 0, Math.PI * 2)
    ctx.fill()
    // Glowing golden resurrection alcove
    const glow = 0.6 + Math.sin(time * 3.5) * 0.3
    ctx.fillStyle = `rgba(250, 204, 21, ${glow * 0.45})`
    ctx.beginPath()
    ctx.arc(cx, y + h - 36, 30, 0, Math.PI * 2)
    ctx.fill()
    pxRect(ctx, cx - 10, y + h - 38, 20, 24, '#292524')
    pxRect(ctx, cx - 7, y + h - 35, 14, 20, '#fef08a')
    // Angel wings (spread stone wings)
    pxRect(ctx, cx - 28, y + 20, 18, 16, '#cbd5e1')
    pxRect(ctx, cx - 24, y + 14, 14, 10, '#e2e8f0')
    pxRect(ctx, cx + 10, y + 20, 18, 16, '#cbd5e1')
    pxRect(ctx, cx + 10, y + 14, 14, 10, '#e2e8f0')
    // Angel robe & head
    pxRect(ctx, cx - 11, y + 24, 22, 32, '#cbd5e1')
    pxRect(ctx, cx - 7, y + 28, 14, 24, '#e2e8f0')
    pxRect(ctx, cx - 7, y + 12, 14, 12, '#f1f5f9')
    // Golden Halo floating above Angel!
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(cx, y + 6, 11, 4, 0, 0, Math.PI * 2)
    ctx.stroke()
  } else if (bId === 'dungeon_gate') {
    // 지하던전 입구: Craggy grey rock cave archway with dark purple portal & skull signpost!
    pxRect(ctx, x + 4, y + h - 10, w - 8, 10, '#57534e')
    // Craggy stone cave boulders forming an arch
    pxRect(ctx, x + 12, y + 24, w - 24, h - 30, '#52525b')
    pxRect(ctx, x + 22, y + 12, w - 44, 18, '#71717a')
    pxRect(ctx, x + 8, y + 36, 18, h - 42, '#3f3f46')
    pxRect(ctx, x + w - 26, y + 36, 18, h - 42, '#3f3f46')
    pxRect(ctx, x + 28, y + 14, 22, 8, '#a1a1aa')
    // Glowing dark-violet dungeon mouth
    const dpulse = 0.65 + Math.sin(time * 3) * 0.25
    pxRect(ctx, cx - 20, y + 34, 40, h - 42, '#1e1b4b')
    ctx.fillStyle = `rgba(192, 132, 252, ${dpulse * 0.65})`
    ctx.beginPath()
    ctx.ellipse(cx, y + 58, 16, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    // Scattered bones & wooden skull warning sign (☠) on left
    pxRect(ctx, x - 2, y + h - 28, 4, 20, '#78350f')
    pxRect(ctx, x - 9, y + h - 36, 18, 14, '#92400e')
    pxRect(ctx, x - 5, y + h - 33, 10, 8, '#f8fafc')
    pxRect(ctx, x - 3, y + h - 31, 2, 2, '#1c1917')
    pxRect(ctx, x + 1, y + h - 31, 2, 2, '#1c1917')
    pxRect(ctx, x + w - 18, y + h - 8, 10, 3, '#e7e5e4')
  } else if (bId === 'colosseum') {
    // 콜로세움: Crenellated stone fortress keep with iron portcullis & HUGE crossed blue swords + golden crown!
    pxRect(ctx, x + 2, y + 26, w - 4, h - 32, '#64748b')
    pxRect(ctx, x + 6, y + 30, w - 12, h - 38, '#94a3b8')
    // Crenellations along fortress parapet
    for (let bx = x + 2; bx < x + w - 8; bx += 18) {
      pxRect(ctx, bx, y + 18, 12, 10, '#cbd5e1')
      pxRect(ctx, bx, y + 18, 12, 3, '#e2e8f0')
    }
    // Iron portcullis arched gate
    pxRect(ctx, cx - 16, y + h - 38, 32, 32, '#27272a')
    for (let gx = cx - 12; gx <= cx + 10; gx += 7) {
      pxRect(ctx, gx, y + h - 36, 3, 28, '#92400e')
    }
    pxRect(ctx, cx - 14, y + h - 24, 28, 3, '#92400e')
    // Iconic Crossed Blue Swords + Golden Crown Crest on roof!
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(cx - 22, y + 22)
    ctx.lineTo(cx + 22, y - 10)
    ctx.moveTo(cx + 22, y + 22)
    ctx.lineTo(cx - 22, y - 10)
    ctx.stroke()
    ctx.strokeStyle = '#e0f2fe'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cx - 20, y + 20)
    ctx.lineTo(cx + 20, y - 8)
    ctx.moveTo(cx + 20, y + 20)
    ctx.lineTo(cx - 20, y - 8)
    ctx.stroke()
    // Golden crown/laurel base
    pxRect(ctx, cx - 16, y + 12, 32, 10, '#eab308')
    pxRect(ctx, cx - 18, y + 6, 8, 8, '#facc15')
    pxRect(ctx, cx - 4, y + 4, 8, 10, '#fde047')
    pxRect(ctx, cx + 10, y + 6, 8, 8, '#facc15')
    pxRect(ctx, cx - 5, y + 14, 10, 6, '#dc2626')
  } else {
    // Standard foundation & timber-stone wall frame
    pxRect(ctx, x - 2, y + h - 10, w + 4, 10, '#57534e')
    pxRect(ctx, x, y + h - 8, w, 6, '#78716c')

    const wallTop = y + Math.floor(h * 0.36)
    const wallH = h - Math.floor(h * 0.36) - 8
    pxRect(ctx, x + 4, wallTop, w - 8, wallH, wallColor)
    // Dark outline & timber framing
    pxRect(ctx, x + 4, wallTop, 5, wallH, '#4a3222')
    pxRect(ctx, x + w - 9, wallTop, 5, wallH, '#4a3222')
    pxRect(ctx, x + 4, wallTop, w - 8, 4, '#4a3222')

    // Roof silhouette
    const roofH = Math.floor(h * 0.4)
    pxRect(ctx, x - 4, y + roofH - 6, w + 8, 10, '#292524')
    pxRect(ctx, x - 2, y + roofH - 11, w + 4, 13, roofColor)
    pxRect(ctx, x + 6, y + roofH - 21, w - 12, 12, roofColor)
    pxRect(ctx, x + 16, y + roofH - 29, w - 32, 10, roofColor)

    // Door & glowing windows
    const doorW = 18
    const doorH = 22
    const doorX = Math.floor(cx - doorW / 2)
    const doorY = y + h - doorH - 8
    pxRect(ctx, doorX - 2, doorY - 2, doorW + 4, doorH + 2, '#3b2416')
    pxRect(ctx, doorX, doorY, doorW, doorH, occupiedCount > 0 ? '#f59e0b' : '#78350f')

    pxRect(ctx, x + 14, wallTop + 12, 12, 12, '#3b2416')
    pxRect(ctx, x + 16, wallTop + 14, 8, 8, winColor)
    pxRect(ctx, x + w - 26, wallTop + 12, 12, 12, '#3b2416')
    pxRect(ctx, x + w - 24, wallTop + 14, 8, 8, winColor)

    // === ICONIC PER-BUILDING LANDMARK DETAILS FROM REFERENCE IMAGE ===
    if (bId === 'town_hall') {
      // 마을회관: Big Round Clock Face on front gable + mint/orange tower!
      pxRect(ctx, cx - 22, y - 8, 44, 34, '#d97706')
      pxRect(ctx, cx - 18, y - 4, 36, 26, '#6ee7b7')
      ctx.fillStyle = '#fefce8'
      ctx.beginPath()
      ctx.arc(cx, y + 10, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#3b2416'
      ctx.lineWidth = 2
      ctx.stroke()
      // Moving clock hands
      ctx.strokeStyle = '#1c1917'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(cx, y + 10)
      ctx.lineTo(cx, y + 3)
      ctx.moveTo(cx, y + 10)
      ctx.lineTo(cx + 6, y + 12)
      ctx.stroke()
    } else if (bId === 'inn') {
      // 여관: 2F wooden balcony + iconic dark blue/purple 'INN' rooftop sign!
      pxRect(ctx, x + 8, wallTop + 18, w - 16, 4, '#78350f')
      for (let rx = x + 12; rx < x + w - 12; rx += 10) {
        pxRect(ctx, rx, wallTop + 10, 3, 10, '#92400e')
      }
      pxRect(ctx, cx - 24, y - 14, 48, 22, '#312e81')
      ctx.strokeStyle = '#fde047'
      ctx.lineWidth = 1.5
      ctx.strokeRect(cx - 23.5, y - 13.5, 47, 21)
      ctx.fillStyle = '#fef08a'
      ctx.font = 'bold 13px "Silkscreen", monospace'
      ctx.textAlign = 'center'
      ctx.fillText('INN', cx, y + 2)
    } else if (bId === 'infirmary') {
      // 치료소: Cobalt-blue roof + Big RED CROSS (+) + side bell tower!
      pxRect(ctx, x - 4, y + 2, 20, 44, '#e2e8f0')
      pxRect(ctx, x - 7, y - 8, 26, 14, '#4f46e5')
      // Big bold red cross on white badge on roof
      pxRect(ctx, cx - 12, y + 2, 24, 22, '#f8fafc')
      pxRect(ctx, cx - 4, y + 5, 8, 16, '#ef4444')
      pxRect(ctx, cx - 9, y + 9, 18, 8, '#ef4444')
    } else if (bId === 'restaurant') {
      // 레스토랑: Rooftop patio awning + iconic GREEN Fork & Knife sign!
      pxRect(ctx, x + 10, wallTop + 2, w - 20, 7, '#b91c1c')
      pxRect(ctx, cx + 8, y - 12, 30, 22, '#15803d')
      ctx.strokeStyle = '#dcfce7'
      ctx.lineWidth = 1.5
      ctx.strokeRect(cx + 8.5, y - 11.5, 29, 21)
      // Fork & knife pixels
      pxRect(ctx, cx + 16, y - 8, 3, 14, '#ffffff')
      pxRect(ctx, cx + 14, y - 8, 7, 4, '#ffffff')
      pxRect(ctx, cx + 26, y - 8, 4, 14, '#ffffff')
    } else if (bId === 'trading_post') {
      // 거래소: Forest-green roof + Golden Balance Scale (⚖) sign on top!
      pxRect(ctx, cx - 2, y - 14, 4, 18, '#facc15')
      pxRect(ctx, cx - 16, y - 10, 32, 3, '#fde047')
      pxRect(ctx, cx - 19, y - 7, 9, 6, '#eab308')
      pxRect(ctx, cx + 10, y - 7, 9, 6, '#eab308')
    } else if (bId === 'tavern') {
      // 주점: Giant wooden oak beer barrel beside entrance + mug sign!
      pxRect(ctx, x - 12, y + h - 32, 16, 22, '#92400e')
      pxRect(ctx, x - 12, y + h - 26, 16, 3, '#57534e')
      pxRect(ctx, x - 12, y + h - 16, 16, 3, '#57534e')
      pxRect(ctx, cx - 10, y - 8, 20, 18, '#451a03')
      pxRect(ctx, cx - 6, y - 4, 10, 11, '#f59e0b')
      pxRect(ctx, cx - 6, y - 6, 10, 4, '#fefce8')
    } else if (bId === 'forge') {
      // 대장간: Smoking chimney + outdoor anvil + red/gold weapon crest!
      pxRect(ctx, x + w - 22, y - 12, 12, 22, '#57534e')
      const puff = (time * 18) % 24
      ctx.fillStyle = `rgba(226, 232, 240, ${0.58 - (puff / 24) * 0.5})`
      ctx.fillRect(x + w - 20 + Math.sin(time * 3) * 3, y - 16 - puff, 9, 9)
      // Outdoor anvil
      pxRect(ctx, x + w - 10, y + h - 20, 16, 8, '#3f3f46')
      pxRect(ctx, x + w - 6, y + h - 12, 8, 6, '#27272a')
      // Weapon emblem sign
      pxRect(ctx, cx - 12, y - 4, 24, 18, '#7f1d1d')
      pxRect(ctx, cx - 7, y + 2, 14, 5, '#fb923c')
      pxRect(ctx, cx - 2, y - 2, 4, 13, '#fef08a')
    } else if (bId === 'anvil') {
      // 강화 제련소: Glowing cyan arcane forge furnace!
      pxRect(ctx, x + 10, y - 10, 12, 20, '#334155')
      const spark = 0.55 + Math.sin(time * 6) * 0.35
      pxRect(ctx, cx - 14, y - 6, 28, 20, '#0f172a')
      pxRect(ctx, cx - 10, y - 2, 20, 12, `rgba(56, 189, 248, ${spark})`)
      pxRect(ctx, cx - 4, y, 8, 8, '#fef08a')
    } else if (bId === 'academy') {
      // 아카데미: Emerald roof + Orange/White shield crest + stone gargoyle pillars!
      pxRect(ctx, cx - 10, y - 6, 20, 20, '#f8fafc')
      pxRect(ctx, cx - 10, y - 6, 10, 10, '#f97316')
      pxRect(ctx, cx, y + 4, 10, 10, '#f97316')
      pxRect(ctx, x - 4, y + h - 26, 8, 18, '#94a3b8')
      pxRect(ctx, x + w - 4, y + h - 26, 8, 18, '#94a3b8')
    } else if (bId === 'training') {
      // 수련장: Upright sword sign + outdoor spear & armor dummy!
      pxRect(ctx, cx - 3, y - 16, 6, 24, '#e2e8f0')
      pxRect(ctx, cx - 10, y + 2, 20, 4, '#f59e0b')
      // Training dummy outside right
      pxRect(ctx, x + w + 2, y + h - 26, 4, 20, '#78350f')
      pxRect(ctx, x + w - 4, y + h - 22, 16, 6, '#94a3b8')
    }
  }

  // Night warm lantern glow
  if (isNight) {
    const grad = ctx.createRadialGradient(cx, y + h / 2, 8, cx, y + h / 2, w * 0.85)
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.2)')
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(x - w * 0.4, y - h * 0.3, w * 1.8, h * 1.6)
  }

  // Crisp Building Nameplate (Original Korean Name)
  const plateW = Math.max(82, def.shortName.length * 12 + 38)
  pxRect(ctx, cx - plateW / 2, y + h + 2, plateW, 18, 'rgba(20, 16, 13, 0.9)')
  ctx.strokeStyle = '#92704b'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - plateW / 2 + 0.5, y + h + 2.5, plateW - 1, 17)

  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
  ctx.textAlign = 'center'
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

  if (m.isBoss) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(x, y + 6, 38, 16, 0, 0, Math.PI * 2)
    ctx.stroke()

    if (m.spriteType === 'boss_beholder') {
      // 자이언트 비홀더: Floating giant purple orb with central glowing eye & eyestalks!
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.arc(x, y - 20 * s + bob, 19 * s, 0, Math.PI * 2)
      ctx.fill()
      // Eyestalks
      for (const ang of [-2.2, -1.5, -0.9, -0.3]) {
        const ex = x + Math.cos(ang) * 26 * s
        const ey = y - 20 * s + Math.sin(ang) * 24 * s + bob
        ctx.strokeStyle = fill
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(x, y - 24 * s + bob)
        ctx.lineTo(ex, ey)
        ctx.stroke()
        pxRect(ctx, ex - 3, ey - 3, 6, 6, acc)
      }
      // Giant central eye
      ctx.fillStyle = '#f8fafc'
      ctx.beginPath()
      ctx.arc(x, y - 20 * s + bob, 9 * s, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = acc
      ctx.beginPath()
      ctx.arc(x, y - 20 * s + bob, 5 * s, 0, Math.PI * 2)
      ctx.fill()
      pxRect(ctx, x - 2 * s, y - 22 * s + bob, 4 * s, 4 * s, '#0f172a')
    } else if (m.spriteType === 'boss_angel') {
      // 가브리엘 / 우리엘: Six-winged radiant Archangel with golden halo & holy spear!
      pxRect(ctx, x - 34 * s, y - 34 * s + bob, 22 * s, 14 * s, acc)
      pxRect(ctx, x + 12 * s, y - 34 * s + bob, 22 * s, 14 * s, acc)
      pxRect(ctx, x - 28 * s, y - 20 * s + bob, 16 * s, 12 * s, '#fef08a')
      pxRect(ctx, x + 12 * s, y - 20 * s + bob, 16 * s, 12 * s, '#fef08a')
      pxRect(ctx, x - 12 * s, y - 28 * s + bob, 24 * s, 28 * s, fill)
      pxRect(ctx, x - 8 * s, y - 38 * s + bob, 16 * s, 12 * s, '#fde68a')
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(x, y - 43 * s + bob, 12 * s, 4 * s, 0, 0, Math.PI * 2)
      ctx.stroke()
      pxRect(ctx, x + 14 * s, y - 36 * s + bob, 4 * s, 38 * s, '#fde047')
    } else if (m.spriteType === 'boss_dragon') {
      // 블랙 드래곤: Huge dark bat-wings, horned head, glowing amber eyes!
      pxRect(ctx, x - 36 * s, y - 32 * s + bob, 20 * s, 18 * s, '#27272a')
      pxRect(ctx, x + 16 * s, y - 32 * s + bob, 20 * s, 18 * s, '#27272a')
      pxRect(ctx, x - 16 * s, y - 28 * s + bob, 32 * s, 30 * s, fill)
      pxRect(ctx, x - 12 * s, y - 40 * s + bob, 24 * s, 14 * s, fill)
      pxRect(ctx, x - 16 * s, y - 46 * s + bob, 6 * s, 10 * s, acc)
      pxRect(ctx, x + 10 * s, y - 46 * s + bob, 6 * s, 10 * s, acc)
      pxRect(ctx, x - 7 * s, y - 35 * s + bob, 4 * s, 3 * s, '#f59e0b')
      pxRect(ctx, x + 3 * s, y - 35 * s + bob, 4 * s, 3 * s, '#f59e0b')
    } else if (m.spriteType === 'boss_baphomet' || m.spriteType === 'boss_balrog') {
      // 바포메트 / 발록: Curved demonic horns, flaming aura & greatsword/staff!
      pxRect(ctx, x - 28 * s, y - 30 * s + bob, 12 * s, 20 * s, acc)
      pxRect(ctx, x + 16 * s, y - 30 * s + bob, 12 * s, 20 * s, acc)
      pxRect(ctx, x - 17 * s, y - 28 * s + bob, 34 * s, 30 * s, fill)
      pxRect(ctx, x - 12 * s, y - 39 * s + bob, 24 * s, 13 * s, fill)
      pxRect(ctx, x - 20 * s, y - 46 * s + bob, 9 * s, 10 * s, '#fef08a')
      pxRect(ctx, x + 11 * s, y - 46 * s + bob, 9 * s, 10 * s, '#fef08a')
      pxRect(ctx, x - 7 * s, y - 34 * s + bob, 4 * s, 4 * s, '#fde047')
      pxRect(ctx, x + 3 * s, y - 34 * s + bob, 4 * s, 4 * s, '#fde047')
      pxRect(ctx, x + 18 * s, y - 34 * s + bob, 6 * s, 34 * s, '#fb923c')
    } else {
      // 타이탄 (Titan) / Giant Colossus
      pxRect(ctx, x - 20 * s, y - 30 * s + bob, 40 * s, 32 * s, fill)
      pxRect(ctx, x - 26 * s, y - 28 * s + bob, 10 * s, 22 * s, acc)
      pxRect(ctx, x + 16 * s, y - 28 * s + bob, 10 * s, 22 * s, acc)
      pxRect(ctx, x - 11 * s, y - 40 * s + bob, 22 * s, 12 * s, '#a8a29e')
      pxRect(ctx, x - 6 * s, y - 36 * s + bob, 12 * s, 4 * s, '#fde047')
    }
  } else if (m.spriteType === 'slime') {
    pxRect(ctx, x - 11 * s, y - 10 * s + bob, 22 * s, 14 * s, fill)
    pxRect(ctx, x - 8 * s, y - 14 * s + bob, 16 * s, 6 * s, acc)
    pxRect(ctx, x - 5 * s, y - 8 * s + bob, 3 * s, 3 * s, '#1c1917')
    pxRect(ctx, x + 2 * s, y - 8 * s + bob, 3 * s, 3 * s, '#1c1917')
  } else if (m.spriteType === 'goblin') {
    // 고블린: Pointy ears & dagger
    pxRect(ctx, x - 7 * s, y - 15 * s + bob, 14 * s, 15 * s, fill)
    pxRect(ctx, x - 11 * s, y - 22 * s + bob, 22 * s, 5 * s, fill)
    pxRect(ctx, x - 6 * s, y - 23 * s + bob, 12 * s, 9 * s, fill)
    pxRect(ctx, x - 4 * s, y - 20 * s + bob, 2 * s, 2 * s, '#fde047')
    pxRect(ctx, x + 2 * s, y - 20 * s + bob, 2 * s, 2 * s, '#fde047')
    pxRect(ctx, x + 7 * s, y - 14 * s + bob, 5 * s, 8 * s, '#d6d3d1')
  } else if (m.spriteType === 'skeleton') {
    // 스켈레톤 / 데스나이트: Ribcage & white skull
    pxRect(ctx, x - 7 * s, y - 17 * s + bob, 14 * s, 17 * s, fill)
    pxRect(ctx, x - 5 * s, y - 14 * s + bob, 10 * s, 2 * s, '#1c1917')
    pxRect(ctx, x - 5 * s, y - 10 * s + bob, 10 * s, 2 * s, '#1c1917')
    pxRect(ctx, x - 6 * s, y - 25 * s + bob, 12 * s, 9 * s, '#f8fafc')
    pxRect(ctx, x - 4 * s, y - 22 * s + bob, 2.5 * s, 2.5 * s, acc)
    pxRect(ctx, x + 1.5 * s, y - 22 * s + bob, 2.5 * s, 2.5 * s, acc)
  } else if (m.spriteType === 'succubus') {
    // 서큐버스 / 푸른 서큐버스: Bat wings & devil horns!
    pxRect(ctx, x - 16 * s, y - 20 * s + bob, 9 * s, 10 * s, fill)
    pxRect(ctx, x + 7 * s, y - 20 * s + bob, 9 * s, 10 * s, fill)
    pxRect(ctx, x - 7 * s, y - 18 * s + bob, 14 * s, 18 * s, fill)
    pxRect(ctx, x - 5 * s, y - 26 * s + bob, 10 * s, 9 * s, '#fde8d8')
    pxRect(ctx, x - 7 * s, y - 30 * s + bob, 3 * s, 5 * s, acc)
    pxRect(ctx, x + 4 * s, y - 30 * s + bob, 3 * s, 5 * s, acc)
    pxRect(ctx, x - 3 * s, y - 23 * s + bob, 2 * s, 2 * s, acc)
    pxRect(ctx, x + 1 * s, y - 23 * s + bob, 2 * s, 2 * s, acc)
  } else if (m.spriteType === 'vampire') {
    // 뱀파이어: High-collared dark cloak & red eyes!
    pxRect(ctx, x - 11 * s, y - 21 * s + bob, 22 * s, 21 * s, fill)
    pxRect(ctx, x - 7 * s, y - 25 * s + bob, 14 * s, 7 * s, acc)
    pxRect(ctx, x - 5 * s, y - 25 * s + bob, 10 * s, 8 * s, '#e2e8f0')
    pxRect(ctx, x - 3 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
    pxRect(ctx, x + 1 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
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
    // Imp / Gargoyle / Zombie / Demon
    pxRect(ctx, x - 8 * s, y - 18 * s + bob, 16 * s, 18 * s, fill)
    pxRect(ctx, x - 6 * s, y - 25 * s + bob, 12 * s, 9 * s, acc)
    pxRect(ctx, x - 4 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
    pxRect(ctx, x + 2 * s, y - 22 * s + bob, 2 * s, 2 * s, '#ef4444')
  }

  const barW = m.isBoss ? 84 : m.isElite ? 38 : 28
  const barY = m.isBoss ? y - 48 * s - 8 : y - 28 * s - 6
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

function drawVisitingHunter(
  ctx: CanvasRenderingContext2D,
  w: WaitingHunter,
  timeSec: number
) {
  const h = w.hunter
  const cls = HUNTER_CLASSES[h.hunterClass] ?? HUNTER_CLASSES.berserker
  const rankMeta = HUNTER_RANK_META[h.rank]
  const isMoving = w.status !== 'waiting'
  const bob = isMoving ? Math.abs(Math.sin(w.animPhase)) * 3.5 : Math.sin(w.animPhase) * 1.1
  const x = Math.round(w.x)
  const y = Math.round(w.y)
  const dir = w.facing === 'right' ? 1 : -1

  // Legendary golden glow under visiting hunter
  if (h.rank === 'legendary' || h.rank === 'ultimate') {
    const pulse = 0.65 + Math.sin(timeSec * 5) * 0.3
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(x, y + 5, 16, 7, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)'
  ctx.beginPath()
  ctx.ellipse(x, y + 5, 10, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()

  const legSwing = isMoving ? Math.sin(w.animPhase * 1.5) * 3.5 : 0
  pxRect(ctx, x - 5, y - 3 + legSwing * 0.5, 4, 7, '#292524')
  pxRect(ctx, x + 1, y - 3 - legSwing * 0.5, 4, 7, '#1c1917')

  // Body & cape
  pxRect(ctx, x - 6, y - 16 - bob, 12, 14, cls.color)
  pxRect(ctx, x - 4, y - 14 - bob, 8, 9, cls.accentColor)

  // Head & hair
  pxRect(ctx, x - 5, y - 25 - bob, 10, 9, h.skinColor)
  pxRect(ctx, x - 6, y - 28 - bob, 12, 5, h.hairColor)
  pxRect(ctx, x - 5, y - 26 - bob, 10, 2, rankMeta.color)
  // Eyes facing walk direction
  pxRect(ctx, x + (dir > 0 ? 1 : -3), y - 22 - bob, 2, 2, '#1c1917')

  // Floating '!' rank speech bubble when waiting at entrance
  if (w.status === 'waiting') {
    const floatY = Math.sin(timeSec * 4 + x * 0.1) * 2
    const bx = x - 14
    const by = y - 50 - bob + floatY
    pxRect(ctx, bx, by, 28, 16, 'rgba(18, 14, 11, 0.92)')
    ctx.strokeStyle = rankMeta.color
    ctx.lineWidth = 1.5
    ctx.strokeRect(bx + 0.5, by + 0.5, 27, 15)
    ctx.fillStyle = rankMeta.color
    ctx.font = 'bold 10px "Noto Sans KR", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(h.rank === 'legendary' ? '★!' : '!', x, by + 12)
  }

  // Name/class tiny tag underneath
  ctx.fillStyle = rankMeta.color
  ctx.font = 'bold 9px "Noto Sans KR", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(rankMeta.label, x, y + 16)
}

export const WorldCanvas: React.FC<WorldCanvasProps> = ({
  stateRef,
  selectedHunterId,
  cameraFocusTarget,
  onSelectBuilding,
  onSelectHunter,
  onClickWaitingGate,
  onClickDemonCastlePortal,
  onClickBossArena,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  // Frame Top Town + North 헌터 대기소 + Boss Arena + upper Hunting Zones on launch!
  const cameraRef = useRef({ x: 1120, y: 460, zoom: 0.72 })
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
      cameraRef.current.y = Math.max(120, Math.min(WORLD_HEIGHT - 140, cameraRef.current.y))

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

      // 2. North Waterfall Pond (left of 헌터 대기소, matching reference screenshot!) & South Expedition Roads
      pxRect(ctx, 500, 12, 390, 148, '#1e3a5f')
      ctx.fillStyle = '#2563eb'
      for (let wy = 24; wy < 140; wy += 24) {
        const shift = Math.sin(timeSec * 2.5 + wy * 0.1) * 8
        ctx.fillRect(540 + shift, wy, 120, 6)
        ctx.fillRect(710 - shift, wy + 8, 110, 5)
      }
      // Animated waterfall cascade into the pond
      pxRect(ctx, 640, 0, 48, 92, '#38bdf8')
      const foam = (timeSec * 45) % 18
      ctx.fillStyle = '#e0f2fe'
      for (let fy = 4; fy < 88; fy += 18) {
        ctx.fillRect(646, fy + foam * 0.6, 36, 5)
      }

      // South Expedition Main Road from Town South Gate down to all 5 Zones & Boss Arena
      ctx.fillStyle = '#6b533b'
      ctx.fillRect(SOUTH_GATE_POS.x - 26, SOUTH_GATE_POS.y - 10, 52, 860) // Main North-South road
      ctx.fillRect(420, 922, 1140, 44) // Crossroad connecting Zone 1, South Gate, Boss Arena & Zone 3
      ctx.fillRect(398, 922, 44, 170) // Branch down to Zone 1
      ctx.fillRect(1768, 1010, 44, 90) // Branch from Boss Arena down to Zone 3
      ctx.fillRect(720, 1540, 800, 44) // Lower crossroad connecting Zone 4 & Zone 5
      ctx.fillRect(700, 1540, 44, 100) // Down to Zone 4
      ctx.fillRect(1498, 1540, 44, 100) // Down to Zone 5

      // 3. All 5 Hunting Zones (Below Town!)
      const diff = DIFFICULTIES[state.difficultyIndex] ?? DIFFICULTIES[0]
      const specialtyOn = isZoneSpecialtyActive(state.difficultyIndex)
      for (const z of HUNTING_ZONE_LIST) {
        const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
        pxRect(ctx, z.x, z.y, z.w, z.h, unlocked ? z.groundColor : '#1f1c1c')
        ctx.strokeStyle = unlocked ? z.borderColor : '#57534e'
        ctx.lineWidth = unlocked ? 4 : 2
        if (!unlocked) ctx.setLineDash([8, 6])
        ctx.strokeRect(z.x, z.y, z.w, z.h)
        ctx.setLineDash([])

        pxRect(ctx, z.x + 10, z.y + 10, z.w - 20, 28, 'rgba(15, 12, 10, 0.88)')
        ctx.fillStyle = unlocked ? (specialtyOn ? '#fde047' : diff.color) : '#a8a29e'
        ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
        ctx.textAlign = 'left'
        const bannerText = !unlocked
          ? `🔒 ${z.name} (고행 해금 · 특화 활성)`
          : specialtyOn
            ? `${z.name} [특화: ${z.specialtyTag}]`
            : `${z.name} [권장 ${z.levelGuide} · 초과 시 EXP 감소]`
        ctx.fillText(bannerText, z.x + 18, z.y + 28)

        if (!unlocked) {
          ctx.fillStyle = '#a8a29e'
          ctx.font = 'bold 14px "Noto Sans KR", sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText('고행(Torment) 난이도 진입 시 개방', z.x + z.w / 2, z.y + z.h / 2)
          ctx.fillStyle = '#fde68a'
          ctx.font = '12px "Noto Sans KR", sans-serif'
          ctx.fillText(z.specialtyTag, z.x + z.w / 2, z.y + z.h / 2 + 22)
        }
      }

      // 3B. Demon Castle Entrance Portal inside Zone 2 (망자의 땅) — clickable!
      {
        const px = DEMON_CASTLE_PORTAL.x
        const py = DEMON_CASTLE_PORTAL.y
        const pulse = 0.78 + Math.sin(timeSec * 3.6) * 0.22
        const grad = ctx.createRadialGradient(px, py, 8, px, py, 64)
        grad.addColorStop(0, `rgba(192, 132, 252, ${0.58 * pulse})`)
        grad.addColorStop(0.55, `rgba(126, 34, 206, ${0.32 * pulse})`)
        grad.addColorStop(1, 'rgba(88, 28, 135, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(px, py, 64, 0, Math.PI * 2)
        ctx.fill()

        // Stone runic pedestal & twin obsidian pillars
        pxRect(ctx, px - 38, py + 12, 76, 14, '#27272a')
        pxRect(ctx, px - 34, py - 32, 12, 48, '#3f3f46')
        pxRect(ctx, px + 22, py - 32, 12, 48, '#3f3f46')
        pxRect(ctx, px - 36, py - 38, 72, 10, '#52525b')
        pxRect(ctx, px - 31, py - 24, 6, 6, '#c084fc')
        pxRect(ctx, px + 25, py - 24, 6, 6, '#c084fc')

        // Spinning crimson-violet vortex core
        ctx.fillStyle = '#3b0764'
        ctx.beginPath()
        ctx.ellipse(px, py - 4, 20, 24, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#e879f9'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.ellipse(px, py - 4, 15 * pulse, 19 * pulse, timeSec * 1.4, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = '#f5d0fe'
        ctx.beginPath()
        ctx.arc(px + Math.cos(timeSec * 3) * 4, py - 4 + Math.sin(timeSec * 3) * 5, 5, 0, Math.PI * 2)
        ctx.fill()

        // Nameplate
        pxRect(ctx, px - 78, py + 30, 156, 20, 'rgba(24, 10, 38, 0.92)')
        ctx.strokeStyle = '#c084fc'
        ctx.lineWidth = 1.5
        ctx.strokeRect(px - 78 + 0.5, py + 30 + 0.5, 155, 19)
        ctx.fillStyle = '#f3e8ff'
        ctx.font = 'bold 11px "Noto Sans KR", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('🌀 마왕성 입구 포탈 (클릭)', px, py + 44)
      }

      // 4. Field Boss Arena (Between Town's south-east wall and Zone 3 파멸의 땅!)
      pxRect(ctx, BOSS_ARENA.x, BOSS_ARENA.y, BOSS_ARENA.w, BOSS_ARENA.h, '#311a1e')
      ctx.strokeStyle = state.bossRaidActive ? '#ef4444' : '#991b1b'
      ctx.lineWidth = state.bossRaidActive ? 5 : 3
      ctx.strokeRect(BOSS_ARENA.x, BOSS_ARENA.y, BOSS_ARENA.w, BOSS_ARENA.h)
      ctx.strokeStyle = state.bossRaidActive ? '#f97316' : '#7f1d1d'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(BOSS_ARENA.spawnX, BOSS_ARENA.spawnY, 90, 42, 0, 0, Math.PI * 2)
      ctx.stroke()

      if (!state.bossRaidActive) {
        pxRect(ctx, BOSS_ARENA.spawnX - 165, BOSS_ARENA.y - 24, 330, 22, 'rgba(28, 12, 14, 0.94)')
        ctx.strokeStyle = '#b91c1c'
        ctx.lineWidth = 1.5
        ctx.strokeRect(BOSS_ARENA.spawnX - 165, BOSS_ARENA.y - 24, 330, 22)
        ctx.fillStyle = '#fca5a5'
        ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(`🔥 필드 보스 제단 · ${diff.boss.name} (클릭)`, BOSS_ARENA.spawnX, BOSS_ARENA.y - 9)
      }

      // 5. Top Town Plaza (Authentic warm dirt + cobblestone tile paths + dark stone rampart walls matching image.png!)
      pxRect(ctx, TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h, '#6d5844')
      // Subtle warm earthen texture
      ctx.fillStyle = '#78624d'
      for (let cx = TOWN_BOUNDS.x + 14; cx < TOWN_BOUNDS.x + TOWN_BOUNDS.w - 14; cx += 40) {
        for (let cy = TOWN_BOUNDS.y + 14; cy < TOWN_BOUNDS.y + TOWN_BOUNDS.h - 14; cy += 40) {
          if (((cx + cy) & 32) === 0) ctx.fillRect(cx, cy, 24, 24)
        }
      }

      // Authentic grey cobblestone footpaths connecting all Town buildings (like image.png!)
      const drawCobbleStrip = (x1: number, y1: number, w: number, h: number) => {
        pxRect(ctx, x1, y1, w, h, '#8b8378')
        ctx.fillStyle = '#a39b90'
        for (let sx = x1 + 4; sx < x1 + w - 8; sx += 16) {
          for (let sy = y1 + 4; sy < y1 + h - 8; sy += 14) {
            ctx.fillRect(sx + ((sy / 14) % 2 === 0 ? 0 : 4), sy, 10, 8)
          }
        }
      }
      drawCobbleStrip(TOWN_BOUNDS.x + 56, 338, TOWN_BOUNDS.w - 112, 34) // Upper town avenue
      drawCobbleStrip(TOWN_BOUNDS.x + 56, 526, TOWN_BOUNDS.w - 112, 34) // Middle town avenue
      drawCobbleStrip(TOWN_BOUNDS.x + 56, 730, TOWN_BOUNDS.w - 112, 34) // Lower town avenue
      drawCobbleStrip(1096, TOWN_BOUNDS.y + 6, 48, TOWN_BOUNDS.h - 12) // Central North-South stone boulevard

      // Dark-grey stone castle rampart walls around Town (matching image.png bottom wall!)
      ctx.strokeStyle = '#27272a'
      ctx.lineWidth = 12
      ctx.strokeRect(TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h)
      ctx.strokeStyle = '#52525b'
      ctx.lineWidth = 6
      ctx.strokeRect(TOWN_BOUNDS.x, TOWN_BOUNDS.y, TOWN_BOUNDS.w, TOWN_BOUNDS.h)
      // Crenellations along bottom castle parapet
      for (let bx = TOWN_BOUNDS.x + 12; bx < TOWN_BOUNDS.x + TOWN_BOUNDS.w - 18; bx += 36) {
        if (Math.abs(bx - SOUTH_GATE_POS.x) < 62) continue
        pxRect(ctx, bx, TOWN_BOUNDS.y + TOWN_BOUNDS.h - 8, 20, 12, '#71717a')
      }

      // Stone Knight Statue in center of Town square (seen in image.png between 거래소/레스토랑/치료소!)
      {
        const stX = 1045
        const stY = 395
        pxRect(ctx, stX - 14, stY + 8, 28, 12, '#52525b')
        pxRect(ctx, stX - 10, stY - 14, 20, 22, '#94a3b8')
        pxRect(ctx, stX - 7, stY - 24, 14, 11, '#cbd5e1')
        pxRect(ctx, stX - 4, stY - 20, 8, 3, '#1e293b')
        pxRect(ctx, stX + 10, stY - 16, 4, 24, '#e2e8f0')
      }

      // Cute ambient white Town Chickens ('꼬꼬', iconic in image.png!)
      for (let ci = 0; ci < 3; ci++) {
        const chX = 960 + ci * 155 + Math.sin(timeSec * 0.9 + ci * 2.1) * 22
        const chY = 552 + Math.cos(timeSec * 0.7 + ci * 1.4) * 8
        const hop = Math.abs(Math.sin(timeSec * 5 + ci)) * 2
        pxRect(ctx, chX - 4, chY - 5 - hop, 8, 6, '#f8fafc')
        pxRect(ctx, chX + 2, chY - 8 - hop, 4, 4, '#f8fafc')
        pxRect(ctx, chX + 5, chY - 7 - hop, 2, 2, '#f97316')
        pxRect(ctx, chX + 2, chY - 10 - hop, 3, 2, '#ef4444')
      }

      // South Expedition Gate (cut into bottom Town castle wall)
      pxRect(ctx, SOUTH_GATE_POS.x - 42, SOUTH_GATE_POS.y - 10, 84, 22, '#8b8378')
      pxRect(ctx, SOUTH_GATE_POS.x - 56, SOUTH_GATE_POS.y - 18, 16, 36, '#52525b')
      pxRect(ctx, SOUTH_GATE_POS.x + 40, SOUTH_GATE_POS.y - 18, 16, 36, '#52525b')
      pxRect(ctx, SOUTH_GATE_POS.x - 62, SOUTH_GATE_POS.y + 18, 124, 18, 'rgba(20, 16, 12, 0.9)')
      ctx.fillStyle = '#fde68a'
      ctx.font = 'bold 10px "Noto Sans KR", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('▼ 사냥터 출정 남문 ▼', SOUTH_GATE_POS.x, SOUTH_GATE_POS.y + 31)

      // 5B. DEDICATED NORTH '헌터 대기소' (Hunter Waiting Hall — matching image.png top entrance!)
      {
        const wh = HUNTER_WAITING_HALL
        // Stone approach road from north forest cliff into 헌터 대기소
        drawCobbleStrip(820, 0, 96, 130)
        // Waiting Hall stone courtyard floor
        pxRect(ctx, wh.x, wh.y, wh.w, wh.h, '#4a433d')
        ctx.fillStyle = '#5c544d'
        for (let wx = wh.x + 12; wx < wh.x + wh.w - 12; wx += 32) {
          ctx.fillRect(wx, wh.y + 14, 22, 80)
        }
        ctx.strokeStyle = '#a16207'
        ctx.lineWidth = 3
        ctx.strokeRect(wh.x, wh.y, wh.w, wh.h)

        // Timber shelter roof at back of 헌터 대기소
        pxRect(ctx, wh.x + 12, wh.y + 4, wh.w - 24, 26, '#78350f')
        pxRect(ctx, wh.x + 18, wh.y + 8, wh.w - 36, 16, '#92400e')
        // 5 waiting stall markers on the stone floor
        for (let si = 0; si < MAX_WAITING_QUEUE; si++) {
          const sxPos = 1005 + si * 56
          pxRect(ctx, sxPos - 14, 134, 28, 8, 'rgba(250, 204, 21, 0.22)')
        }

        // Twin Flaming Stone Braziers flanking the 헌터 대기소 entrance archway (like image.png!)
        const flame = Math.sin(timeSec * 12) > 0 ? '#fde047' : '#f97316'
        for (const bx of [wh.x + 28, wh.x + wh.w - 28]) {
          pxRect(ctx, bx - 10, wh.y + wh.h - 28, 20, 24, '#52525b')
          pxRect(ctx, bx - 12, wh.y + wh.h - 32, 24, 6, '#71717a')
          pxRect(ctx, bx - 7, wh.y + wh.h - 42, 14, 11, '#ea580c')
          pxRect(ctx, bx - 4, wh.y + wh.h - 46, 8, 9, flame)
        }

        // Open Stone Archway connecting 헌터 대기소 down into Town Plaza
        pxRect(ctx, wh.gateX - 42, wh.gateY - 10, 84, 22, '#8b8378')
        pxRect(ctx, wh.gateX - 56, wh.gateY - 18, 16, 30, '#71717a')
        pxRect(ctx, wh.gateX + 40, wh.gateY - 18, 16, 30, '#71717a')

        // Live Signboard above 헌터 대기소
        const activeWaitCount = state.waitingHunters.filter((w) => w.status !== 'walking_out').length
        const nextSec = Math.ceil(state.waitingNextSpawnSec ?? 0)
        pxRect(ctx, wh.x + 56, wh.y - 26, wh.w - 112, 34, 'rgba(22, 16, 12, 0.95)')
        ctx.strokeStyle = activeWaitCount > 0 ? '#facc15' : '#a16207'
        ctx.lineWidth = 2
        ctx.strokeRect(wh.x + 56, wh.y - 26, wh.w - 112, 34)
        ctx.fillStyle = '#fef08a'
        ctx.font = 'bold 12px "Noto Sans KR", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(
          `🏛️ 헌터 대기소 (${activeWaitCount}/${MAX_WAITING_QUEUE}명 대기중)`,
          wh.gateX,
          wh.y - 11
        )
        ctx.fillStyle = activeWaitCount >= MAX_WAITING_QUEUE ? '#fb923c' : '#86efac'
        ctx.font = '10px "Noto Sans KR", sans-serif'
        ctx.fillText(
          activeWaitCount >= MAX_WAITING_QUEUE
            ? '대기소 만석! 클릭하여 영입/거절'
            : `다음 헌터 방문까지 ${nextSec}초 · 클릭하여 영입`,
          wh.gateX,
          wh.y + 3
        )
      }

      for (const tree of WORLD_PROPS) drawPixelTree(ctx, tree)

      const nightFactor = Math.max(0, Math.sin(state.dayTime * Math.PI * 2 - Math.PI * 0.5) * -1)
      const isNight = nightFactor > 0.35

      for (const b of BUILDING_LIST) {
        const bs = state.buildings[b.id]
        drawBuilding(ctx, b.id, bs.level, bs.occupiedBy.length, timeSec, isNight)
      }

      const renderables: { y: number; draw: () => void }[] = []
      for (const w of state.waitingHunters) {
        renderables.push({
          y: w.y,
          draw: () => drawVisitingHunter(ctx, w, timeSec),
        })
      }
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

      // 13. Minimap showing Top Town + Entrance Gate + Boss Arena + Demon Castle Portal + 5 Zones
      const mmW = 160
      const mmH = 152
      const mmX = vw - mmW - 14
      const mmY = 74
      ctx.fillStyle = 'rgba(18, 14, 11, 0.9)'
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
      // North 헌터 대기소 on minimap
      ctx.fillStyle = '#facc15'
      ctx.fillRect(
        mmX + HUNTER_WAITING_HALL.x * sx,
        mmY + HUNTER_WAITING_HALL.y * sy,
        HUNTER_WAITING_HALL.w * sx,
        HUNTER_WAITING_HALL.h * sy
      )

      for (const z of HUNTING_ZONE_LIST) {
        const unlocked = isZoneUnlocked(z.id, state.difficultyIndex)
        ctx.fillStyle = unlocked ? z.borderColor : '#3f3f46'
        ctx.fillRect(mmX + z.x * sx, mmY + z.y * sy, z.w * sx, z.h * sy)
      }
      // Demon Castle Portal dot inside Zone 2
      ctx.fillStyle = '#d946ef'
      ctx.beginPath()
      ctx.arc(mmX + DEMON_CASTLE_PORTAL.x * sx, mmY + DEMON_CASTLE_PORTAL.y * sy, 3.2, 0, Math.PI * 2)
      ctx.fill()

      // Field Boss Arena right between Town and Zone 3
      ctx.fillStyle = state.bossRaidActive ? '#ef4444' : '#991b1b'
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
    if (!canvas) return { wx: 1090, wy: 545, lx: 0, ly: 0, rect: { width: 1, height: 1 } }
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
    const mmW = 160
    const mmH = 152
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

    // 1. Click a visiting hunter at the Town Entrance
    for (const w of state.waitingHunters) {
      if (w.status !== 'walking_out' && Math.hypot(w.x - wx, w.y - 16 - wy) <= 28) {
        onClickWaitingGate()
        return
      }
    }

    // 2. Click North 헌터 대기소 (Hunter Waiting Hall) / signboard area
    if (
      wx >= HUNTER_WAITING_HALL.x &&
      wx <= HUNTER_WAITING_HALL.x + HUNTER_WAITING_HALL.w &&
      wy >= HUNTER_WAITING_HALL.y - 30 &&
      wy <= HUNTER_WAITING_HALL.y + HUNTER_WAITING_HALL.h + 10
    ) {
      onClickWaitingGate()
      return
    }

    // 3. Click an active hunter
    for (const h of state.hunters) {
      if (Math.hypot(h.x - wx, h.y - 12 - wy) <= 24) {
        onSelectHunter(h.id)
        return
      }
    }

    // 4. Click Demon Castle Portal inside Zone 2 (망자의 땅)
    if (Math.hypot(wx - DEMON_CASTLE_PORTAL.x, wy - DEMON_CASTLE_PORTAL.y) <= 56) {
      onClickDemonCastlePortal()
      return
    }

    // 5. Click Field Boss Arena (between Town and Zone 3)
    if (
      wx >= BOSS_ARENA.x &&
      wx <= BOSS_ARENA.x + BOSS_ARENA.w &&
      wy >= BOSS_ARENA.y - 26 &&
      wy <= BOSS_ARENA.y + BOSS_ARENA.h
    ) {
      onClickBossArena()
      return
    }

    // 6. Click a Town building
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
