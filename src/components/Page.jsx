import { asset, LAYOUTS, FLOWERS } from '../config.js'
const box = ([x, y, w, h, r]) => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, transform: `rotate(${r}deg)` })

function Title({ text }) {
  const height = `${text.length > 11 ? 6.5 : 10}cqw`
  return (
    <div id="title" aria-label={text}>
      {text.split(' ').map((word, n) => (
        <span key={n} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginRight: '4cqw' }}>
          {[...word].map((ch, k) => /[a-z0-9]/i.test(ch)
            ? <img key={k} src={asset(ch.toUpperCase())} alt="" style={{ height }} />
            : ch)}
        </span>
      ))}
    </div>
  )
}

export default function Page({ page, onPhoto }) {
  const layout = LAYOUTS[page.l]
  return (
    <div id="page">
      <Title text={page.t} />
      <div className="paper" style={{ ...box(layout.letter), backgroundImage: `url(${asset('p' + page.p)})` }}><p>{page.m}</p></div>
      {layout.photos.map((pos, k) => (
        <button
          key={k}
          type="button"
          className="photo"
          style={box(pos)}
          aria-label={page.i[k] ? `View photo ${k + 1} full size` : 'Add a photo'}
          onClick={() => onPhoto(k)}
        >
          <span style={page.i[k] ? { backgroundImage: `url(${page.i[k]})` } : undefined}>{page.i[k] ? '' : 'Add a photo'}</span>
        </button>
      ))}
      {layout.spots.map(([x, y, w], k) => (
        <img key={k} className="deco fl" alt="" src={asset(FLOWERS[page.fl][k])} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, maxHeight: '31%', objectFit: 'contain' }} />
      ))}
      {page.tp !== 'none' && layout.tapes.map(([x, y, w, r], k) => (
        <img key={k} className="deco tape" alt="" src={asset('s' + page.tp)} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: '5%', transform: `rotate(${r}deg)` }} />
      ))}
      <img className="deco corner" alt="" src={asset('c2')} style={{ left: 0, bottom: 0, width: '15%' }} />
      <div id="meta">{page.c}{page.w && `, from ${page.w}`}</div>
    </div>
  )
}
