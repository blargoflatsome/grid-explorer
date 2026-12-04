import { defineStore } from 'pinia'
import { ROLL_HISTORY_LIMIT, type Grid, type RollRecord, type Square } from '#shared/schemas/grid'
import { resizeSquares, type GridEdge } from '#shared/utils/resize'
import { cleanSquare } from '#shared/utils/square-content'

/** How long after the last change the grid is saved. */
const SAVE_DELAY_MS = 800
/** How many changes Undo can go back. */
const HISTORY_LIMIT = 100

export type SaveState = 'saved' | 'waiting' | 'saving' | 'error'

/** Fields that never change after a grid is made, or that the server sets. */
type FixedField = 'version' | 'id' | 'createdAt' | 'updatedAt'

/** The parts of a grid that Undo and Redo put back: everything you can change. */
type Snapshot = Omit<Grid, FixedField>

export interface ChangeOptions {
  /**
   * Changes in a row with the same key are undone together, such as typing in one field
   * or one paint stroke.
   */
  mergeKey?: string
}

/** The open grid. Every change saves automatically a moment later. */
export const useGridStore = defineStore('grid', () => {
  const grid = ref<Grid>()
  const saveState = ref<SaveState>('saved')
  const saveError = ref('')

  let timer: ReturnType<typeof setTimeout> | undefined
  let saving: Promise<void> | undefined
  let changedWhileSaving = false

  // Undo and Redo: copies of the grid before each change, newest last.
  const past = shallowRef<Snapshot[]>([])
  const future = shallowRef<Snapshot[]>([])
  let lastMergeKey: string | undefined

  async function load(id: string): Promise<void> {
    await flush()
    grid.value = await $fetch<Grid>(`/api/grids/${id}`)
    saveState.value = 'saved'
    saveError.value = ''
    past.value = []
    future.value = []
    lastMergeKey = undefined
  }

  function snapshot(g: Grid): Snapshot {
    const { version: _v, id: _i, createdAt: _c, updatedAt: _u, ...rest } = g
    // A JSON copy, because the grid can hold reactive proxies that structuredClone refuses.
    return JSON.parse(JSON.stringify(rest))
  }

  /** Remembers the grid as it is now, before a change, so Undo can go back to it. */
  function record(g: Grid, options: ChangeOptions = {}): void {
    future.value = []
    if (options.mergeKey && options.mergeKey === lastMergeKey) return
    lastMergeKey = options.mergeKey
    past.value = [...past.value, snapshot(g)].slice(-HISTORY_LIMIT)
  }

  /** Puts back the grid from one end of the history, keeping the current one at the other. */
  function travel(from: typeof past, to: typeof past): { resized: boolean } | undefined {
    const g = grid.value
    const target = from.value.at(-1)
    if (!g || !target) return undefined
    to.value = [...to.value, snapshot(g)]
    from.value = from.value.slice(0, -1)
    lastMergeKey = undefined
    const resized = g.columns !== target.columns || g.rows !== target.rows
    Object.assign(g, target)
    scheduleSave()
    return { resized }
  }

  /** Undoes the last change. Says whether the grid size changed, which moves square labels. */
  const undo = () => travel(past, future)
  const redo = () => travel(future, past)
  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)

  /** What is set on a square, filled in with the grid's default biome. */
  function square(label: string): Square & { biomeId: string } {
    const g = grid.value
    const stored = g?.squares[label] ?? {}
    return { ...stored, biomeId: stored.biomeId ?? g?.defaultBiomeId ?? '' }
  }

  /** Changes some fields of a square. Blank fields are dropped so the file stays small. */
  function updateSquare(label: string, changes: Partial<Square>, options?: ChangeOptions): void {
    updateSquares([label], changes, options)
  }

  /**
   * Changes several squares at once, with one save. Pass a function to work out
   * the changes from each square's current content.
   */
  function updateSquares(
    labels: string[],
    changes: Partial<Square> | ((current: Square & { biomeId: string }) => Partial<Square>),
    options?: ChangeOptions,
  ): void {
    const g = grid.value
    if (!g || !labels.length) return
    const squares = { ...g.squares }
    let changed = false
    for (const label of labels) {
      const patch = typeof changes === 'function' ? changes(square(label)) : changes
      const next = cleanSquare({ ...squares[label], ...patch }, g.defaultBiomeId) ?? {}
      if (JSON.stringify(next) === JSON.stringify(squares[label] ?? {})) continue
      squares[label] = next
      changed = true
    }
    // Picking the value a field already has is not a change, so Undo skips it.
    if (!changed) return
    record(g, options)
    g.squares = Object.fromEntries(
      Object.entries(squares).filter(([, value]) => Object.keys(value).length),
    )
    scheduleSave()
  }

  /**
   * Adds rows or columns at an edge (a positive count) or removes them (a negative count).
   * Square content moves with its square; content in removed rows or columns is dropped.
   */
  function resize(edge: GridEdge, count: number): boolean {
    const g = grid.value
    if (!g) return false
    const result = resizeSquares(g.squares, g, edge, count)
    if (!result) return false
    record(g)
    Object.assign(g, result.size, { squares: result.squares })
    scheduleSave()
    return true
  }

  /** Adds a roll or pick to the grid's history, dropping the oldest past the limit. */
  function addRoll(roll: Omit<RollRecord, 'at'>): void {
    const g = grid.value
    if (!g) return
    record(g)
    g.rolls = [...g.rolls, { ...roll, at: new Date().toISOString() }].slice(-ROLL_HISTORY_LIMIT)
    scheduleSave()
  }

  function scheduleSave(): void {
    saveState.value = 'waiting'
    clearTimeout(timer)
    timer = setTimeout(() => void save(), SAVE_DELAY_MS)
  }

  async function save(): Promise<void> {
    timer = undefined
    if (saving) {
      changedWhileSaving = true
      return saving
    }
    const g = grid.value
    if (!g) return
    saveState.value = 'saving'
    saving = (async () => {
      try {
        const saved = await $fetch<Grid>(`/api/grids/${g.id}`, { method: 'PUT', body: g })
        g.updatedAt = saved.updatedAt
        // A change made during the save has its own save waiting.
        saveState.value = timer || changedWhileSaving ? 'waiting' : 'saved'
        saveError.value = ''
      } catch (error) {
        saveState.value = 'error'
        saveError.value = errorMessage(error)
      } finally {
        saving = undefined
      }
    })()
    await saving
    if (changedWhileSaving) {
      changedWhileSaving = false
      await save()
    }
  }

  /** Saves now if a save is waiting. Call before leaving the page. */
  async function flush(): Promise<void> {
    if (timer) {
      clearTimeout(timer)
      await save()
    } else if (saving) {
      await saving
    }
  }

  const hasUnsavedChanges = computed(() => saveState.value !== 'saved')

  return {
    grid,
    saveState,
    saveError,
    hasUnsavedChanges,
    load,
    square,
    updateSquare,
    updateSquares,
    resize,
    addRoll,
    undo,
    redo,
    canUndo,
    canRedo,
    save,
    flush,
  }
})
