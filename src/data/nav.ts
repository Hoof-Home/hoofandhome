import { router } from 'expo-router';

/** Close the current screen; if it was opened directly (e.g. a web link), go home instead. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
