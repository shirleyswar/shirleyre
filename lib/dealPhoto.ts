import { supabase } from './supabase'

/** Storage bucket for the deal hero photo. Private since containment (December 7, 2026): read it through signed links. */
export const DEAL_PHOTO_BUCKET = 'deal-photos'
export const DEAL_PHOTO_OBJECT = 'main'

export function dealPhotoObjectPath(dealId: string): string {
  return `${dealId}/${DEAL_PHOTO_OBJECT}`
}

/** Canonical address stored in deals.photo_url. Not loadable since the bucket went private; use a signed link to display. */
export function dealPhotoPublicUrl(dealId: string, cacheBust?: number): string {
  const { data } = supabase.storage.from(DEAL_PHOTO_BUCKET).getPublicUrl(dealPhotoObjectPath(dealId))
  return cacheBust ? `${data.publicUrl}?t=${cacheBust}` : data.publicUrl
}

/**
 * Upload/replace the main deal photo at `{dealId}/main`.
 * Writes `deals.photo_url` when that column exists; ignores a missing-column error
 * so the object in Storage is still the source of truth.
 */
export async function uploadDealPhoto(dealId: string, file: File): Promise<string> {
  const path = dealPhotoObjectPath(dealId)
  const { error } = await supabase.storage.from(DEAL_PHOTO_BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || 'image/jpeg',
    cacheControl: '3600',
  })
  if (error) throw error

  const publicUrl = dealPhotoPublicUrl(dealId)
  const { error: colErr } = await supabase
    .from('deals')
    .update({ photo_url: publicUrl })
    .eq('id', dealId)
  if (colErr && !/photo_url|schema cache|column/i.test(colErr.message ?? '')) {
    throw colErr
  }
  return dealPhotoSignedUrl(dealId, Date.now())
}

const SIGNED_TTL_S = 3600
const signedCache = new Map<string, { url: string; exp: number }>()

async function signedUrlForPath(path: string, cacheKey: string): Promise<string> {
  const hit = signedCache.get(cacheKey)
  if (hit && hit.exp > Date.now()) return hit.url
  const { data, error } = await supabase.storage.from(DEAL_PHOTO_BUCKET).createSignedUrl(path, SIGNED_TTL_S)
  if (error || !data?.signedUrl) return ''
  // Reuse a link until five minutes before it expires.
  signedCache.set(cacheKey, { url: data.signedUrl, exp: Date.now() + (SIGNED_TTL_S - 300) * 1000 })
  return data.signedUrl
}

/** Signed link to the deal's main photo. Works only for the signed-in owner; '' when there is no photo. */
export function dealPhotoSignedUrl(dealId: string, cacheBust?: number): Promise<string> {
  const path = dealPhotoObjectPath(dealId)
  return signedUrlForPath(path, `${path}|${cacheBust ?? ''}`)
}

/** Maps a stored deals.photo_url (public-style address) to a signed link; '' when it isn't a deal-photos object. */
export function signedUrlForStoredPhoto(url: string | null | undefined): Promise<string> {
  const m = url ? url.match(/\/storage\/v1\/object\/(?:public|sign)\/deal-photos\/([^?]+)/) : null
  if (!m) return Promise.resolve('')
  const path = decodeURIComponent(m[1])
  return signedUrlForPath(path, `${path}|`)
}
