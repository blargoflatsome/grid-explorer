import { defineStore } from 'pinia'
import type { Grid, Square } from '#shared/schemas/grid'
import { cleanSquare } from '#shared/utils/square-content'

/** How long after the last change the grid is saved. */
const SAVE_DELAY_MS = 800

export type SaveState = 'saved' | 'waiting' | 'saving' | 'error'

/** The open grid. Every change saves automatically a moment later. */
export const useGridStore = defineStore('grid', () => {
  const grid = ref<Grid>()
  const saveState = ref<SaveState>('saved')
  const saveError = ref('')

  let timer: ReturnType<typeof setTimeout> | undefined
  let saving: Promise<void> | undefined
  let changedWhileSaving = false

  async function load(id: string): Promise<void> {
    await flush()
    grid.value = await $fetch<Grid>(`/api/grids/${id}`)
    saveState.value = 'saved'
    saveError.value = ''
  }

  /** What is set on a square, filled in with the grid's default biome. */
  function square(label: string): Square & { biomeId: string } {
    const g = grid.value
    const stored = g?.squares[label] ?? {}
    return { ...stored, biomeId: stored.biomeId ?? g?.defaultBiomeId ?? '' }
  }

  /** Changes some fields of a square. Blank fields are dropped so the file stays small. */
  function updateSquare(label: string, changes: Partial<Square>): void {
    const g = grid.value
    if (!g) return
    const next = cleanSquare({ ...g.squares[label], ...changes }, g.defaultBiomeId)
    if (next) g.squares[label] = next
    else g.squares = Object.fromEntries(Object.entries(g.squares).filter(([key]) => key !== label))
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
    save,
    flush,
  }
})
