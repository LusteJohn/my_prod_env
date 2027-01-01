// Swap these two functions for Supabase calls later.
export function loadPages() {
  try { const p = JSON.parse(localStorage.getItem('book')); return p?.length ? p : null } catch { return null }
}
export function savePages(pages) {
  try { localStorage.setItem('book', JSON.stringify(pages)); return true } catch { return false }
}
