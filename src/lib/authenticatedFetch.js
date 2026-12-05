import { getAuth } from 'firebase/auth';
export async function authenticatedFetch(url, options = {}) {
  const user = getAuth().currentUser;
  if (!user) throw new Error('Please sign in');
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + await user.getIdToken());
  return fetch(url, { ...options, headers });
}
