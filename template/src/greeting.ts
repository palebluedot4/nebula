/** Returns a greeting. A placeholder that the first real module replaces. */
export function greeting(name: string): string {
  return `Hello, ${name.trim() || "world"}!`;
}
