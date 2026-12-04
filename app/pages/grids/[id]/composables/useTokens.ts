import type { Token } from '#shared/schemas/grid'
import { tokenLook, type TokenLook } from '#shared/utils/tokens'
import { readableTextColor } from '../utils/color'

/** A token with its name, letters and colors worked out, as the map and panels show it. */
export interface ShownToken extends TokenLook {
  token: Token
  textColor: string
}

/** The open grid's tokens with how each one looks. */
export function useTokens() {
  const gridStore = useGridStore()
  const library = useLibraryStore()

  const tokens = computed<ShownToken[]>(() =>
    (gridStore.grid?.tokens ?? []).map((token) => {
      const look = tokenLook(token, library.monsterById)
      return { ...look, token, textColor: readableTextColor(look.color) }
    }),
  )
  const tokenById = computed(() => new Map(tokens.value.map((t) => [t.token.id, t])))

  return { tokens, tokenById }
}
