import { supabase, IS_MOCK_MODE } from '../lib/supabase';

const BUCKET = 'spot_photos';

export async function uploadSpotPhoto(
  userId: string,
  file: File,
): Promise<string> {
  if (!IS_MOCK_MODE && supabase) {
    const ext = file.name.split('.').pop() ?? 'jpg';
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }

  // Mock: create a local object URL
  return URL.createObjectURL(file);
}
