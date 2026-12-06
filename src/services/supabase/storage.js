/**
 * File storage (architecture §13). Files go straight to Supabase Storage under a user-scoped path;
 * the resulting path (`bucket/userId/uuid.ext`) is what we send to Express.
 * Mock mode keeps files as data URLs in localStorage.
 */
import { CONFIG, USE_SUPABASE } from '../../constants/config';
import { getSupabase } from './client';
import { getSession } from './auth';
import { blobToDataUrl, resizeImage } from '../../utils/images';

export const BUCKETS = {
  avatars: 'student-avatars',
  verification: 'verification-documents', // PRIVATE
  marketplace: 'marketplace-images',
  events: 'event-images',
  accommodation: 'accommodation-images',
  community: 'post-media',
  organizations: 'organization-logos',
  vendors: 'vendor-images',
  news: 'news-images',
  vendorDocs: 'vendor-documents', // PRIVATE; path must be vendor-documents/<profile id>/<file>
};
const PRIVATE = new Set([BUCKETS.verification, BUCKETS.vendorDocs]);
const MAX_IMAGE_MB = 8;
const MAX_DOC_MB = 10;
const DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

const FILES_KEY = 'cl_mock_files';
let mockFiles = null;
const files = () => { if (!mockFiles) { try { mockFiles = JSON.parse(localStorage.getItem(FILES_KEY)) || {}; } catch { mockFiles = {}; } } return mockFiles; };
const persistFiles = () => {
  try { localStorage.setItem(FILES_KEY, JSON.stringify(mockFiles)); } catch {
    // quota: drop the oldest half of stored files
    const keys = Object.keys(mockFiles); keys.slice(0, Math.ceil(keys.length / 2)).forEach((k) => delete mockFiles[k]);
    try { localStorage.setItem(FILES_KEY, JSON.stringify(mockFiles)); } catch { /* give up */ }
  }
};

/** Validate file type + size before upload. Throws a user-friendly Error. */
export function validateFile(file, { kind = 'image' } = {}) {
  if (kind === 'image') {
    if (!file.type.startsWith('image/')) throw new Error('Only image files are allowed');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(`Images must be smaller than ${MAX_IMAGE_MB}MB`);
  } else {
    if (!DOC_TYPES.includes(file.type)) throw new Error('Upload a PDF, JPG, PNG or WebP file');
    if (file.size > MAX_DOC_MB * 1024 * 1024) throw new Error(`Documents must be smaller than ${MAX_DOC_MB}MB`);
  }
}

/** Upload and return the storage path to hand to the API. */
/** `folder` defaults to the Supabase auth user id; vendor documents must use the profile id instead. */
export async function uploadFile(bucket, file, { kind = 'image', folder } = {}) {
  validateFile(file, { kind });
  const session = await getSession();
  if (!session) throw new Error('You must be signed in to upload files');
  const ext = kind === 'image' ? 'jpg' : (file.name.split('.').pop() || 'bin').toLowerCase();
  const rest = `${folder || session.user.id}/${crypto.randomUUID()}.${ext}`;
  const body = kind === 'image' ? await resizeImage(file) : file;
  if (USE_SUPABASE) {
    const sb = await getSupabase();
    const { error } = await sb.storage.from(bucket).upload(rest, body, { contentType: body.type || file.type, upsert: false });
    if (error) throw new Error(error.message);
  } else {
    files()[`${bucket}/${rest}`] = await blobToDataUrl(body);
    persistFiles();
  }
  return `${bucket}/${rest}`;
}

/** Synchronous URL for PUBLIC buckets (and already-resolved URLs). */
export function fileUrl(path) {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  if (USE_SUPABASE) return `${CONFIG.supabaseUrl}/storage/v1/object/public/${path}`;
  return files()[path] || null;
}

/** Short-lived signed URL for PRIVATE buckets (verification documents). Admin or owner only; enforced by Storage policies. */
export async function signedUrl(path, expiresIn = 300) {
  if (!path) return null;
  if (!USE_SUPABASE) return files()[path] || null;
  const sb = await getSupabase();
  const i = path.indexOf('/');
  const { data, error } = await sb.storage.from(path.slice(0, i)).createSignedUrl(path.slice(i + 1), expiresIn);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
export const isPrivatePath = (path) => PRIVATE.has((path || '').split('/')[0]);
export const isPdfPath = (path) => /\.pdf$/i.test(path || '');
