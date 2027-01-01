import { useState } from 'react'

export default function Login({ authMode, onLogin, onToggleMode, status }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onLogin(email.trim(), password)
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Could not sign in. Try again.')
    } finally {
      setBusy(false)
    }
  }

  function toggleMode() {
    setError('')
    onToggleMode()
  }

  const heading = ['OUR', 'SCRAPBOOK']

  return (
    <main className="login">
      <div className="card">
        <form onSubmit={submit}>
          <h1 aria-label="Our scrapbook">
            {heading.map(word => (
              <span key={word}>
                {[...word].map((character, index) => (
                  <img key={`${word}-${index}`} src={`/assets/${character}.webp`} alt="" />
                ))}
              </span>
            ))}
          </h1>
          <label>
            Email
            <input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input
              type={show ? 'text' : 'password'}
              autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
              minLength={authMode === 'signup' ? 6 : undefined}
              required
              value={password}
              onChange={event => setPassword(event.target.value)}
            />
          </label>
          <button type="button" className="show" onClick={() => setShow(visible => !visible)}>
            {show ? 'Hide password' : 'Show password'}
          </button>
          <button type="submit" className="submit" disabled={busy}>
            {busy ? (authMode === 'signup' ? 'Creating account…' : 'Signing in…') : (authMode === 'signup' ? 'Create account' : 'Sign in')}
          </button>
          <button type="button" className="mode-switch" onClick={toggleMode}>
            {authMode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Create one'}
          </button>
          {status && <p role="status">{status}</p>}
          {error && <p role="alert">{error}</p>}
        </form>
        <img className="tape" src="/assets/s1.webp" alt="" />
        <img className="rose" src="/assets/f0.webp" alt="" />
        <img className="lavender" src="/assets/f1.webp" alt="" />
        <img className="corner" src="/assets/c3.webp" alt="" />
        <img className="daisies" src="/assets/f4.webp" alt="" />
      </div>
    </main>
  )
}
