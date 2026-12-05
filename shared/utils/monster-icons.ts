// Icons a monster type can show on its tokens. Drawn for Grid Explorer on a 24 × 24 grid,
// as outlines (stroke 2, round ends), so they read at token size on any color.

export const MONSTER_ICON_IDS = [
  'wolf',
  'spider',
  'bat',
  'serpent',
  'skull',
  'ghost',
  'eye',
  'tentacle',
  'horns',
  'claws',
] as const

export type MonsterIconId = (typeof MONSTER_ICON_IDS)[number]

export interface MonsterIcon {
  id: MonsterIconId
  /** The icon's name in words, for labels and screen readers. */
  label: string
  /** SVG path data on a 24 × 24 grid. */
  paths: readonly string[]
}

/** A circle as path data, so every icon is paths only. */
function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
}

export const MONSTER_ICONS: readonly MonsterIcon[] = [
  {
    id: 'wolf',
    label: 'Wolf',
    paths: ['M4 3l4 5h8l4-5v8l-3 4-2 6h-6l-2-6-3-4z', 'M9 12h.01', 'M15 12h.01', 'M11 18h2'],
  },
  {
    id: 'spider',
    label: 'Spider',
    paths: [
      circle(12, 9, 2),
      circle(12, 15, 3),
      'M10 8L6 4L3 5',
      'M10 10L5 9L2 11',
      'M10 13L6 15L4 19',
      'M10 15L7 19L7 22',
      'M14 8l4-4 3 1',
      'M14 10l5-1 3 2',
      'M14 13l4 2 2 4',
      'M14 15l3 4v3',
    ],
  },
  {
    id: 'bat',
    label: 'Bat',
    paths: [
      'M12 9l-1.5-3L9 9c-2-1-4-2-7-2 1 2 1 5 0 8 2-1 4 0 5 2 1-1 3-2 4 0l1 2 1-2c1-2 3-1 4 0 1-2 3-3 5-2-1-3-1-6 0-8-3 0-5 1-7 2l-1.5-3z',
    ],
  },
  {
    id: 'serpent',
    label: 'Serpent',
    paths: [
      'M17 6H8a2.5 2.5 0 0 0 0 5h8a2.5 2.5 0 0 1 0 5H7a2.5 2.5 0 0 0 0 5h11',
      'M17 4h2a2 2 0 0 1 0 4h-2z',
      'M21 6h2',
    ],
  },
  {
    id: 'skull',
    label: 'Skull',
    paths: [
      'M12 3a8 8 0 0 0-8 8c0 3 1.5 5 4 6v4h8v-4c2.5-1 4-3 4-6a8 8 0 0 0-8-8z',
      circle(9, 11, 1.5),
      circle(15, 11, 1.5),
      'M10 21v-2',
      'M14 21v-2',
    ],
  },
  {
    id: 'ghost',
    label: 'Ghost',
    paths: [
      'M5 21V10a7 7 0 0 1 14 0v11l-2.5-2-2.5 2-2-2-2 2-2.5-2z',
      'M9.5 10h.01',
      'M14.5 10h.01',
    ],
  },
  {
    id: 'eye',
    label: 'Eye',
    paths: [
      'M2 13s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z',
      circle(12, 13, 3),
      'M12 7V3',
      'M7 8.5L5 5',
      'M17 8.5L19 5',
    ],
  },
  {
    id: 'tentacle',
    label: 'Tentacle',
    paths: [
      'M4 22c0-5 3-7.5 6.5-9.5S15 8 13.5 5c-1-2-4-1.5-3.5.5.3 1.2 1.6 1.5 2.4.8',
      'M10 22c0-3.5 2.5-5.5 5-7s4.5-4.5 3.5-8.5C17.5 3 15 2 12.5 2.5',
      'M8 18.5h.01',
      'M11.5 15.5h.01',
      'M15 12h.01',
    ],
  },
  {
    id: 'horns',
    label: 'Horned head',
    paths: [
      'M7 10a5 5 0 0 1 10 0v3c0 4-2.5 7-5 8-2.5-1-5-4-5-8z',
      'M7.5 8C5 7 3.5 5 4 2c1.5 2 3.5 3 5 3.5',
      'M16.5 8C19 7 20.5 5 20 2c-1.5 2-3.5 3-5 3.5',
      'M9 12l2 1',
      'M15 12l-2 1',
      'M10.5 17h3',
    ],
  },
  {
    id: 'claws',
    label: 'Claw marks',
    paths: ['M6 3c3 5 3 12-1 18', 'M11.5 2c3 6 3 13-1 20', 'M17 3c3 5 3 12-1 18'],
  },
]

const ICONS_BY_ID = new Map(MONSTER_ICONS.map((icon) => [icon.id, icon]))

/** An icon by its id, or undefined for none or an unknown id. */
export function monsterIcon(id: string | undefined): MonsterIcon | undefined {
  return id ? ICONS_BY_ID.get(id as MonsterIconId) : undefined
}
