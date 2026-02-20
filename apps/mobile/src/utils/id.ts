/**
 * Generates a unique ID combining timestamp + random suffix.
 * No external dependency needed for basic usage.
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${timestamp}-${rand}`;
}
