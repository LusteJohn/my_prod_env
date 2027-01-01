import { useEffect, useRef, useState } from 'react'
import Page from './components/Page.jsx'
import Editor from './components/Editor.jsx'
import { blankPage, asset, LAYOUTS } from './config.js'
import {
  createPage,
  deletePage as removePage,
  deletePhoto,
  isSupabaseConfigured,
  loadPages,
  supabase,
  updatePage,
  uploadPhoto,
} from './storage.js'

async function shrink(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 700 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare that photo.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not prepare that photo.')), 'image/jpeg', 0.75)
  })
}

function messageOf(error) {
  return error?.message || 'An unexpected error occurred.'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authMode, setAuthMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authStatus, setAuthStatus] = useState('')
  const [pages, setPages] = useState([])
  const [n, setN] = useState(0)
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [turn, setTurn] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const fileRef = useRef(null)
  const slot = useRef(0)
  const savedPages = useRef(new Map())
  const saveTimer = useRef(null)
  const saveQueue = useRef(Promise.resolve())
  const page = pages[n]
  const userId = user?.id
  const canEdit = page?.authorId === userId

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user || null)
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      if (active) {
        setUser(data.session?.user || null)
        setAuthReady(true)
      }
    }).catch(error => {
      if (active) {
        setAuthStatus(`Could not restore your sign-in: ${messageOf(error)}`)
        setAuthReady(true)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    document.body.classList.toggle('editing', editing)
  }, [editing])

  useEffect(() => {
    if (!userId) {
      setPages([])
      setLoaded(false)
      return undefined
    }

    let active = true
    setLoaded(false)
    setStatus('')
    loadPages().then(async rows => {
      const initialPages = rows.length ? rows : [await createPage(blankPage())]
      if (!active) return
      savedPages.current = new Map(initialPages.map(item => [item.id, JSON.stringify(item)]))
      setPages(initialPages)
      setN(0)
      setLoaded(true)
    }).catch(error => {
      if (active) {
        setPages([])
        setStatus(`Could not load pages: ${messageOf(error)}`)
      }
    })

    return () => { active = false }
  }, [userId, loadAttempt])

  async function persistPage(item) {
    if (item.authorId !== userId) throw new Error('You can only edit pages you created.')
    clearTimeout(saveTimer.current)
    const snapshot = JSON.stringify(item)
    const operation = saveQueue.current.catch(() => {}).then(() => updatePage(item))
    saveQueue.current = operation
    await operation
    savedPages.current.set(item.id, snapshot)
    setStatus('Saved to Supabase.')
  }

  useEffect(() => {
    if (!loaded || !userId) return undefined
    const changedPages = pages.filter(item =>
      item.id && JSON.stringify(item) !== savedPages.current.get(item.id))
    if (!changedPages.length) return undefined

    saveTimer.current = setTimeout(async () => {
      for (const item of changedPages) {
        try {
          await persistPage(item)
        } catch (error) {
          setStatus(`Could not save this page: ${messageOf(error)}`)
          break
        }
      }
    }, 650)

    return () => clearTimeout(saveTimer.current)
  }, [pages, loaded, userId])

  async function handleAuth(event) {
    event.preventDefault()
    setAuthStatus('')
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        if (!data.session) setAuthStatus('Check your email to confirm your account, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (error) {
      setAuthStatus(`Sign-in failed: ${messageOf(error)}`)
    }
  }

  async function signOut() {
    try {
      for (const item of pages) {
        if (JSON.stringify(item) !== savedPages.current.get(item.id)) await persistPage(item)
      }
    } catch (error) {
      setStatus(`Could not save your changes before signing out: ${messageOf(error)}`)
      return
    }
    const { error } = await supabase.auth.signOut()
    if (error) setStatus(`Could not sign out: ${messageOf(error)}`)
  }

  function go(index) {
    if (pages[index]?.authorId !== userId) setEditing(false)
    setTurn(turnCount => turnCount + 1)
    setN(index)
    slot.current = 0
  }

  const update = (index, change) => setPages(all => all.map((item, key) =>
    key === index && item.authorId === userId ? { ...item, ...change(item) } : item))
  const set = values => update(n, () => values)

  async function addPage() {
    try {
      const created = await createPage(blankPage())
      savedPages.current.set(created.id, JSON.stringify(created))
      setPages(all => [...all, created])
      go(pages.length)
      setEditing(true)
      setStatus('New page created.')
    } catch (error) {
      setStatus(`Could not create a page: ${messageOf(error)}`)
    }
  }

  async function addPhotos(event) {
    const input = event.target
    const index = n
    let currentPage = pages[index]
    if (currentPage.authorId !== userId) {
      setStatus('You can only add photos to pages you created.')
      input.value = ''
      return
    }
    const count = LAYOUTS[currentPage.l]?.photos.length || 0
    if (!count) {
      setStatus('This template has no photo frame.')
      input.value = ''
      return
    }

    for (const file of [...input.files].slice(0, count)) {
      const at = slot.current++ % count
      let uploaded
      try {
        const blob = await shrink(file)
        uploaded = await uploadPhoto(blob, userId, currentPage.id)
        const photoPaths = [...(currentPage.photoPaths || [])]
        const photos = [...currentPage.i]
        const oldPath = photoPaths[at]
        photoPaths[at] = uploaded.path
        photos[at] = uploaded.url
        const nextPage = { ...currentPage, photoPaths, i: photos }

        await persistPage(nextPage)
        setPages(all => all.map((item, key) => key === index ? nextPage : item))
        currentPage = nextPage
        if (oldPath) {
          try {
            await deletePhoto(oldPath)
          } catch (error) {
            setStatus(`Photo saved, but the replaced photo could not be removed: ${messageOf(error)}`)
          }
        } else {
          setStatus('Photo saved to Supabase.')
        }
      } catch (error) {
        if (uploaded) {
          try {
            await deletePhoto(uploaded.path)
          } catch (cleanupError) {
            setStatus(`Photo upload failed: ${messageOf(error)}. Uploaded file cleanup also failed: ${messageOf(cleanupError)}`)
            continue
          }
        }
        setStatus(`Photo could not be saved: ${messageOf(error)}`)
      }
    }
    input.value = ''
  }

  async function deleteCurrentPage() {
    if (!canEdit) {
      setStatus('You can only delete pages you created.')
      return
    }
    if (!window.confirm('Delete this page?')) return
    try {
      const removed = page
      const cleanupWarning = await removePage(removed)
      const remaining = pages.filter((_, index) => index !== n)
      const nextPages = remaining.length ? remaining : [await createPage(blankPage())]
      savedPages.current.delete(removed.id)
      for (const item of nextPages) savedPages.current.set(item.id, JSON.stringify(item))
      setPages(nextPages)
      setEditing(false)
      go(Math.max(0, Math.min(n, nextPages.length - 1)))
      setStatus(cleanupWarning || 'Page deleted.')
    } catch (error) {
      setStatus(`Could not delete the page: ${messageOf(error)}`)
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main>
        <section className="auth">
          <h1>Connect Supabase</h1>
          <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in your local <code>.env</code> file and in Vercel Project Settings → Environment Variables, then redeploy.</p>
        </section>
      </main>
    )
  }

  if (!authReady) return <main><p className="notice">Connecting to Supabase…</p></main>

  if (!user) {
    return (
      <main>
        <form className="auth" onSubmit={handleAuth}>
          <h1>Our scrapbook</h1>
          <p>{authMode === 'signup' ? 'Create an account to keep your pages in Supabase.' : 'Sign in to open your scrapbook.'}</p>
          <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={event => setPassword(event.target.value)} /></label>
          <button type="submit">{authMode === 'signup' ? 'Create account' : 'Sign in'}</button>
          <button type="button" className="text-button" onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setAuthStatus('') }}>
            {authMode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Create one'}
          </button>
          <p role="status">{authStatus}</p>
        </form>
      </main>
    )
  }

  if (!loaded) {
    return (
      <main>
        <p className="notice">{status || 'Loading your pages…'}</p>
        {status && <button type="button" onClick={() => setLoadAttempt(attempt => attempt + 1)}>Retry</button>}
      </main>
    )
  }

  return (
    <main className={editing ? 'editing-layout' : ''}>
      <section className={`book ${open ? 'open' : 'closed'}`}>
        <div className="stage">
          <Page page={page} onPhoto={index => { if (!editing) return; slot.current = index; fileRef.current.click() }} />
          {turn > 0 && <div key={turn} className="leaf" />}
          <button type="button" id="cover" onClick={() => setOpen(true)}>Our scrapbook<img src={asset('f0')} alt="" /><small>Tap to open</small></button>
        </div>
        <nav>
          <button onClick={() => go((n + pages.length - 1) % pages.length)}>Previous</button>
          <span>Page {n + 1} of {pages.length}</span>
          <button onClick={() => go((n + 1) % pages.length)}>Next page</button>
        </nav>
        <div className="tools">
          <button onClick={addPage}>Add new page</button>
          {canEdit
            ? <button onClick={() => setEditing(true)}>Edit this page</button>
            : <span className="read-only">View-only page</span>}
          <button onClick={() => { setEditing(false); setOpen(false) }}>Close book</button>
        </div>
      </section>
      <section className="account">
        <span>Signed in as {user.email}</span>
        <button type="button" onClick={signOut}>Sign out</button>
      </section>
      {canEdit && <Editor page={page} set={set} fileRef={fileRef} onFiles={addPhotos}
        onDone={async () => {
          try {
            await persistPage(page)
            setEditing(false)
          } catch (error) {
            setStatus(`Could not save this page: ${messageOf(error)}`)
          }
        }} onDeletePage={deleteCurrentPage} status={status} />}
    </main>
  )
}
