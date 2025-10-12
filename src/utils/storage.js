const ENTRY_STORAGE_KEY = 'dev-journal.entries'
const DRAFT_STORAGE_KEY = 'dev-journal.draft'

function safeParse(value, fallback) {
  if (!value) return fallback
  try {
    return JSON.parse(value)
  } catch (error) {
    console.warn('Failed to parse stored value', error)
    return fallback
  }
}

function getStorage() {
  if (typeof window === 'undefined') return null
  return window.localStorage
}

export function loadEntries() {
  const storage = getStorage()
  if (!storage) return []
  return safeParse(storage.getItem(ENTRY_STORAGE_KEY), [])
}

export function saveEntries(entries) {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(ENTRY_STORAGE_KEY, JSON.stringify(entries))
}

export function loadDraft() {
  const storage = getStorage()
  if (!storage) return null
  return safeParse(storage.getItem(DRAFT_STORAGE_KEY), null)
}

export function saveDraft(draft) {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
}

export function clearDraft() {
  const storage = getStorage()
  if (!storage) return
  storage.removeItem(DRAFT_STORAGE_KEY)
}
