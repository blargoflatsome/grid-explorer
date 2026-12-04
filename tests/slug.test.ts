import { describe, expect, it } from 'vitest'
import { slugify, uniqueSlug } from '#shared/utils/slug'

describe('slugify', () => {
  it('makes a lower-case, dash-separated id', () => {
    expect(slugify('Isle of Mist #2')).toBe('isle-of-mist-2')
    expect(slugify('  Swamp -- Run  ')).toBe('swamp-run')
  })

  it('uses the fallback when nothing is left', () => {
    expect(slugify('!!!')).toBe('grid')
    expect(slugify('!!!', 'item')).toBe('item')
  })

  it('drops accents', () => {
    expect(slugify('Café Ruins')).toBe('cafe-ruins')
  })

  it('falls back to "grid" when nothing is left', () => {
    expect(slugify('!!!')).toBe('grid')
  })
})

describe('uniqueSlug', () => {
  it('keeps a free id and numbers a taken one', () => {
    expect(uniqueSlug('swamp', [])).toBe('swamp')
    expect(uniqueSlug('swamp', ['swamp'])).toBe('swamp-2')
    expect(uniqueSlug('swamp', ['swamp', 'swamp-2'])).toBe('swamp-3')
  })
})
