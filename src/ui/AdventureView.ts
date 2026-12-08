import { assetUrl } from '../loader/AssetLoader'
import { PVE_CHAPTERS, type PveAdventureStore, type PveNodeDef } from '../engine'
import type { ProgressionStore } from '../meta'

export class AdventureView {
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

    this.root.innerHTML = `
      <div class="adv-layout">
        <div class="adv-header">
          <div>
            <h2>Origins PvE Chimera Adventure</h2>
            <p>4 Chapters · 16 Chimera Stages · Counterplay live Enemy Intent telegraphs!</p>
          </div>
          <span class="wood-plaque">⭐ ${totalStars} / 48 Stars</span>
        </div>

        <div class="adv-chapters">
          ${PVE_CHAPTERS.map(
            (ch) => `
            <section class="adv-chapter-card">
              <div class="adv-chapter-head">
                <h3>${ch.title}</h3>
                <small>${ch.subtitle}</small>
              </div>
              <div class="adv-nodes-grid">
                ${ch.nodes
                  .map((node) => {
                    const unlocked = this.pve.isNodeUnlocked(node.id, sandbox)
                    const rec = this.pve.data.clearedNodes[node.id]
                    const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '☆☆☆'
                    const lead = node.enemies[0]
                    const rewardText = rec
                      ? `Repeat: +${node.repeatShards} 🌙`
                      : `First: +${node.firstClearShards} 🌙${node.firstClearTickets ? ` +${node.firstClearTickets} 🎫` : ''}`

                    return `
                      <div class="adv-node-card${node.boss ? ' is-boss' : ''}${!unlocked ? ' is-locked' : ''}">
                        <img class="adv-portrait" src="${assetUrl(`/pve-portraits/${lead.chimeraId}.png`)}" alt="${lead.name}" />
                        <div class="adv-node-info">
                          <strong>${node.title}</strong>
                          <small>${node.subtitle}</small>
                          <div class="adv-node-meta">
                            <span class="adv-stars">${stars}</span>
                            <span>${rewardText}</span>
                          </div>
                        </div>
                        <button type="button" class="glossy-btn ${node.boss ? 'is-crimson' : 'is-play'} adv-play-btn" data-node-id="${node.id}" ${!unlocked ? 'disabled' : ''}>
                          ${unlocked ? 'Battle' : 'Locked'}
                        </button>
                      </div>
                    `
                  })
                  .join('')}
              </div>
            </section>
          `,
          ).join('')}
        </div>
      </div>
    `

    this.root.querySelectorAll<HTMLButtonElement>('.adv-play-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.nodeId
        const node = PVE_CHAPTERS.flatMap((c) => c.nodes).find((n) => n.id === id)
        if (node) this.onStartNode?.(node)
      })
    })
  }
}
