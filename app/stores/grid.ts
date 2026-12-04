import { defineStore } from 'pinia'
import {
  PARTY_TOKEN_ID,
  ROLL_HISTORY_LIMIT,
  tokenSchema,
  type Grid,
  type RollRecord,
  type Square,
  type Token,
} from '#shared/schemas/grid'
import { moveToken as moved, nextMonsterNumber, stampTrail } from '#shared/utils/tokens'
import { resizeSquares, resizeTokens, type GridEdge } from '#shared/utils/resize'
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
    const tokens = resizeTokens(g.tokens, g, edge, count)
    Object.assign(g, result.size, { squares: result.squares, tokens })
    scheduleSave()
    return true
  }

  // Tokens: the party, monsters and one-off markers on the grid.

  /** Replaces the token list. Does nothing if nothing changed, so Undo skips it. */
  function setTokens(next: Token[], options?: ChangeOptions): void {
    const g = grid.value
    if (!g || JSON.stringify(next) === JSON.stringify(g.tokens)) return
    record(g, options)
    g.tokens = next
    scheduleSave()
  }

  const token = (id: string) => grid.value?.tokens.find((t) => t.id === id)

  function updateToken(id: string, change: (token: Token) => Token, options?: ChangeOptions): void {
    const g = grid.value
    if (g)
      setTokens(
        g.tokens.map((t) => (t.id === id ? change(t) : t)),
        options,
      )
  }

  function addToken(fields: Omit<Token, 'hidden' | 'history' | 'trail'>): Token | undefined {
    const g = grid.value
    if (!g || token(fields.id)) return undefined
    const added = tokenSchema.parse(fields)
    setTokens([...g.tokens, added])
    return added
  }

  const placeParty = (square: string) => addToken({ id: PARTY_TOKEN_ID, kind: 'party', square })

  /** Places the next free copy of a monster type, or returns undefined if all are placed. */
  function placeMonster(typeId: string, square: string): Token | undefined {
    const g = grid.value
    const type = useLibraryStore().monsterById.get(typeId)
    if (!g || !type) return undefined
    const number = nextMonsterNumber(g.tokens, typeId, type.maxCount)
    if (!number) return undefined
    return addToken({ id: `${typeId}-${number}`, kind: 'monster', typeId, number, square })
  }

  function placeCustom(
    fields: { name: string; letters: string; color: string },
    square: string,
  ): Token | undefined {
    return addToken({ id: `custom-${Date.now().toString(36)}`, kind: 'custom', ...fields, square })
  }

  function removeToken(id: string): void {
    const g = grid.value
    if (g) setTokens(g.tokens.filter((t) => t.id !== id))
  }

  /** Moves a token, stamping the move (and its trail, if its type leaves one) with the clock. */
  function moveToken(id: string, to: string): void {
    const g = grid.value
    if (!g) return
    const leavesTrail = (t: Token) =>
      t.kind === 'monster' &&
      Boolean(useLibraryStore().monsterById.get(t.typeId ?? '')?.leavesTrail)
    updateToken(id, (t) => moved(t, to, g.clock.current, leavesTrail(t)))
  }

  /** Adds a square to a trail laid by hand, oldest first, and stamps the whole trail again. */
  function extendTrail(id: string, square: string): void {
    const g = grid.value
    if (!g) return
    updateToken(id, (t) => ({
      ...t,
      trail: stampTrail([...t.trail.map((s) => s.square), square], g.clock.current),
    }))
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
    token,
    updateToken,
    placeParty,
    placeMonster,
    placeCustom,
    removeToken,
    moveToken,
    extendTrail,
    addRoll,
    undo,
    redo,
    canUndo,
    canRedo,
    save,
    flush,
  }
})
