'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import LeadsIndex from '@/components/warroom/LeadsIndex'


const FONT_DISPLAY = "'Space Grotesk', system-ui, sans-serif"
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace"


export default function PhoneLeadsPage() {
  const router = useRouter()
  const unlocked = true // AuthGate in the route layout renders this page only after owner sign-in

  return (
    <div style={{
      height: '100dvh',
      background: '#08080C',
      color: '#EFEEF4',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: FONT_DISPLAY,
    }}>
      <div style={{
        padding: 'max(env(safe-area-inset-top, 0px), 18px) 16px 8px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        flexShrink: 0,
      }}>
        <button
          type="button"
          onClick={() => router.push('/warroom3')}
          style={{
            background: 'none',
            border: 'none',
            color: '#A78BFA',
            fontFamily: FONT_MONO,
            fontSize: 12,
            letterSpacing: '0.12em',
            cursor: 'pointer',
            padding: '8px 0',
          }}
        >
          HOME
        </button>
        <div style={{ flex: 1, textAlign: 'center', fontFamily: FONT_MONO, fontSize: 13, letterSpacing: '0.16em', color: '#B8B6C6' }}>
          LEADS
        </div>
        <div style={{ width: 48 }} />
      </div>
      <LeadsIndex variant="phone" />
    </div>
  )
}
