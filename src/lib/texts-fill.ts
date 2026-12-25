/** Puts the values into the names in braces that a text has. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{([a-z0-9_]+)\}/g, (all, name) => String(values[name] ?? all));
}
