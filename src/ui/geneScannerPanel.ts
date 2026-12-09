import { AXIE_CLASSES, type CustomAxieRecord, type RosterStore } from '../engine'
import {
  GENE_PART_SLOTS,
  GENE_SCANNER_MIN_BOND_LEVEL,
  MAX_BREED_COUNT,
  canViewRecessiveGenes,
  ensureAxieGenes,
  formatGenePartLabel,
  isPureSixOfSix,
} from '../systems'

const SLOT_TITLES: Record<(typeof GENE_PART_SLOTS)[number], string> = {
  eyes: 'Eyes',
  ears: 'Ears',
  horn: 'Horn',
  mouth: 'Mouth',
  back: 'Back',
  tail: 'Tail',
}

export function renderGeneScannerHtml(
  rec: CustomAxieRecord,
  bondLevel: number,
  sandbox: boolean,
  roster: RosterStore,
): string {
  const genes = ensureAxieGenes(rec)
  const unlocked = canViewRecessiveGenes(bondLevel, sandbox)
  const breeds = rec.breedCount ?? 0
  const pure = isPureSixOfSix(rec.axieClass, genes)
  const pA = rec.parentIds?.[0] ? roster.get(rec.parentIds[0])?.name ?? rec.parentIds[0] : null
  const pB = rec.parentIds?.[1] ? roster.get(rec.parentIds[1])?.name ?? rec.parentIds[1] : null
  const parentText = pA && pB ? `${pA} × ${pB}` : 'Gen 0 (Wild / Shop)'

  const renderCell = (slot: (typeof GENE_PART_SLOTS)[number], val: string, hidden: boolean) => {
    if (hidden) {
      return '<span class="gene-allele-pill is-hidden">???</span>'
    }
    const { name, cls } = formatGenePartLabel(slot, val, rec.axieClass)
    const color = AXIE_CLASSES[cls]?.color ?? '#94a3b8'
    return `<span class="gene-allele-pill" style="border-left:3px solid ${color}">${name}</span>`
  }

  const rowsHtml = GENE_PART_SLOTS.map((slot) => {
    const triad = genes[slot]
    return `
      <tr>
        <td class="gene-slot-cell">${SLOT_TITLES[slot]}</td>
        <td>${renderCell(slot, triad.d, false)}</td>
        <td>${renderCell(slot, triad.r1, !unlocked)}</td>
        <td>${renderCell(slot, triad.r2, !unlocked)}</td>
      </tr>
    `
  }).join('')

  return `
    <div class="gene-scanner-wrap">
      <div class="gene-scanner-meta">
        <span>🧬 Breeds: <b>${breeds}/${MAX_BREED_COUNT}</b></span>
        <span>${rec.starterAxieId ? '🔒 Starter (Non-Breedable)' : pure ? '✨ Pure 6/6' : 'Hybrid'}</span>
        <span>Parents: <b>${parentText}</b></span>
      </div>
      ${
        unlocked
          ? `<div class="gene-scanner-banner is-unlocked">🧬 Gene Scanner Active ${sandbox ? '(1337 Sandbox)' : `(Bond Lv ${bondLevel} ≥ ${GENE_SCANNER_MIN_BOND_LEVEL})`} · Dominant 37.5% · R1 9.375% · R2 3.125%</div>`
          : `<div class="gene-scanner-banner is-locked">🔒 Reach Bond Lv ${GENE_SCANNER_MIN_BOND_LEVEL} (currently Lv ${bondLevel}) to reveal hidden R1 &amp; R2 recessive genes!</div>`
      }
      <table class="gene-scanner-table">
        <thead>
          <tr>
            <th>Part</th>
            <th>D (37.5%)</th>
            <th>R1 (9.4%)</th>
            <th>R2 (3.1%)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr>
            <td class="gene-slot-cell">Body</td>
            <td><span class="gene-allele-pill">${genes.bodyShape.d.replace(/^body-/, '')}</span></td>
            <td><span class="gene-allele-pill${unlocked ? '' : ' is-hidden'}">${unlocked ? genes.bodyShape.r1.replace(/^body-/, '') : '???'}</span></td>
            <td><span class="gene-allele-pill${unlocked ? '' : ' is-hidden'}">${unlocked ? genes.bodyShape.r2.replace(/^body-/, '') : '???'}</span></td>
          </tr>
          <tr>
            <td class="gene-slot-cell">Color</td>
            <td><span class="gene-allele-pill">#${genes.color.d}</span></td>
            <td><span class="gene-allele-pill${unlocked ? '' : ' is-hidden'}">${unlocked ? `#${genes.color.r1}` : '???'}</span></td>
            <td><span class="gene-allele-pill${unlocked ? '' : ' is-hidden'}">${unlocked ? `#${genes.color.r2}` : '???'}</span></td>
          </tr>
        </tbody>
      </table>
      <small class="gene-scanner-note">
        Purebred 6/6 Secret Mutations (33%): Beast+Bug → Mech · Plant+Bird → Dawn · Reptile+Aquatic → Dusk.
      </small>
    </div>
  `
}
