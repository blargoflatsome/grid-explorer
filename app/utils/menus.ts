import { dieSchema, type Die } from '#shared/schemas/library'

/** USelect cannot hold an empty value, so "none" stands for it in menus. */
export const NONE = 'none'

/** A die as it is shown: d6, or "pick one" for one entry at random. */
export const dieName = (die: Die) => (die === 'pick' ? 'pick one' : die)

/** Menu items for every die. */
export const DIE_ITEMS = dieSchema.options.map((die) => ({
  label: die === 'pick' ? 'Pick one at random' : die,
  value: die,
}))
