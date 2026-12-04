import { describe, expect, it } from 'vitest'
import {
  resizeLines,
  samePoint,
  snapPoint,
  squareCentre,
  squaresCrossed,
} from '#shared/utils/lines'

describe('snapPoint', () => {
  it('snaps to the nearest half square', () => {
    expect(snapPoint({ x: 1.3, y: 0.1 })).toEqual({ x: 1.5, y: 0 })
    expect(snapPoint({ x: 2.76, y: 2.24 })).toEqual({ x: 3, y: 2 })
  })

  it('rounds free points instead', () => {
    expect(snapPoint({ x: 1.2345, y: 0.1 }, true)).toEqual({ x: 1.23, y: 0.1 })
  })
})

describe('samePoint and squareCentre', () => {
  it('compares points and finds centres', () => {
    expect(samePoint({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true)
    expect(samePoint({ x: 1, y: 2 }, undefined)).toBe(false)
    expect(squareCentre(1, 2)).toEqual({ x: 1.5, y: 2.5 })
  })
})

describe('squaresCrossed', () => {
  const size = { columns: 4, rows: 4 }

  it('lists the squares between centres in order', () => {
    expect(squaresCrossed([squareCentre(0, 0), squareCentre(2, 0)], size)).toEqual([
      'A1',
      'B1',
      'C1',
    ])
  })

  it('counts both squares along an edge', () => {
    expect(
      squaresCrossed(
        [
          { x: 1, y: 0.5 },
          { x: 1, y: 1.5 },
        ],
        size,
      ),
    ).toEqual(['A1', 'B1', 'A2', 'B2'])
  })

  it('ignores parts off the grid', () => {
    expect(
      squaresCrossed(
        [
          { x: -1, y: 0.5 },
          { x: 0.5, y: 0.5 },
        ],
        size,
      ),
    ).toEqual(['A1'])
  })
})

describe('resizeLines', () => {
  const lines = [
    {
      id: 'l',
      styleId: 'road',
      points: [
        { x: 0.5, y: 0.5 },
        { x: 1.5, y: 0.5 },
      ],
    },
  ]

  it('shifts lines when rows or columns change at the left or top', () => {
    expect(resizeLines(lines, 'left', 1)[0]?.points[0]).toEqual({ x: 1.5, y: 0.5 })
    expect(resizeLines(lines, 'top', -1)[0]?.points[1]).toEqual({ x: 1.5, y: -0.5 })
  })

  it('leaves lines alone at the right or bottom', () => {
    expect(resizeLines(lines, 'right', -1)).toEqual(lines)
  })
})
