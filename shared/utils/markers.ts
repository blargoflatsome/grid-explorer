import type { Marker } from '../schemas/grid'

/** The small set of symbols a square can show, in the order the menu lists them. */
export const MARKERS: Record<Marker, { symbol: string; label: string }> = {
  encounter: { symbol: '?', label: 'Encounter' },
  interest: { symbol: '+', label: 'Point of interest' },
  danger: { symbol: '!', label: 'Danger' },
  blocked: { symbol: '×', label: 'Blocked' },
}
