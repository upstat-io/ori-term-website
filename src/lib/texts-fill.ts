/** Puts the values into the names in braces that a text has. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{([a-z0-9_]+)\}/g, (all, name) => String(values[name] ?? all));
}

/** A date as people read it, the same wherever they are. */
export const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
