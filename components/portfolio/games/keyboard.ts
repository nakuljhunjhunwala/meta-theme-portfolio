/**
 * True when a key press is not meant for the game: a browser shortcut
 * (Ctrl/Cmd/Alt + key) or typing in a form field.
 */
export function isNotGameKey(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true
  const target = e.target
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
}

/** Space on a focused button should press that button, not also trigger the game's shortcut. */
export function isSpaceOnButton(e: KeyboardEvent): boolean {
  return e.key === " " && e.target instanceof HTMLElement && e.target.tagName === "BUTTON"
}
