import { CareerGoalsStore, type GoalCategory } from '../meta/careerGoals'

export interface CareerGoalsCallbacks {
  onRewardShards: (shards: number, label: string) => void
  onToast: (msg: string) => void
}

const TABS: Array<{ id: GoalCategory; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'act1', label: 'Act I · Dec' },
  { id: 'act2', label: 'Act II · Q1' },
  { id: 'act3', label: 'Act III · 2027' },
  { id: 'custom', label: 'Custom' },
]

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export class CareerGoalsModal {
  private readonly host: HTMLElement
  private readonly store: CareerGoalsStore
  private readonly cb: CareerGoalsCallbacks
  private activeTab: GoalCategory = 'daily'

  constructor(host: HTMLElement, store: CareerGoalsStore, cb: CareerGoalsCallbacks) {
    this.host = host
    this.store = store
    this.cb = cb
  }

  open(initialTab?: GoalCategory): void {
    if (initialTab) this.activeTab = initialTab
    this.store.rolloverDailyIfNeeded()
    this.render()
    this.host.classList.remove('hidden')
  }

  close(): void {
    this.host.classList.add('hidden')
  }

  private render(): void {
    const prog = this.store.getCampaignProgress()
    const usdPct = Math.min(100, Math.round((this.store.state.monthlyUsd / this.store.state.targetUsd) * 100))
    const items = this.store.getByCategory(this.activeTab)

    const tabsHtml = TABS.map((t) => {
      const active = t.id === this.activeTab ? ' active' : ''
      return `<button type="button" class="cg-tab${active}" data-tab="${t.id}">${t.label}</button>`
    }).join('')

    const listHtml =
      items.length === 0
        ? `<div class="cg-empty">No custom goals yet. Add your next interview, test, or milestone below!</div>`
        : items
            .map((g) => {
              const done = this.store.isCompleted(g)
              const bossCls = g.isBoss ? ' cg-boss' : ''
              const doneCls = done ? ' cg-done' : ''
              const deadlineHtml = g.deadline ? `<span class="cg-deadline">${esc(g.deadline)}</span>` : ''
              const delHtml = g.custom
                ? `<button type="button" class="cg-del-btn" data-del="${g.id}" title="Delete">✕</button>`
                : ''
              return `
                <div class="cg-card${bossCls}${doneCls}">
                  <button type="button" class="cg-check-btn" data-toggle="${g.id}" aria-label="Toggle ${esc(g.title)}">
                    ${done ? '✓' : ''}
                  </button>
                  <div class="cg-card-body">
                    <div class="cg-card-head">
                      <span class="cg-card-title">${esc(g.title)}</span>
                      ${deadlineHtml}
                    </div>
                    <div class="cg-card-desc">${esc(g.detail)}</div>
                  </div>
                  <div class="cg-card-right">
                    <span class="cg-reward">+${g.rewardShards} 🌙</span>
                    ${delHtml}
                  </div>
                </div>
              `
            })
            .join('')

    const customFormHtml =
      this.activeTab === 'custom'
        ? `
          <form id="cg-add-form" class="cg-add-form">
            <input id="cg-new-title" class="cg-input" type="text" placeholder="Goal title (e.g., Alignerr Bio Test)" maxlength="80" required />
            <div class="cg-form-row">
              <input id="cg-new-deadline" class="cg-input" type="text" placeholder="Due (e.g., Dec 20)" maxlength="24" />
              <select id="cg-new-reward" class="cg-input">
                <option value="50">+50 🌙 Small</option>
                <option value="100" selected>+100 🌙 Medium</option>
                <option value="200">+200 🌙 Major</option>
              </select>
              <button type="submit" class="wood-pill wood-pill-gold">+ Add</button>
            </div>
            <input id="cg-new-detail" class="cg-input" type="text" placeholder="Optional note or next action..." maxlength="140" />
          </form>
        `
        : ''

    this.host.innerHTML = `
      <div class="wood-modal-card cg-modal-card">
        <div class="pile-modal-head">
          <div>
            <h3>🎯 Career Questlog &amp; Roadmap</h3>
            <div class="cg-sub">Offline Goal Tracker · Rewards real Sanctuary Moonshards</div>
          </div>
          <button type="button" id="cg-close-btn" class="wood-pill">Close</button>
        </div>

        <div class="cg-hud-row">
          <div class="cg-stat-box">
            <span class="cg-stat-lbl">Daily Streak</span>
            <span class="cg-stat-val">🔥 ${this.store.state.dailyStreak}d</span>
          </div>
          <div class="cg-stat-box cg-stat-wide">
            <div class="cg-stat-top">
              <span class="cg-stat-lbl">Roadmap Progress</span>
              <span class="cg-stat-val">${prog.done}/${prog.total} (${prog.pct}%)</span>
            </div>
            <div class="cg-bar"><div class="cg-bar-fill" style="width:${prog.pct}%"></div></div>
          </div>
          <div class="cg-stat-box cg-stat-wide">
            <div class="cg-stat-top">
              <span class="cg-stat-lbl">Monthly Cashflow</span>
              <span class="cg-stat-val">$${this.store.state.monthlyUsd} / $${this.store.state.targetUsd}</span>
            </div>
            <div class="cg-bar"><div class="cg-bar-fill cg-bar-good" style="width:${usdPct}%"></div></div>
            <div class="cg-usd-btns">
              <button type="button" class="cg-mini-btn" data-usd="-100">-$100</button>
              <button type="button" class="cg-mini-btn" data-usd="100">+$100</button>
              <button type="button" class="cg-mini-btn" data-usd="250">+$250</button>
            </div>
          </div>
        </div>

        <div class="cg-tabs">${tabsHtml}</div>
        ${customFormHtml}
        <div class="cg-list">${listHtml}</div>

        <div class="cg-footer">
          <button type="button" id="cg-export-btn" class="cg-mini-btn">Export Backup</button>
          <button type="button" id="cg-import-btn" class="cg-mini-btn">Import Backup</button>
        </div>
      </div>
    `

    this.bindEvents()
  }

  private bindEvents(): void {
    this.host.querySelector('#cg-close-btn')?.addEventListener('click', () => this.close())
    this.host.addEventListener('click', (e) => {
      if (e.target === this.host) this.close()
    })

    this.host.querySelectorAll<HTMLButtonElement>('.cg-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as GoalCategory | undefined
        if (tab) {
          this.activeTab = tab
          this.render()
        }
      })
    })

    this.host.querySelectorAll<HTMLButtonElement>('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggle
        if (!id) return
        const res = this.store.toggleGoal(id)
        if (res.completed && res.rewardShards > 0 && res.goal) {
          this.cb.onRewardShards(res.rewardShards, res.goal.title)
        }
        this.render()
      })
    })

    this.host.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.del
        if (!id) return
        this.store.deleteCustomGoal(id)
        this.cb.onToast('Removed custom goal.')
        this.render()
      })
    })

    this.host.querySelectorAll<HTMLButtonElement>('[data-usd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.usd || 0)
        const next = this.store.adjustMonthlyUsd(delta)
        this.cb.onToast(`Monthly cashflow updated: $${next} / $${this.store.state.targetUsd}`)
        this.render()
      })
    })

    const form = this.host.querySelector<HTMLFormElement>('#cg-add-form')
    form?.addEventListener('submit', (e) => {
      e.preventDefault()
      const title = this.host.querySelector<HTMLInputElement>('#cg-new-title')?.value ?? ''
      const deadline = this.host.querySelector<HTMLInputElement>('#cg-new-deadline')?.value ?? ''
      const reward = Number(this.host.querySelector<HTMLSelectElement>('#cg-new-reward')?.value ?? 100)
      const detail = this.host.querySelector<HTMLInputElement>('#cg-new-detail')?.value ?? ''
      if (!title.trim()) return
      this.store.addCustomGoal(title, detail, deadline, reward)
      this.cb.onToast('Added custom goal!')
      this.render()
    })

    this.host.querySelector('#cg-export-btn')?.addEventListener('click', async () => {
      const json = this.store.exportJson()
      try {
        await navigator.clipboard?.writeText(json)
        this.cb.onToast('Copied Career Questlog JSON backup to clipboard!')
      } catch {
        window.prompt('Copy your Career Questlog backup JSON:', json)
      }
    })

    this.host.querySelector('#cg-import-btn')?.addEventListener('click', () => {
      const raw = window.prompt('Paste your Career Questlog JSON backup:')
      if (!raw) return
      if (this.store.importJson(raw)) {
        this.cb.onToast('Restored Career Questlog backup!')
        this.render()
      } else {
        this.cb.onToast('Invalid backup JSON.')
      }
    })
  }
}
