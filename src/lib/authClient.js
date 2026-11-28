import { createAuthClient } from 'better-auth/react';

// Same origin as the app, so session cookies (HttpOnly) are sent automatically.
export const authClient = createAuthClient({
  baseURL: window.location.origin,
});

export const { useSession } = authClient;

/** Only allow in-app redirects such as "/checkout" (blocks "//evil.com", "https://..."). */
export function safeRedirect(target, fallback = '/') {
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : fallback;
}
