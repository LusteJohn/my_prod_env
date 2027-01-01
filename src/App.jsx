import { useEffect, useRef, useState } from 'react'
import Page from './components/Page.jsx'
import Editor from './components/Editor.jsx'
import { blankPage, asset } from './config.js'
import { loadPages, savePages } from './storage.js'

async function shrink(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 700 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

export default function App() {
  const [pages, setPages] = useState(() => (loadPages() || [blankPage()]).map(p => ({ ...blankPage(), ...p })))
  const [n, setN] = useState(0)
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [turn, setTurn] = useState(0)
  const fileRef = useRef(null), slot = useRef(0)
  const page = pages[n]
  const update = (index, change) => setPages(all => all.map((p, k) => k === index ? { ...p, ...change(p) } : p))
  const set = values => update(n, () => values)

  useEffect(() => { document.body.classList.toggle('editing', editing) }, [editing])
  useEffect(() => { if (!savePages(pages)) setStatus('Not saved: this browser’s storage is full or blocked.') }, [pages])

  function go(index) { setTurn(t => t + 1); setN(index); slot.current = 0 }

  async function addPhotos(e) {
    const input = e.target, index = n
    const count = [1, 2, 0][page.l]
    if (!count) return setStatus('This template has no photo frame.')
    for (const file of [...input.files].slice(0, count)) {
      try {
        const url = await shrink(file), at = slot.current++ % count
        update(index, p => { const i = [...p.i]; i[at] = url; return { i } })
      } catch { setStatus('That photo could not be opened. Try a JPG or PNG.') }
    }
    input.value = ''
  }

  function deletePage() {
    if (!window.confirm('Delete this page?')) return
    const rest = pages.filter((_, k) => k !== n)
    setPages(rest.length ? rest : [blankPage()])
    go(Math.max(0, Math.min(n, rest.length - 1)))
  }

  return (
    <main>
      <section className={`book ${open ? 'open' : 'closed'}`}>
        <div className="stage">
        <Page page={page} onPhoto={k => { if (!editing) return; slot.current = k; fileRef.current.click() }} />
          {turn > 0 && <div key={turn} className="leaf" />}
          <button type="button" id="cover" onClick={() => setOpen(true)}>Our scrapbook<img src={asset('f0')} alt="" /><small>Tap to open</small></button>
        </div>
        <nav>
          <button onClick={() => go((n + pages.length - 1) % pages.length)}>Previous</button>
          <span>Page {n + 1} of {pages.length}</span>
          <button onClick={() => go((n + 1) % pages.length)}>Next page</button>
        </nav>
        <div className="tools">
          <button onClick={() => { setPages([...pages, blankPage()]); go(pages.length); setEditing(true) }}>Add new page</button>
          <button onClick={() => setEditing(true)}>Edit this page</button>
          <button onClick={() => { setEditing(false); setOpen(false) }}>Close book</button>
        </div>
      </section>
      <Editor page={page} set={set} fileRef={fileRef} onFiles={addPhotos}
        onDone={() => setEditing(false)} onDeletePage={deletePage} status={status} />
    </main>
  )
}
