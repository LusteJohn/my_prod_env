import { LAYOUTS, TAPES, FLOWER_NAMES, PAPERS, CATEGORIES } from '../config.js'

export default function Editor({ page, set, onFiles, fileRef, onDone, onDeletePage, status }) {
  const field = name => ({ value: page[name], onChange: e => set({ [name]: e.target.value }) })
  const options = list => list.map((n, i) => <option key={n} value={String(i)}>{n}</option>)
  return (
    <div className="editor">
      <label>Page title (cut-out letters and numbers)<input maxLength={24} {...field('t')} /></label>
      <label>Category<select {...field('c')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>From<input maxLength={20} placeholder="Your name" {...field('w')} /></label>
      <label>Template<select {...field('l')}>{options(LAYOUTS.map(l => l.name))}</select></label>
      <label>Letter paper<select {...field('p')}>{options(PAPERS)}</select></label>
      <label>Tape<select {...field('tp')}>{options(TAPES)}<option value="none">No tape</option></select></label>
      <label>Flowers<select {...field('fl')}>{options(FLOWER_NAMES)}</select></label>
      <label>Letter<textarea rows={5} maxLength={1200} {...field('m')} /></label>
      <label>Photos<input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} /></label>
      <button type="button" onClick={onDone}>Done</button>
      <button type="button" onClick={onDeletePage}>Delete page</button>
      <p role="status">{status}</p>
    </div>
  )
}
