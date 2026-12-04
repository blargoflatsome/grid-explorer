const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** "4 Dec 2026, 14:09" in the laptop's own date format. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}
