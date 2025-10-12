import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { clearDraft, loadDraft, loadEntries, saveDraft, saveEntries } from './utils/storage'

const TAG_ALL = 'all'

const randomId = () =>
  globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10)

const toTags = (value) =>
  value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

const createEmptyDraft = () => ({
  id: null,
  title: '',
  content: '',
  tagsInput: '',
  createdAt: new Date().toISOString()
})

const normaliseEntry = (entry) => {
  const now = new Date().toISOString()
  return {
    id: entry.id ?? randomId(),
    title: entry.title ?? 'Untitled entry',
    content: entry.content ?? '',
    tags: Array.isArray(entry.tags) ? entry.tags : [],
    createdAt: entry.createdAt ?? entry.updatedAt ?? now,
    updatedAt: entry.updatedAt ?? entry.createdAt ?? now
  }
}

const formatDateTime = (value) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value))

function App() {
  const [entries, setEntries] = useState(() => {
    const stored = loadEntries()
    if (!Array.isArray(stored)) return []
    return stored.map(normaliseEntry)
  })

  const [draft, setDraft] = useState(() => {
    const storedDraft = loadDraft()
    if (!storedDraft) return createEmptyDraft()
    return {
      id: storedDraft.id ?? null,
      title: storedDraft.title ?? '',
      content: storedDraft.content ?? '',
      createdAt: storedDraft.createdAt ?? new Date().toISOString(),
      tagsInput: Array.isArray(storedDraft.tags) ? storedDraft.tags.join(', ') : ''
    }
  })

  const [searchTerm, setSearchTerm] = useState('')
  const [activeTag, setActiveTag] = useState(TAG_ALL)
  const [selectedEntryId, setSelectedEntryId] = useState(null)
  const [lastSavedAt, setLastSavedAt] = useState(null)

  const draftTags = useMemo(() => toTags(draft.tagsInput), [draft.tagsInput])

  useEffect(() => {
    saveEntries(entries)
  }, [entries])

  useEffect(() => {
    const payload = {
      id: draft.id,
      title: draft.title,
      content: draft.content,
      tags: draftTags,
      createdAt: draft.createdAt
    }

    const isEmptyDraft =
      !payload.id &&
      !payload.title &&
      payload.content.trim().length === 0 &&
      payload.tags.length === 0

    if (isEmptyDraft) {
      clearDraft()
      return
    }

    saveDraft(payload)
  }, [draft, draftTags])

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    [entries]
  )

  const tagOptions = useMemo(() => {
    const tagSet = new Set()
    entries.forEach((entry) => {
      entry.tags?.forEach((tag) => tagSet.add(tag))
    })
    return [TAG_ALL, ...Array.from(tagSet).sort((a, b) => a.localeCompare(b))]
  }, [entries])

  const filteredEntries = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return sortedEntries.filter((entry) => {
      const matchesTag = activeTag === TAG_ALL || entry.tags.includes(activeTag)
      const matchesQuery =
        query.length === 0 ||
        entry.title.toLowerCase().includes(query) ||
        entry.content.toLowerCase().includes(query) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(query))
      return matchesTag && matchesQuery
    })
  }, [sortedEntries, activeTag, searchTerm])

  const selectedEntry =
    selectedEntryId != null
      ? entries.find((entry) => entry.id === selectedEntryId) ?? null
      : null

  const handleDraftChange = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      [field]: value
    }))
  }

  const handleResetDraft = () => {
    setDraft(createEmptyDraft())
    clearDraft()
  }

  const handleEditEntry = (entry) => {
    setDraft({
      id: entry.id,
      title: entry.title,
      content: entry.content,
      createdAt: entry.createdAt,
      tagsInput: entry.tags.join(', ')
    })
    setSelectedEntryId(entry.id)
  }

  const handlePublishEntry = () => {
    const trimmedTitle = draft.title.trim()
    const trimmedContent = draft.content.trim()
    if (trimmedTitle.length === 0 && trimmedContent.length === 0) {
      return
    }

    const now = new Date().toISOString()

    if (draft.id) {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === draft.id
            ? {
                ...entry,
                title: trimmedTitle || 'Untitled entry',
                content: draft.content,
                tags: draftTags,
                updatedAt: now
              }
            : entry
        )
      )

      setSelectedEntryId(draft.id)
    } else {
      const newEntry = {
        id: randomId(),
        title: trimmedTitle || 'Untitled entry',
        content: draft.content,
        tags: draftTags,
        createdAt: draft.createdAt ?? now,
        updatedAt: now
      }

      setEntries((prev) => [newEntry, ...prev])
      setSelectedEntryId(newEntry.id)
    }

    setDraft(createEmptyDraft())
    clearDraft()
    setLastSavedAt(now)
  }

  const emptyState = entries.length === 0

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-12 px-6 py-16">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex max-w-fit items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1 text-sm font-medium text-emerald-300 ring-1 ring-emerald-500/50">
            Dev Journal
          </span>
          {lastSavedAt && (
            <span className="text-xs uppercase tracking-wide text-emerald-200/70">
              Last saved {formatDateTime(lastSavedAt)}
            </span>
          )}
        </div>
        <h1 className="text-4xl font-semibold text-white sm:text-5xl">
          Capture your daily learnings, questions, and breakthroughs with Markdown.
        </h1>
        <p className="text-lg text-slate-300 sm:max-w-3xl">
          Draft notes in the editor, preview Markdown live, and revisit previous entries with tag
          and keyword filters. Everything stays local to this browser until you decide to sync it.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-white">
              {draft.id ? 'Edit entry' : 'New entry'}
            </h2>
            {draft.id && (
              <button
                type="button"
                onClick={handleResetDraft}
                className="text-sm text-emerald-300 transition hover:text-emerald-200"
              >
                Start fresh
              </button>
            )}
          </div>

          <label className="grid gap-2 text-sm">
            <span className="text-slate-300">Title</span>
            <input
              value={draft.title}
              placeholder="What did you learn today?"
              onChange={(event) => handleDraftChange('title', event.target.value)}
              className="rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-base text-slate-100 outline-none ring-emerald-500/40 transition focus:border-emerald-500/60 focus:ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="text-slate-300">Tags (comma separated)</span>
            <input
              value={draft.tagsInput}
              placeholder="react, hooks, tailwind"
              onChange={(event) => handleDraftChange('tagsInput', event.target.value)}
              className="rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-base text-slate-100 outline-none ring-emerald-500/40 transition focus:border-emerald-500/60 focus:ring"
            />
          </label>

          <label className="grid gap-2 text-sm">
            <span className="text-slate-300">Markdown content</span>
            <textarea
              value={draft.content}
              placeholder="Write notes, wins, blockers, and resources..."
              onChange={(event) => handleDraftChange('content', event.target.value)}
              rows={12}
              className="rounded-3xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-base text-slate-100 outline-none ring-emerald-500/40 transition focus:border-emerald-500/60 focus:ring"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-slate-400">
              Draft autosaves locally. Publishing will move it into your timeline.
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleResetDraft}
                className="rounded-full border border-slate-800 px-4 py-2 text-sm text-slate-200 transition hover:border-slate-600 hover:text-white"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handlePublishEntry}
                className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-medium text-emerald-900 transition hover:bg-emerald-400"
              >
                {draft.id ? 'Update entry' : 'Publish entry'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-6 shadow-xl">
          <h2 className="text-xl font-semibold text-white">Live Markdown preview</h2>
          <div className="mt-4 min-h-[16rem] rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-sm leading-relaxed text-slate-200">
            {draft.content.trim().length === 0 ? (
              <p className="text-slate-500">
                Start typing in the editor to see Markdown formatting, code blocks, and lists here.
              </p>
            ) : (
              <ReactMarkdown remarkPlugins={[remarkGfm]} className="prose prose-invert">
                {draft.content}
              </ReactMarkdown>
            )}
          </div>
          {draftTags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {draftTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-950/60 p-6 shadow-xl backdrop-blur">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">Journal timeline</h2>
            <p className="text-sm text-slate-400">
              {emptyState
                ? 'Publish your first note to build momentum.'
                : `Review ${filteredEntries.length} of ${entries.length} saved entries.`}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm text-slate-300">
              <span className="hidden sm:inline-block">Search</span>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="keywords, tags..."
                className="bg-transparent text-slate-100 outline-none placeholder:text-slate-500"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {tagOptions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    activeTag === tag
                      ? 'bg-emerald-500 text-emerald-900'
                      : 'border border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {tag === TAG_ALL ? 'All tags' : `#${tag}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {emptyState ? (
          <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center text-slate-400">
            <p className="text-lg font-medium text-slate-200">
              No entries yet—publish your first learning log to get started.
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Draft something above, hit publish, and you will see it appear here instantly.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredEntries.map((entry) => (
              <article
                key={entry.id}
                className={`rounded-3xl border px-5 py-4 transition hover:border-emerald-500/40 hover:bg-slate-900/60 ${
                  selectedEntryId === entry.id
                    ? 'border-emerald-500/60 bg-slate-900/70'
                    : 'border-slate-800 bg-slate-900/40'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{entry.title}</h3>
                    <p className="text-xs text-slate-500">
                      Updated {formatDateTime(entry.updatedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-300">
                  {entry.content.length > 200
                    ? `${entry.content.slice(0, 200)}…`
                    : entry.content || 'No content yet.'}
                </p>

                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => handleEditEntry(entry)}
                    className="rounded-full border border-slate-700 px-4 py-1.5 text-slate-200 transition hover:border-emerald-500/60 hover:text-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEntryId(entry.id)}
                    className="rounded-full border border-transparent px-4 py-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
                  >
                    Preview
                  </button>
                </div>

                {selectedEntry && selectedEntry.id === entry.id && (
                  <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-200">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} className="prose prose-invert">
                      {selectedEntry.content || '*Nothing drafted yet*'}
                    </ReactMarkdown>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default App
