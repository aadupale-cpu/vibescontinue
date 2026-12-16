import { assetUrl } from '../loader/AssetLoader'
import { PVE_CHAPTERS, type PveAdventureStore, type PveNodeDef } from '../engine'
import type { ProgressionStore } from '../meta'
import { GameIcon } from './gamePrimitives'

const CHAPTER_BG: Record<number, string> = {
  1: '/backgrounds/stages/stage_01.webp',
  2: '/backgrounds/stages/stage_02.webp',
  3: '/backgrounds/stages/stage_06.webp',
  4: '/backgrounds/stages/stage_10.webp',
}

const NODE_COORDS: Array<[number, number]> = [
  [18, 64],
  [40, 36],
  [64, 62],
  [84, 34],
]

export class AdventureView {
  private activeChapterIdx = 0
  private selectedNodeId: string | null = null
  onStartNode?: (node: PveNodeDef) => void

  constructor(
    private root: HTMLElement,
    private pve: PveAdventureStore,
    private progression: ProgressionStore,
  ) {
    this.render()
  }

  render() {
    const sandbox = this.progression.isSandbox()
    const totalStars = Object.values(this.pve.data.clearedNodes).reduce((s, n) => s + n.stars, 0)
    const ch = PVE_CHAPTERS[this.activeChapterIdx] ?? PVE_CHAPTERS[0]
    const selectedNode = this.selectedNodeId ? ch.nodes.find((n) => n.id === this.selectedNodeId) ?? null : null
    const bgUrl = assetUrl(CHAPTER_BG[ch.chapter] ?? '/backgrounds/stages/stage_01.webp')

    this.root.innerHTML = `
      <div class="adv-map-shell">
        <header class="adv-map-hud">
          <div class="adv-ch-switcher">
            <button type="button" id="adv-ch-prev" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-left', 15)}</button>
            <div class="adv-ch-title">
              <strong>${ch.title}</strong>
              <small>${ch.subtitle}</small>
            </div>
            <button type="button" id="adv-ch-next" class="g-btn g-btn-wood g-btn-sm">${GameIcon('chevron-right', 15)}</button>
          </div>
          <span class="g-badge g-badge-gold">${GameIcon('star', 14)}<span>${totalStars} / 48</span></span>
        </header>

        <div class="adv-map-canvas">
          <img class="adv-map-bg" src="${bgUrl}" alt="" />
          <svg class="adv-map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M 18 64 Q 29 48 40 36 T 64 62 T 84 34" fill="none" stroke="rgba(253, 224, 71, 0.55)" stroke-width="1.3" stroke-dasharray="2.5 2" />
          </svg>

          ${ch.nodes
            .map((node, idx) => {
              const [x, y] = NODE_COORDS[idx] ?? [50, 50]
              const unlocked = this.pve.isNodeUnlocked(node.id, sandbox)
              const rec = this.pve.data.clearedNodes[node.id]
              const starsCount = rec?.stars ?? 0
              const lead = node.enemies[0]
              const isSelected = selectedNode?.id === node.id
              return `
                <button type="button" class="adv-map-node${node.boss ? ' is-boss' : ''}${!unlocked ? ' is-locked' : ''}${isSelected ? ' is-selected' : ''}" data-node-id="${node.id}" style="left:${x}%;top:${y}%">
                  <div class="adv-node-ring">
                    <img src="${assetUrl(`/pve-portraits/${lead.chimeraId}.png`)}" alt="${lead.name}" />
                    ${!unlocked ? `<span class="adv-node-lock">${GameIcon('lock', 16)}</span>` : ''}
                    ${node.boss ? `<span class="adv-node-boss">${GameIcon('skull', 13)}</span>` : ''}
                  </div>
                  <span class="adv-node-label">${node.order}. ${lead.name}</span>
                  <span class="adv-node-stars">${[0, 1, 2].map((s) => GameIcon('star', 11, s < starsCount ? 'is-lit' : 'is-dim')).join('')}</span>
                </button>
              `
            })
            .join('')}
        </div>

        ${
          selectedNode
            ? (() => {
                const unlocked = this.pve.isNodeUnlocked(selectedNode.id, sandbox)
                const rec = this.pve.data.clearedNodes[selectedNode.id]
                const rewardText = rec
                  ? `Repeat: +${selectedNode.repeatShards}`
                  : `First Clear: +${selectedNode.firstClearShards}${selectedNode.firstClearTickets ? ` +${selectedNode.firstClearTickets} Ticket` : ''}`
                return `
                  <div class="adv-preview-sheet g-panel">
                    <div class="adv-preview-head">
                      <div>
                        <strong>${selectedNode.title}</strong>
                        <small>${selectedNode.subtitle} · ${rewardText}</small>
                      </div>
                      <button type="button" id="adv-preview-close" class="g-btn g-btn-wood g-btn-sm">${GameIcon('close', 14)}</button>
                    </div>
                    <div class="adv-preview-enemies">
                      ${selectedNode.enemies
                        .map(
                          (e) => `
                          <span class="g-badge">
                            <img src="${assetUrl(`/pve-portraits/${e.chimeraId}.png`)}" alt="" style="width:18px;height:18px;border-radius:50%" />
                            <span>${e.name} (${e.hp} HP)</span>
                          </span>
                        `,
                        )
                        .join('')}
                    </div>
                    <button type="button" id="adv-preview-fight" class="g-btn ${selectedNode.boss ? 'g-btn-danger' : 'g-btn-primary'}" ${!unlocked ? 'disabled' : ''}>
                      ${GameIcon('sword', 16)}<span>${unlocked ? 'FIGHT!' : 'LOCKED'}</span>
                    </button>
                  </div>
                `
              })()
            : ''
        }
      </div>
    `

    this.root.querySelector('#adv-ch-prev')?.addEventListener('click', () => {
      this.activeChapterIdx = (this.activeChapterIdx - 1 + PVE_CHAPTERS.length) % PVE_CHAPTERS.length
      this.selectedNodeId = null
      this.render()
    })
    this.root.querySelector('#adv-ch-next')?.addEventListener('click', () => {
      this.activeChapterIdx = (this.activeChapterIdx + 1) % PVE_CHAPTERS.length
      this.selectedNodeId = null
      this.render()
    })
    this.root.querySelectorAll<HTMLButtonElement>('.adv-map-node').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedNodeId = btn.dataset.nodeId ?? null
        this.render()
      })
    })
    this.root.querySelector('#adv-preview-close')?.addEventListener('click', () => {
      this.selectedNodeId = null
      this.render()
    })
    this.root.querySelector('#adv-preview-fight')?.addEventListener('click', () => {
      if (selectedNode && this.pve.isNodeUnlocked(selectedNode.id, sandbox)) {
        this.onStartNode?.(selectedNode)
      }
    })
  }
}
