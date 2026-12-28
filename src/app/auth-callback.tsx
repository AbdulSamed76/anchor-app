import { Redirect } from 'expo-router';

// Google sign-in returns to anchor://auth-callback. The sign-in itself is finished in lib/auth.ts.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
