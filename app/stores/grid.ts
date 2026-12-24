import { defineStore } from 'pinia'
import {
  PARTY_TOKEN_ID,
  ROLL_HISTORY_LIMIT,
  tokenSchema,
  type Clock,
  type Grid,
  type Line,
  type Point,
  type RollRecord,
  type Square,
  type TimedEvent,
  type Token,
  type TrackingSettings,
} from '#shared/schemas/grid'
import { resizeLines } from '#shared/utils/lines'
import { advanceClock, rewindClock, withClockSettings } from '#shared/utils/clock'
import {
  applyPlannedMoves,
  moveToken as moved,
  nextMonsterNumber,
  stampTrail,
  tokenLook,
} from '#shared/utils/tokens'
import {
  resizeLog,
  resizeSquares,
  resizeTimedEvents,
  resizeTokens,
  type GridEdge,
} from '#shared/utils/resize'
import { cleanSquare } from '#shared/utils/square-content'
import { withoutTable } from '#shared/utils/library'
import type { EncounterTable } from '#shared/schemas/library'
import { resetToStart as startState, resizeStart, saveStart } from '#shared/utils/start'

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
    Object.assign(g, result.size, {
      squares: result.squares,
      tokens: resizeTokens(g.tokens, g, edge, count),
      timedEvents: resizeTimedEvents(g.timedEvents, g, edge, count),
      log: resizeLog(g.log, g, edge, count),
      lines: resizeLines(g.lines, edge, count),
      start: resizeStart(g.start, g, edge, count),
    })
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
    const number = nextMonsterNumber(g.tokens, typeId)
    return addToken({ id: `${typeId}-${number}`, kind: 'monster', typeId, number, square })
  }

  function placeCustom(
    fields: { name: string; letters: string; color: string },
    square: string,
  ): Token | undefined {
    return addToken({ id: `custom-${Date.now().toString(36)}`, kind: 'custom', ...fields, square })
  }

  /** Removes a token and the timed events tied to it. */
  function removeToken(id: string): void {
    const g = grid.value
    if (!g || !token(id)) return
    record(g)
    g.tokens = g.tokens.filter((t) => t.id !== id)
    g.timedEvents = g.timedEvents.filter(
      (e) => !(e.target.kind === 'token' && e.target.tokenId === id),
    )
    scheduleSave()
  }

  /** Moves a token, stamping the move (and its trail, if its type leaves one) with the clock. */
  /** Whether a token's moves add to its trail: monsters whose type leaves one. */
  const leavesTrail = (t: Token) =>
    t.kind === 'monster' && Boolean(useLibraryStore().monsterById.get(t.typeId ?? '')?.leavesTrail)

  function moveToken(id: string, to: string): void {
    const g = grid.value
    if (!g) return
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
    const stamped = { ...roll, at: new Date().toISOString(), step: g.clock.current }
    g.rolls = [...g.rolls, stamped].slice(-ROLL_HISTORY_LIMIT)
    scheduleSave()
  }

  // The session clock.

  /**
   * Steps the clock one on (logging the step it leaves) or one back (undoing token moves made
   * at the step it leaves). Returns false at either end.
   */
  /**
   * Moves the clock a step. Going on, every token with a planned move makes it, stamped with
   * the new step, so going back a step undoes it. Returns the ids of the tokens that moved,
   * or false if the clock could not move.
   */
  function stepClock(delta: 1 | -1): string[] | false {
    const g = grid.value
    if (!g) return false
    const types = useLibraryStore().monsterById
    const next = delta > 0 ? advanceClock(g, (t) => tokenLook(t, types).name) : rewindClock(g)
    if (!next) return false
    record(g)
    Object.assign(g, next)
    const moved = delta > 0 ? g.tokens.filter((t) => t.plannedMove).map((t) => t.id) : []
    if (moved.length) g.tokens = applyPlannedMoves(g.tokens, g.clock.current, leavesTrail)
    scheduleSave()
    return moved
  }

  function setClockSettings(settings: Pick<Clock, 'unit' | 'length' | 'deadline'>): void {
    const g = grid.value
    if (!g) return
    const clock = withClockSettings(g.clock, settings)
    if (JSON.stringify(clock) === JSON.stringify(g.clock)) return
    record(g)
    g.clock = clock
    scheduleSave()
  }

  // The starting setup: token positions, trails and the clock step, saved to come back to.

  function saveStartingSetup(): void {
    const g = grid.value
    if (!g) return
    record(g)
    g.start = saveStart(g)
    scheduleSave()
  }

  /** Puts tokens and the clock back as saved. Squares, lines and notes stay as they are. */
  function resetToStart(): boolean {
    const g = grid.value
    if (!g?.start) return false
    record(g)
    Object.assign(g, startState(g, g.start))
    scheduleSave()
    return true
  }

  /**
   * Replaces the grid's own encounter tables. Squares that used a table that is gone lose it.
   */
  function setGridTables(tables: EncounterTable[]): void {
    const g = grid.value
    if (!g || JSON.stringify(tables) === JSON.stringify(g.encounterTables)) return
    record(g)
    const kept = new Set(tables.map((t) => t.id))
    let squares = g.squares
    for (const old of g.encounterTables) {
      if (!kept.has(old.id)) squares = withoutTable(squares, old.id)
    }
    g.squares = squares
    g.encounterTables = tables
    scheduleSave()
  }

  function setTracking(settings: TrackingSettings): void {
    const g = grid.value
    if (!g || JSON.stringify(settings) === JSON.stringify(g.tracking)) return
    record(g)
    g.tracking = settings
    scheduleSave()
  }

  // Lines drawn over the grid.

  function addLine(styleId: string, points: Point[]): Line | undefined {
    const g = grid.value
    if (!g || points.length < 2) return undefined
    const line = { id: `line-${Date.now().toString(36)}`, styleId, points }
    record(g)
    g.lines = [...g.lines, line]
    scheduleSave()
    return line
  }

  function updateLine(id: string, change: Partial<Omit<Line, 'id'>>): void {
    const g = grid.value
    const line = g?.lines.find((l) => l.id === id)
    if (!g || !line) return
    const next = { ...line, ...change }
    if (JSON.stringify(next) === JSON.stringify(line)) return
    record(g)
    g.lines = g.lines.map((l) => (l.id === id ? next : l))
    scheduleSave()
  }

  function removeLine(id: string): void {
    const g = grid.value
    if (!g?.lines.some((l) => l.id === id)) return
    record(g)
    g.lines = g.lines.filter((l) => l.id !== id)
    scheduleSave()
  }

  function addTimedEvent(fields: Omit<TimedEvent, 'id'>): void {
    const g = grid.value
    if (!g) return
    record(g)
    g.timedEvents = [...g.timedEvents, { ...fields, id: `event-${Date.now().toString(36)}` }]
    scheduleSave()
  }

  function removeTimedEvent(id: string): void {
    const g = grid.value
    if (!g) return
    record(g)
    g.timedEvents = g.timedEvents.filter((e) => e.id !== id)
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
    stepClock,
    setClockSettings,
    setTracking,
    setGridTables,
    saveStartingSetup,
    resetToStart,
    addLine,
    updateLine,
    removeLine,
    addTimedEvent,
    removeTimedEvent,
    undo,
    redo,
    canUndo,
    canRedo,
    save,
    flush,
  }
})
