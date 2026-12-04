import type { Clock, LogEntry, RollRecord, TimedEvent, Token } from '../schemas/grid'
import { undoMovesAt } from './tokens'

/** The singular of a clock unit: hours → hour, watches → watch. Other words stay as typed. */
export function singularUnit(unit: string): string {
  const word = unit.trim()
  if (/(ch|sh|x|ss)es$/i.test(word)) return word.slice(0, -2)
  if (/[^s]s$/i.test(word)) return word.slice(0, -1)
  return word
}

/** "1 hour", "3 hours". */
export function countUnits(count: number, unit: string): string {
  return `${count} ${Math.abs(count) === 1 ? singularUnit(unit) : unit.trim()}`
}

/** The name of a clock step: "Hour 3", "Watch 2", "Start" for step 0. */
export function stepName(step: number, unit: string): string {
  if (step === 0) return 'Start'
  const singular = singularUnit(unit)
  const name = `${singular.charAt(0).toUpperCase()}${singular.slice(1)}`
  return step < 0 ? `${countUnits(-step, unit)} before the start` : `${name} ${step}`
}

/** True when the clock has a deadline and has reached its final box. */
export function deadlineReached(clock: Clock): boolean {
  return Boolean(clock.deadline) && clock.current >= clock.length
}

/** The name of a box on the clock: the deadline's label for the final box, else "Hour 3". */
export function boxName(step: number, clock: Clock): string {
  return clock.deadline && step === clock.length ? clock.deadline.label : stepName(step, clock.unit)
}

/** The part of a grid the clock reads and changes. */
export interface ClockState {
  clock: Clock
  tokens: Token[]
  rolls: RollRecord[]
  log: LogEntry[]
}

/** Where every token is now and the rolls made at a step, for the session log. */
export function logStep(
  step: number,
  tokens: readonly Token[],
  rolls: readonly RollRecord[],
  nameOf: (token: Token) => string,
): LogEntry {
  return {
    step,
    positions: tokens.map((t) => ({
      tokenId: t.id,
      name: nameOf(t),
      square: t.square,
      hidden: t.hidden,
    })),
    rolls: rolls.filter((r) => r.step === step),
  }
}

/**
 * Moves the clock one step on, logging the step it leaves. Returns undefined at the end.
 */
export function advanceClock(
  state: ClockState,
  nameOf: (token: Token) => string,
): Pick<ClockState, 'clock' | 'log'> | undefined {
  const { clock } = state
  if (clock.current >= clock.length) return undefined
  return {
    clock: { ...clock, current: clock.current + 1 },
    log: [
      ...state.log.filter((e) => e.step < clock.current),
      logStep(clock.current, state.tokens, state.rolls, nameOf),
    ],
  }
}

/**
 * Moves the clock one step back. Token moves made at the step it leaves are undone, and the
 * log entry of the step it goes back to is removed, since that step is open again.
 * Returns undefined at the start.
 */
export function rewindClock(
  state: ClockState,
): Pick<ClockState, 'clock' | 'tokens' | 'log'> | undefined {
  const { clock } = state
  if (clock.current <= 0) return undefined
  const back = clock.current - 1
  return {
    clock: { ...clock, current: back },
    tokens: state.tokens.map((t) => undoMovesAt(t, clock.current)),
    log: state.log.filter((e) => e.step < back),
  }
}

/** The clock with new settings. The current step is kept, but never past the new length. */
export function withClockSettings(
  clock: Clock,
  settings: Pick<Clock, 'unit' | 'length' | 'deadline'>,
): Clock {
  return { ...settings, current: Math.min(clock.current, settings.length) }
}

/** The timed events tied to one clock step. */
export function timedEventsAt(events: readonly TimedEvent[], step: number): TimedEvent[] {
  return events.filter((e) => e.step === step)
}

/** Whether a timed event belongs to a square of a biome, or to a token. */
export function timedEventIsFor(
  event: TimedEvent,
  on: { square?: string; biomeId?: string; tokenId?: string },
): boolean {
  switch (event.target.kind) {
    case 'square':
      return event.target.square === on.square
    case 'biome':
      return event.target.biomeId === on.biomeId
    case 'token':
      return event.target.tokenId === on.tokenId
  }
}
