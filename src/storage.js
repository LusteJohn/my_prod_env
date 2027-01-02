import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)
export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseKey) : null

const bucket = 'scrapbook-photos'

function toRecord(page) {
  return {
    title: page.t,
    category: page.c,
    from_name: page.w,
    body: page.m,
    layout: Number(page.l),
    paper: Number(page.p),
    tape: page.tp,
    flowers: Number(page.fl),
    photo_paths: page.photoPaths || [],
  }
}

function fromRecord(row, photoUrls = {}) {
  return {
    id: row.id,
    authorId: row.author_id,
    t: row.title,
    c: row.category,
    w: row.from_name,
    m: row.body,
    l: String(row.layout),
    p: String(row.paper),
    tp: row.tape,
    fl: String(row.flowers),
    photoPaths: row.photo_paths || [],
    i: (row.photo_paths || []).map(path => photoUrls[path] || ''),
  }
}

export async function loadPages() {
  const { data, error } = await supabase.from('pages').select('*').order('created_at', { ascending: true })
  if (error) throw error

  const paths = [...new Set(data.flatMap(row => row.photo_paths || []))]
  let photoUrls = {}
  if (paths.length) {
    const { data: signedUrls, error: photoError } = await supabase.storage
      .from(bucket)
      .createSignedUrls(paths, 60 * 60)
    if (photoError) throw photoError
    const invalidUrl = (signedUrls || []).find(item => item.error || !item.signedUrl)
    if (invalidUrl) throw new Error(invalidUrl.error?.message || `Could not create a download link for ${invalidUrl.path}.`)
    photoUrls = Object.fromEntries((signedUrls || []).map(item => [item.path, item.signedUrl]))
  }

  return data.map(row => fromRecord(row, photoUrls))
}

export async function createPage(page) {
  const { data, error } = await supabase.from('pages').insert(toRecord(page)).select().single()
  if (error) throw error
  return fromRecord(data)
}

export async function updatePage(page) {
  const { data, error } = await supabase.from('pages')
    .update(toRecord(page))
    .eq('id', page.id)
    .select()
    .single()
  if (error) throw error
  return fromRecord(data)
}

export async function deletePage(page) {
  const { data, error } = await supabase.from('pages').delete().eq('id', page.id).select('id').single()
  if (error) throw error
  if (!data) throw new Error('The page was not deleted.')

  if (page.photoPaths?.length) {
    const { error: photoError } = await supabase.storage.from(bucket).remove(page.photoPaths)
    if (photoError) return `Page deleted, but its photos could not be removed: ${photoError.message}`
  }
  return ''
}

export async function uploadPhoto(blob, userId, pageId) {
  const extensions = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }
  const contentType = blob.type
  const extension = extensions[contentType]
  if (!extension) throw new Error('The prepared photo format is not supported.')
  const path = `${userId}/${pageId}/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType,
    upsert: false,
  })
  if (error) throw error

  const { data, error: urlError } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60)
  if (urlError) {
    const { error: cleanupError } = await supabase.storage.from(bucket).remove([path])
    if (cleanupError) throw new Error(`${urlError.message}; uploaded photo cleanup failed: ${cleanupError.message}`)
    throw urlError
  }
  return { path, url: data.signedUrl }
}

export async function getPhotoUrl(path) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60)
  if (error) throw error
  return data.signedUrl
}

export async function deletePhoto(path) {
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) throw error
}
