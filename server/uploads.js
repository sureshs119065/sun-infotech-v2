import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in server/.env');

// Pictures live in a public Supabase Storage bucket named "products".
const bucket = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } }).storage.from('products');

export async function saveImage(name, data, contentType) {
  const { error } = await bucket.upload(name, data, { contentType });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return bucket.getPublicUrl(name).data.publicUrl;
}

export async function removeImage(url) {
  if (!url?.includes('/storage/v1/object/public/products/')) return;
  const { error } = await bucket.remove([url.split('/').pop()]);
  if (error) console.error('Old image not removed:', error.message);
}
