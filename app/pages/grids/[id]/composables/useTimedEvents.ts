import type { TimedEvent, TimedEventTarget } from '#shared/schemas/grid'
import { boxName } from '#shared/utils/clock'
import { useTokens } from './useTokens'

/** Timed events of the open grid, with words for what each one is tied to. */
export function useTimedEvents() {
  const gridStore = useGridStore()
  const library = useLibraryStore()
  const { tokenById } = useTokens()

  /** "Square C3: Old mill", "Every River square", "Wolf 1". */
  function targetName(target: TimedEventTarget): string {
    switch (target.kind) {
      case 'square': {
        const title = gridStore.square(target.square).title
        return `Square ${target.square}${title ? `: ${title}` : ''}`
      }
      case 'biome':
        return `Every ${library.biomeById.get(target.biomeId)?.name ?? 'unknown biome'} square`
      case 'token':
        return tokenById.value.get(target.tokenId)?.name ?? 'A removed token'
    }
  }

  /** The name of the clock box an event is at, such as "Hour 6" or "Dusk". */
  function stepLabel(event: TimedEvent): string {
    const clock = gridStore.grid?.clock
    return clock ? boxName(event.step, clock) : String(event.step)
  }

  return { targetName, stepLabel }
}
