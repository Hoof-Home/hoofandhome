import { Redirect } from 'expo-router';

// Unknown addresses (old links, or the app hosted under a sub-path) go to the start screen.
export default function NotFound() {
  return <Redirect href="/" />;
}
