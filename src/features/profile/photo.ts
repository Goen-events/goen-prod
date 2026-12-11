/**
 * Profile photo: pick (or take) a square photo and upload it to the public `avatars`
 * bucket at <user id>/avatar-<time>.jpg. Storage rules only let a user write their own folder.
 */
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/data/supabase';

export async function choosePhoto(userId: string | undefined, source: 'library' | 'camera'): Promise<string | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  if (!userId) return asset.uri; // demo: keep it on this device only

  const blob = await (await fetch(asset.uri)).blob();
  const type = asset.mimeType ?? blob.type ?? 'image/jpeg';
  const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, blob, { contentType: type, upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}
