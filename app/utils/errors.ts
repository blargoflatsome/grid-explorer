/** A readable message from a failed $fetch or useFetch call. */
export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const e = error as {
      data?: { statusMessage?: string; message?: string }
      statusMessage?: string
      message?: string
    }
    return (
      e.data?.statusMessage ??
      e.statusMessage ??
      e.data?.message ??
      e.message ??
      'Something went wrong'
    )
  }
  return 'Something went wrong'
}
