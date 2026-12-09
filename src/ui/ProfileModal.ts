import { MAX_PROFILES, type ProfileStore, type SaveProfile } from '../meta'

export class ProfileModal {
  private el: HTMLElement
  private selectedAction: { kind: 'unlock' | 'delete'; profile: SaveProfile } | null = null
  private createOpen = false
  private errorMsg = ''

  onProfileActivated?: (profile: SaveProfile) => void

  constructor(
    parent: HTMLElement,
    private store: ProfileStore,
    private dismissible = true,
  ) {
    this.el = document.createElement('div')
    this.el.className = 'pile-modal hidden profile-modal-overlay'
    parent.appendChild(this.el)
  }

  open(dismissible = true) {
    this.dismissible = dismissible
    this.selectedAction = null
    this.createOpen = this.store.profiles.length === 0
    this.errorMsg = ''
    this.render()
    this.el.classList.remove('hidden')
  }

  close() {
    if (!this.dismissible) return
    this.el.classList.add('hidden')
  }

  private render() {
    const profiles = this.store.profiles
    const activeId = this.store.activeProfileId
    const slotsLeft = MAX_PROFILES - profiles.length
    const hasLegacy = this.store.hasLegacyUnsavedData()

    this.el.innerHTML = `
      <div class="wood-modal-card profile-modal-card">
        <div class="pile-modal-head">
          <h3>👤 Save Profiles (${profiles.length}/${MAX_PROFILES})</h3>
          ${this.dismissible ? '<button type="button" id="prof-close-btn" class="wood-pill">Close</button>' : '<span class="wood-plaque">PIN Protected</span>'}
        </div>

        <p class="profile-sub">Create up to ${MAX_PROFILES} independent save files, each locked with your 4-digit PIN.</p>

        ${this.errorMsg ? `<div class="profile-error">${this.errorMsg}</div>` : ''}

        ${
          this.selectedAction
            ? `
          <div class="profile-pin-box">
            <strong>
              ${
                this.selectedAction.kind === 'delete'
                  ? `🗑️ Confirm Delete "${this.selectedAction.profile.name}"`
                  : `🔓 Unlock "${this.selectedAction.profile.name}"`
              }
            </strong>
            <small>
              ${
                this.selectedAction.kind === 'delete'
                  ? 'Enter this profile\'s 4-digit PIN to permanently erase its save file.'
                  : 'Enter your 4-digit PIN to load this save file.'
              }
            </small>
            <input id="prof-pin-verify" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="4-digit PIN" autocomplete="off" />
            <div class="profile-pin-actions">
              <button type="button" id="prof-pin-cancel" class="wood-pill">Cancel</button>
              <button type="button" id="prof-pin-confirm" class="glossy-btn ${this.selectedAction.kind === 'delete' ? 'is-danger' : 'is-play'}">
                ${this.selectedAction.kind === 'delete' ? 'Delete Permanently' : 'Unlock & Load'}
              </button>
            </div>
          </div>
        `
            : ''
        }

        ${
          this.createOpen && slotsLeft > 0
            ? `
          <div class="profile-pin-box">
            <strong>✨ Create New Profile (Slot ${profiles.length + 1}/${MAX_PROFILES})</strong>
            <label class="profile-field">
              <span>Trainer Name</span>
              <input id="prof-new-name" type="text" maxlength="20" placeholder="e.g. Lunacian" />
            </label>
            <label class="profile-field">
              <span>4-Digit Save PIN</span>
              <input id="prof-new-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="4 digits (e.g. 1234)" autocomplete="off" />
            </label>
            ${
              hasLegacy
                ? `
              <label class="settings-row">
                <span>Import existing browser save</span>
                <input id="prof-keep-legacy" type="checkbox" checked />
              </label>
            `
                : ''
            }
            <div class="profile-pin-actions">
              ${profiles.length > 0 ? '<button type="button" id="prof-create-cancel" class="wood-pill">Cancel</button>' : ''}
              <button type="button" id="prof-create-submit" class="glossy-btn is-play">Create Profile</button>
            </div>
          </div>
        `
            : ''
        }

        <div class="profile-slots-grid">
          ${profiles
            .map((p) => {
              const isActive = p.id === activeId && this.store.isSessionUnlocked()
              const dateStr = new Date(p.updatedAt).toLocaleDateString()
              return `
                <div class="profile-slot-card${isActive ? ' is-active' : ''}">
                  <div class="profile-slot-head">
                    <strong>${p.name}</strong>
                    ${isActive ? '<span class="wood-plaque">Active</span>' : '<span class="profile-lock-tag">🔒 PIN</span>'}
                  </div>
                  <small>Last played: ${dateStr}</small>
                  <div class="profile-slot-btns">
                    ${
                      isActive
                        ? '<button type="button" class="wood-pill prof-lock-btn">Lock</button>'
                        : `<button type="button" class="glossy-btn is-play prof-unlock-btn" data-id="${p.id}">Load</button>`
                    }
                    <button type="button" class="wood-pill prof-delete-btn" data-id="${p.id}">🗑️ Delete</button>
                  </div>
                </div>
              `
            })
            .join('')}
          ${
            slotsLeft > 0 && !this.createOpen
              ? `
            <button type="button" id="prof-open-create" class="profile-slot-card profile-add-slot">
              <strong>+ New Profile</strong>
              <small>${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} left</small>
            </button>
          `
              : ''
          }
        </div>
      </div>
    `

    this.el.querySelector('#prof-close-btn')?.addEventListener('click', () => this.close())

    this.el.querySelector('#prof-open-create')?.addEventListener('click', () => {
      this.selectedAction = null
      this.createOpen = true
      this.errorMsg = ''
      this.render()
    })

    this.el.querySelector('#prof-create-cancel')?.addEventListener('click', () => {
      this.createOpen = false
      this.errorMsg = ''
      this.render()
    })

    this.el.querySelector('#prof-create-submit')?.addEventListener('click', () => {
      const name = this.el.querySelector<HTMLInputElement>('#prof-new-name')?.value ?? ''
      const pin = this.el.querySelector<HTMLInputElement>('#prof-new-pin')?.value ?? ''
      const keep = !!this.el.querySelector<HTMLInputElement>('#prof-keep-legacy')?.checked
      const res = this.store.createProfile(name, pin, keep)
      if (!res.ok || !res.profile) {
        this.errorMsg = res.error ?? 'Could not create profile.'
        this.render()
        return
      }
      this.onProfileActivated?.(res.profile)
    })

    this.el.querySelectorAll<HTMLButtonElement>('.prof-unlock-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = this.store.profiles.find((x) => x.id === btn.dataset.id)
        if (!p) return
        this.createOpen = false
        this.selectedAction = { kind: 'unlock', profile: p }
        this.errorMsg = ''
        this.render()
        this.el.querySelector<HTMLInputElement>('#prof-pin-verify')?.focus()
      })
    })

    this.el.querySelectorAll<HTMLButtonElement>('.prof-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = this.store.profiles.find((x) => x.id === btn.dataset.id)
        if (!p) return
        this.createOpen = false
        this.selectedAction = { kind: 'delete', profile: p }
        this.errorMsg = ''
        this.render()
        this.el.querySelector<HTMLInputElement>('#prof-pin-verify')?.focus()
      })
    })

    this.el.querySelector('.prof-lock-btn')?.addEventListener('click', () => {
      this.store.lockSession()
      this.open(false)
    })

    this.el.querySelector('#prof-pin-cancel')?.addEventListener('click', () => {
      this.selectedAction = null
      this.errorMsg = ''
      this.render()
    })

    this.el.querySelector('#prof-pin-confirm')?.addEventListener('click', () => {
      if (!this.selectedAction) return
      const pin = this.el.querySelector<HTMLInputElement>('#prof-pin-verify')?.value ?? ''
      if (this.selectedAction.kind === 'unlock') {
        const res = this.store.unlockProfile(this.selectedAction.profile.id, pin)
        if (!res.ok || !res.profile) {
          this.errorMsg = res.error ?? 'Incorrect PIN.'
          this.render()
          return
        }
        this.onProfileActivated?.(res.profile)
      } else {
        const res = this.store.deleteProfile(this.selectedAction.profile.id, pin)
        if (!res.ok) {
          this.errorMsg = res.error ?? 'Incorrect PIN.'
          this.render()
          return
        }
        if (res.wasActive) {
          window.location.reload()
          return
        }
        this.selectedAction = null
        this.errorMsg = ''
        this.render()
      }
    })
  }
}
