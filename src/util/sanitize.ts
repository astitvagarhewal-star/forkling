// Strips C0/C1 control characters (including ANSI escape sequences) so that
// git-derived data (repo paths, commit subjects) can never inject terminal escapes.
// Keeps \t (0x09) and \n (0x0a), which the logger itself relies on.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g

export function sanitizeForTerminal(text: string): string {
  return text.replace(CONTROL_CHARS, '')
}
