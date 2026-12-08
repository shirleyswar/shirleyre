'use client'

// Owner sign-in for every War Room route (desktop /warroom and phone /warroom3).
// Replaces the PIN gate as the security boundary: the database now answers only a
// signed-in owner session, so the screen check and the data lock are the same thing.
// Mounted once per surface in the route layouts; pages render only after sign-in.
// Visual shell follows the §D6 gate (dark base, violet radial, glow star, WAR ROOM label).

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace"
const FONT_DISPLAY = "'Space Grotesk', system-ui, sans-serif"

export default function AuthGate({ children }: { children: ReactNode }) {
  // undefined = still reading the stored session; null = signed out
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setSession(data.session ?? null)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (alive) setSession(next ?? null)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  if (session === undefined) {
    return <div style={{ position: 'fixed', inset: 0, background: '#08080C' }} />
  }
  if (!session) return <SignIn />
  return <>{children}</>
}

export async function signOut() {
  await supabase.auth.signOut()
}

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setFailed(false)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) {
      setFailed(true)
      setPassword('')
    }
    // On success the auth listener in AuthGate swaps this screen for the page.
  }

  const field: React.CSSProperties = {
    width: '100%',
    height: 54,
    boxSizing: 'border-box',
    borderRadius: 10,
    background: 'rgba(255,255,255,0.05)',
    border: failed ? '1px solid #FF4D4D' : '1px solid rgba(255,255,255,0.14)',
    color: '#EFEEF4',
    fontFamily: FONT_DISPLAY,
    fontSize: 17,
    padding: '0 16px',
    outline: 'none',
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#08080C', overflowY: 'auto', overflowX: 'hidden' }}>
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 420px 420px at 50% 46%, rgba(139,92,246,0.13) 0%, transparent 68%)',
      }} />
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '32px 24px', boxSizing: 'border-box', position: 'relative',
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/star-glow-512.png" alt="" width={168} height={168} style={{ display: 'block' }} />
        <div style={{
          fontFamily: FONT_MONO, fontSize: 13, fontWeight: 500, letterSpacing: '0.42em',
          textTransform: 'uppercase', color: '#8B8A9B', marginTop: 24, paddingLeft: '0.42em',
        }}>
          WAR ROOM
        </div>

        <form onSubmit={submit} style={{ width: '100%', maxWidth: 340, marginTop: 40, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input
            type="email"
            name="email"
            autoComplete="username"
            inputMode="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={field}
            required
          />
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={field}
            required
          />
          <button
            type="submit"
            disabled={busy}
            style={{
              height: 54, borderRadius: 10, border: 'none', cursor: busy ? 'default' : 'pointer',
              background: '#7C3AED', color: '#FFFFFF', fontFamily: FONT_MONO, fontSize: 14,
              fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase',
              opacity: busy ? 0.6 : 1, marginTop: 6,
            }}
          >
            {busy ? 'Signing In' : 'Sign In'}
          </button>
          <div aria-live="polite" style={{
            minHeight: 18, textAlign: 'center', fontFamily: FONT_MONO, fontSize: 12,
            letterSpacing: '0.08em', color: '#FF8A8A',
          }}>
            {failed ? 'Sign-in failed' : ''}
          </div>
        </form>

        <div style={{
          fontFamily: FONT_MONO, fontSize: 11.5, fontWeight: 500, letterSpacing: '0.24em',
          textTransform: 'uppercase', color: '#3F3E4C', paddingLeft: '0.24em', marginTop: 28,
        }}>
          SHIRLEYCRE · RESTRICTED ACCESS
        </div>
      </div>
    </div>
  )
}
