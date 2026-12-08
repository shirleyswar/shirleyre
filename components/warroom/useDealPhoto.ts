'use client'

import { useEffect, useRef, useState } from 'react'
import { dealPhotoSignedUrl } from '@/lib/dealPhoto'
import { lacdbPhotoPath } from '@/lib/lacdbPhoto'
import type { LacdbDealLink } from '@/lib/lacdbFlag'

export type DealPhotoKind = 'upload' | 'lacdb' | 'none'

/**
 * Uploaded storage photo first. If that file is missing and the deal is linked
 * to a Louisiana Commercial Database listing, use the mirrored listing photo.
 * A failed mirror falls through to the empty state. Nothing here hotlinks.
 * The photo bucket is private, so the uploaded photo loads through a signed link.
 */
export function useDealPhoto(dealId: string, deal: LacdbDealLink | null | undefined, cacheBust = 0) {
  const lacdbSrc = lacdbPhotoPath(deal)
  const [uploadSrc, setUploadSrc] = useState('')
  const [signing, setSigning] = useState(Boolean(dealId))
  const [kind, setKind] = useState<DealPhotoKind>('upload')

  useEffect(() => {
    setKind('upload')
    setUploadSrc('')
    if (!dealId) { setSigning(false); return }
    let alive = true
    setSigning(true)
    dealPhotoSignedUrl(dealId, cacheBust || undefined).then(url => {
      if (!alive) return
      setUploadSrc(url)
      setSigning(false)
    })
    return () => { alive = false }
  }, [dealId, cacheBust])

  // No uploaded photo (or no access): fall through to the listing photo, then to empty.
  useEffect(() => {
    if (!signing && !uploadSrc && kind === 'upload') setKind(lacdbSrc ? 'lacdb' : 'none')
  }, [signing, uploadSrc, kind, lacdbSrc])

  const src = kind === 'none' ? '' : kind === 'lacdb' ? (lacdbSrc ?? '') : uploadSrc
  const failedSrc = useRef('')

  useEffect(() => {
    failedSrc.current = ''
  }, [dealId, cacheBust])

  function onError() {
    if (!src || failedSrc.current === src) return
    failedSrc.current = src
    if (kind === 'upload' && lacdbSrc) setKind('lacdb')
    else setKind('none')
  }

  return { src, kind, onError, listingPhoto: kind === 'lacdb' && Boolean(src) }
}
