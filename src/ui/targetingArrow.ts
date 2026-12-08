export class TargetingArrow {
  private svg: SVGSVGElement
  private path: SVGPathElement
  private head: SVGPolygonElement
  private active = false
  private origin = { x: 0, y: 0 }

  constructor() {
    const ns = 'http://www.w3.org/2000/svg'
    this.svg = document.createElementNS(ns, 'svg')
    this.svg.setAttribute('class', 'targeting-arrow-svg hidden')
    this.path = document.createElementNS(ns, 'path')
    this.path.setAttribute('fill', 'none')
    this.path.setAttribute('stroke-width', '4')
    this.path.setAttribute('stroke-linecap', 'round')
    this.path.setAttribute('stroke-dasharray', '10 6')

    this.head = document.createElementNS(ns, 'polygon')

    this.svg.appendChild(this.path)
    this.svg.appendChild(this.head)
    document.body.appendChild(this.svg)
  }

  start(originX: number, originY: number) {
    this.active = true
    this.origin = { x: originX, y: originY }
    this.svg.classList.remove('hidden')
    this.update(originX, originY - 60, false)
  }

  update(targetX: number, targetY: number, locked: boolean) {
    if (!this.active) return
    const { x: x1, y: y1 } = this.origin
    const x2 = targetX
    const y2 = targetY
    const cx = (x1 + x2) / 2
    const cy = Math.min(y1, y2) - Math.max(55, Math.abs(x2 - x1) * 0.22)

    const color = locked ? '#facc15' : '#38bdf8'
    this.path.setAttribute('stroke', color)
    this.path.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`)

    const angle = Math.atan2(y2 - cy, x2 - cx)
    const size = 12
    const p1 = `${x2},${y2}`
    const p2 = `${x2 - size * Math.cos(angle - Math.PI / 6)},${y2 - size * Math.sin(angle - Math.PI / 6)}`
    const p3 = `${x2 - size * Math.cos(angle + Math.PI / 6)},${y2 - size * Math.sin(angle + Math.PI / 6)}`
    this.head.setAttribute('fill', color)
    this.head.setAttribute('points', `${p1} ${p2} ${p3}`)
  }

  stop() {
    this.active = false
    this.svg.classList.add('hidden')
  }

  isActive() {
    return this.active
  }
}
