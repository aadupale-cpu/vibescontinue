
export type MinigameId = 'flappy' | 'pacman' | 'catch' | 'hop' | 'memory'

export interface MinigameDef {
  id: MinigameId
  title: string
  icon: string
  desc: string
}

export const MINIGAMES_LIST: MinigameDef[] = [
  { id: 'flappy', title: 'Flappy Axie', icon: '🐦', desc: 'Tap or Space to flap through pipes!' },
  { id: 'pacman', title: 'Berry Maze', icon: '🟡', desc: 'Pac-Man maze: eat berries, dodge Chimeras!' },
  { id: 'catch', title: 'Berry Catch', icon: '🍎', desc: 'Slide left/right to catch falling berries!' },
  { id: 'hop', title: 'Hurdle Hop', icon: '🦘', desc: 'Tap to jump over Lunacia forest logs!' },
  { id: 'memory', title: 'Memory Match', icon: '🧠', desc: 'Match pairs of Lunacia icons!' },
]

export class TamagotchiArcade {
  private rafId = 0
  private activeGame: MinigameId | null = null
  private cleanupFn: (() => void) | null = null

  constructor(
    private host: HTMLElement,
    private petName: string,
    private petSprite: HTMLCanvasElement | null,
    private onReward: (shards: number, happiness: number, label: string) => void,
    private onClose: () => void,
  ) {
    this.renderMenu()
  }

  private drawMiniAxie(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    facingRight = true,
    angle = 0,
  ) {
    if (this.petSprite && this.petSprite.width > 0 && this.petSprite.height > 0) {
      ctx.save()
      ctx.translate(x, y)
      if (angle !== 0) ctx.rotate(angle)
      // Extracted Spine sprite natively faces left; flip when facing right
      if (facingRight) ctx.scale(-1, 1)
      ctx.drawImage(this.petSprite, -w / 2, -h / 2, w, h)
      ctx.restore()
      return
    }
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(x, y, Math.min(w, h) * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }

  destroy() {
    this.stopLoop()
  }

  private stopLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId)
    this.rafId = 0
    this.cleanupFn?.()
    this.cleanupFn = null
  }

  renderMenu() {
    this.stopLoop()
    this.activeGame = null
    this.host.innerHTML = `
      <div class="mg-header">
        <strong>🎮 ${this.petName}'s Tamagotchi Arcade (5 Games)</strong>
        <button type="button" id="mg-close-btn" class="wood-pill">Back to Meadow</button>
      </div>
      <div class="mg-menu-grid">
        ${MINIGAMES_LIST.map(
          (g) => `
          <button type="button" class="mg-card-btn" data-mg="${g.id}">
            <span class="mg-ico">${g.icon}</span>
            <strong>${g.title}</strong>
            <small>${g.desc}</small>
          </button>
        `,
        ).join('')}
      </div>
    `
    this.host.querySelector('#mg-close-btn')?.addEventListener('click', () => this.onClose())
    this.host.querySelectorAll<HTMLButtonElement>('[data-mg]').forEach((b) => {
      b.addEventListener('click', () => this.launch(b.dataset.mg as MinigameId))
    })
  }

  private launch(id: MinigameId) {
    this.stopLoop()
    this.activeGame = id
    const def = MINIGAMES_LIST.find((m) => m.id === id)!
    this.host.innerHTML = `
      <div class="mg-header">
        <strong>${def.icon} ${def.title}</strong>
        <div class="pedestal-order-btns">
          <span id="mg-score" class="wood-pill">Score: 0</span>
          <button type="button" id="mg-back-btn" class="wood-pill">Games</button>
        </div>
      </div>
      <div id="mg-stage" class="mg-stage"></div>
    `
    this.host.querySelector('#mg-back-btn')?.addEventListener('click', () => this.renderMenu())
    const stage = this.host.querySelector<HTMLElement>('#mg-stage')!
    const scoreEl = this.host.querySelector<HTMLElement>('#mg-score')!
    if (this.petSprite && this.petSprite.width > 0) {
      const thumb = document.createElement('img')
      thumb.src = this.petSprite.toDataURL()
      thumb.alt = this.petName
      thumb.style.height = '24px'
      thumb.style.width = 'auto'
      this.host.querySelector('.mg-header strong')?.prepend(thumb)
    }

    const finishGame = (score: number) => {
      this.stopLoop()
      const shards = Math.min(30, 5 + Math.floor(score * 1.5))
      const happy = Math.min(18, 6 + Math.floor(score / 2))
      this.onReward(shards, happy, `${def.title} (Score ${score})`)
      stage.innerHTML = `
        <div class="mg-gameover">
          <h3>Game Over!</h3>
          <p>Score: <strong>${score}</strong></p>
          <p>Earned <strong>+${shards} 🌙</strong> &amp; <strong>+${happy}% Happiness</strong></p>
          <div class="pedestal-order-btns">
            <button type="button" id="mg-retry" class="glossy-btn is-play">Play Again</button>
            <button type="button" id="mg-menu" class="wood-pill">All 5 Games</button>
          </div>
        </div>
      `
      stage.querySelector('#mg-retry')?.addEventListener('click', () => this.launch(id))
      stage.querySelector('#mg-menu')?.addEventListener('click', () => this.renderMenu())
    }

    if (id === 'memory') {
      this.runMemory(stage, scoreEl, finishGame)
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 240
    canvas.className = 'mg-canvas'
    stage.appendChild(canvas)
    const ctx = canvas.getContext('2d')!

    if (id === 'flappy') this.runFlappy(canvas, ctx, scoreEl, finishGame)
    else if (id === 'pacman') this.runPacman(stage, canvas, ctx, scoreEl, finishGame)
    else if (id === 'catch') this.runCatch(canvas, ctx, scoreEl, finishGame)
    else if (id === 'hop') this.runHop(canvas, ctx, scoreEl, finishGame)
  }

  private runFlappy(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    scoreEl: HTMLElement,
    done: (score: number) => void,
  ) {
    let y = 120
    let vy = 0
    let score = 0
    const pipes: Array<{ x: number; gapY: number; passed: boolean }> = [
      { x: 260, gapY: 110, passed: false },
      { x: 420, gapY: 140, passed: false },
    ]
    const flap = () => {
      vy = -4.2
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        flap()
      }
    }
    canvas.addEventListener('pointerdown', flap)
    window.addEventListener('keydown', onKey)
    this.cleanupFn = () => {
      canvas.removeEventListener('pointerdown', flap)
      window.removeEventListener('keydown', onKey)
    }

    const loop = () => {
      if (this.activeGame !== 'flappy') return
      vy += 0.22
      y += vy

      ctx.fillStyle = '#86efac'
      ctx.fillRect(0, 0, 320, 240)
      ctx.fillStyle = '#15803d'
      for (const p of pipes) {
        p.x -= 1.8
        if (p.x < -30) {
          p.x = 340
          p.gapY = 65 + Math.random() * 110
          p.passed = false
        }
        ctx.fillRect(p.x, 0, 28, p.gapY - 36)
        ctx.fillRect(p.x, p.gapY + 36, 28, 240 - (p.gapY + 36))
        if (!p.passed && p.x + 28 < 70) {
          p.passed = true
          score++
          scoreEl.textContent = `Score: ${score}`
        }
        if (70 + 10 > p.x && 70 - 10 < p.x + 28 && (y - 10 < p.gapY - 36 || y + 10 > p.gapY + 36)) {
          done(score)
          return
        }
      }
      if (y < 10 || y > 230) {
        done(score)
        return
      }
      // Controllable mini Main Axie
      const tilt = Math.max(-0.45, Math.min(0.45, vy * 0.08))
      this.drawMiniAxie(ctx, 70, y, 42, 34, true, tilt)
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  private runPacman(
    stage: HTMLElement,
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    scoreEl: HTMLElement,
    done: (score: number) => void,
  ) {
    // 10x7 grid (32px tiles -> 320x224) — direct tap & swipe steering (zero D-pad buttons)
    const maze = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 0, 0, 1, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ]
    const dots = new Set<string>()
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 10; c++) {
        if (maze[r][c] === 0 && !(r === 1 && c === 1)) dots.add(`${c},${r}`)
      }
    }
    let px = 1
    let py = 1
    let facingRight = true
    let curDir: [number, number] = [0, 0]
    let queuedDir: [number, number] | null = null
    let gx = 8
    let gy = 5
    let score = 0
    let frame = 0

    const hint = document.createElement('div')
    hint.className = 'mg-hint'
    hint.textContent = 'Tap direction or swipe on maze to steer'
    stage.appendChild(hint)

    const canStep = (x: number, y: number, dx: number, dy: number) =>
      (dx !== 0 || dy !== 0) && maze[y + dy]?.[x + dx] === 0

    const advanceOneTile = () => {
      if (queuedDir && canStep(px, py, queuedDir[0], queuedDir[1])) {
        curDir = queuedDir
        queuedDir = null
      }
      if (!canStep(px, py, curDir[0], curDir[1])) return
      if (curDir[0] !== 0) facingRight = curDir[0] > 0
      px += curDir[0]
      py += curDir[1]
      const k = `${px},${py}`
      if (dots.delete(k)) {
        score++
        scoreEl.textContent = `Score: ${score}`
        if (dots.size === 0) {
          done(score + 10)
        }
      }
    }

    const queueDirection = (dx: number, dy: number) => {
      if (dx === 0 && dy === 0) return
      queuedDir = [dx, dy]
      // Immediate responsive step when stationary or reversing into an open tile
      if ((curDir[0] === 0 && curDir[1] === 0) || (curDir[0] === -dx && curDir[1] === -dy)) {
        if (canStep(px, py, dx, dy)) {
          curDir = [dx, dy]
          queuedDir = null
          advanceOneTile()
        }
      }
    }

    // Direct touch/pointer tap relative to Axie + 18px swipe steering on the canvas
    let pointerActive = false
    let startClientX = 0
    let startClientY = 0
    let swiped = false

    const onPointerDown = (e: PointerEvent) => {
      pointerActive = true
      swiped = false
      startClientX = e.clientX
      startClientY = e.clientY
      try {
        canvas.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive || swiped) return
      const dx = e.clientX - startClientX
      const dy = e.clientY - startClientY
      if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
        swiped = true
        if (Math.abs(dx) >= Math.abs(dy)) {
          queueDirection(dx < 0 ? -1 : 1, 0)
        } else {
          queueDirection(0, dy < 0 ? -1 : 1)
        }
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerActive) return
      pointerActive = false
      if (swiped) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const tapX = ((e.clientX - rect.left) / rect.width) * canvas.width
      const tapY = ((e.clientY - rect.top) / rect.height) * canvas.height
      const axieX = px * 32 + 16
      const axieY = py * 32 + 16
      const dx = tapX - axieX
      const dy = tapY - axieY
      if (Math.hypot(dx, dy) < 6) return
      if (Math.abs(dx) >= Math.abs(dy)) {
        queueDirection(dx < 0 ? -1 : 1, 0)
      } else {
        queueDirection(0, dy < 0 ? -1 : 1)
      }
    }

    const onPointerCancel = () => {
      pointerActive = false
      swiped = false
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        queueDirection(0, -1)
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault()
        queueDirection(0, 1)
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        queueDirection(-1, 0)
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        queueDirection(1, 0)
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerCancel)
    window.addEventListener('keydown', onKey)
    this.cleanupFn = () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
      window.removeEventListener('keydown', onKey)
    }

    const loop = () => {
      if (this.activeGame !== 'pacman') return
      frame++
      if (frame % 11 === 0) {
        advanceOneTile()
        if (this.activeGame !== 'pacman') return
      }
      if (frame % 26 === 0) {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].filter(([dx, dy]) => maze[gy + dy]?.[gx + dx] === 0)
        dirs.sort(
          (a, b) =>
            Math.hypot(gx + a[0] - px, gy + a[1] - py) -
            Math.hypot(gx + b[0] - px, gy + b[1] - py),
        )
        if (dirs[0]) {
          gx += dirs[0][0]
          gy += dirs[0][1]
        }
      }
      if (px === gx && py === gy) {
        done(score)
        return
      }
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(0, 0, 320, 240)
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 10; c++) {
          if (maze[r][c] === 1) {
            ctx.fillStyle = '#1d4ed8'
            ctx.fillRect(c * 32 + 2, r * 32 + 2, 28, 28)
          } else if (dots.has(`${c},${r}`)) {
            ctx.fillStyle = '#fde047'
            ctx.beginPath()
            ctx.arc(c * 32 + 16, r * 32 + 16, 4, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      this.drawMiniAxie(ctx, px * 32 + 16, py * 32 + 16, 30, 26, facingRight)

      ctx.fillStyle = '#f43f5e'
      ctx.beginPath()
      ctx.arc(gx * 32 + 16, gy * 32 + 16, 11, 0, Math.PI * 2)
      ctx.fill()
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  private runCatch(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    scoreEl: HTMLElement,
    done: (score: number) => void,
  ) {
    let px = 160
    let facingRight = true
    let score = 0
    let lives = 3
    const items: Array<{ x: number; y: number; bad: boolean; vy: number }> = []
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      const nextX = Math.max(20, Math.min(300, ((e.clientX - r.left) / r.width) * 320))
      if (Math.abs(nextX - px) > 1) facingRight = nextX > px
      px = nextX
    }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onMove)
    this.cleanupFn = () => {
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onMove)
    }

    let tick = 0
    const loop = () => {
      if (this.activeGame !== 'catch') return
      tick++
      if (tick % 32 === 0) {
        items.push({ x: 20 + Math.random() * 280, y: 0, bad: Math.random() < 0.25, vy: 2 + Math.random() * 1.4 })
      }
      ctx.fillStyle = '#fef3c7'
      ctx.fillRect(0, 0, 320, 240)
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]
        it.y += it.vy
        ctx.fillStyle = it.bad ? '#1e293b' : '#ef4444'
        ctx.beginPath()
        ctx.arc(it.x, it.y, 8, 0, Math.PI * 2)
        ctx.fill()
        if (Math.abs(it.x - px) < 22 && it.y > 200 && it.y < 232) {
          items.splice(i, 1)
          if (it.bad) {
            lives--
            if (lives <= 0) {
              done(score)
              return
            }
          } else {
            score++
            scoreEl.textContent = `Score: ${score} (❤️${lives})`
          }
        } else if (it.y > 245) {
          items.splice(i, 1)
        }
      }
      this.drawMiniAxie(ctx, px, 212, 46, 38, facingRight)
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  private runHop(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    scoreEl: HTMLElement,
    done: (score: number) => void,
  ) {
    let py = 185
    let vy = 0
    let score = 0
    let obsX = 320
    const jump = () => {
      if (py >= 184) vy = -7.2
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') jump()
    }
    canvas.addEventListener('pointerdown', jump)
    window.addEventListener('keydown', onKey)
    this.cleanupFn = () => {
      canvas.removeEventListener('pointerdown', jump)
      window.removeEventListener('keydown', onKey)
    }

    const loop = () => {
      if (this.activeGame !== 'hop') return
      vy += 0.35
      py = Math.min(185, py + vy)
      obsX -= 3.2
      if (obsX < -20) {
        obsX = 330 + Math.random() * 80
        score++
        scoreEl.textContent = `Score: ${score}`
      }
      if (obsX < 74 && obsX + 18 > 48 && py + 14 > 175) {
        done(score)
        return
      }
      ctx.fillStyle = '#bae6fd'
      ctx.fillRect(0, 0, 320, 240)
      ctx.fillStyle = '#4ade80'
      ctx.fillRect(0, 200, 320, 40)
      ctx.fillStyle = '#78350f'
      ctx.fillRect(obsX, 175, 18, 25)
      this.drawMiniAxie(ctx, 60, py - 4, 42, 34, true)
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  private runMemory(
    stage: HTMLElement,
    scoreEl: HTMLElement,
    done: (score: number) => void,
  ) {
    const icons = ['🍎', '🌙', '🛡️', '⚔️', '🌿', '⚡']
    const deck = [...icons, ...icons].sort(() => Math.random() - 0.5)
    const flipped = new Set<number>()
    const matched = new Set<number>()
    let moves = 0
    let lock = false

    const renderGrid = () => {
      stage.innerHTML = `<div class="mg-memory-grid">${deck
        .map((ico, idx) => {
          const open = flipped.has(idx) || matched.has(idx)
          return `<button type="button" class="mg-mem-tile${open ? ' is-open' : ''}" data-idx="${idx}">${open ? ico : '?'}</button>`
        })
        .join('')}</div>`

      stage.querySelectorAll<HTMLButtonElement>('[data-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (lock) return
          const idx = Number(btn.dataset.idx)
          if (flipped.has(idx) || matched.has(idx)) return
          flipped.add(idx)
          renderGrid()
          if (flipped.size === 2) {
            moves++
            const [a, b] = Array.from(flipped)
            if (deck[a] === deck[b]) {
              matched.add(a)
              matched.add(b)
              flipped.clear()
              scoreEl.textContent = `Pairs: ${matched.size / 2}/6`
              if (matched.size === deck.length) {
                done(Math.max(4, 16 - moves))
              } else {
                renderGrid()
              }
            } else {
              lock = true
              setTimeout(() => {
                flipped.clear()
                lock = false
                renderGrid()
              }, 550)
            }
          }
        })
      })
    }
    renderGrid()
  }
}
