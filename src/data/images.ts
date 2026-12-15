import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/**
 * Lets the person take a photo or choose one (passport pages, vaccination cards, the horse itself).
 * On the web the picture is kept as a data URI so it survives a reload; in the apps the file path is kept.
 * A server-backed version would upload the file to storage and keep its URL instead.
 */
export async function pickImage(source: 'library' | 'camera' = 'library'): Promise<string | undefined> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 0.6,
    base64: Platform.OS === 'web',
  };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return undefined;
  }
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.length) return undefined;
  const asset = result.assets[0];
  if (Platform.OS === 'web' && asset.base64) {
    return `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
  }
  return asset.uri;
}
