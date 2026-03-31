
export async function lazyInitializeFirebase() {
  if (typeof window === 'undefined') return {};

  await new Promise((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(resolve);
    else setTimeout(resolve, 200);
  });

  const { initializeApp } = await import('firebase/app');
  const { getAuth } = await import('firebase/auth');
  const { getFirestore } = await import('firebase/firestore');
  const { getStorage } = await import('firebase/storage');

  const firebaseConfig = {
  apiKey: "AIzaSyCz7KUHGpGQ5VKli4QXv0ufLDEetRiLPE4",
  authDomain: "thriftx-d9051.firebaseapp.com",
  projectId: "thriftx-d9051",
  storageBucket: "thriftx-d9051.firebasestorage.app",
  messagingSenderId: "293177942830",
  appId: "1:293177942830:web:1749ee39c64b21f514d0bf",
  measurementId: "G-7XY4KDQWVD"
};

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);

  return { app, auth, db, storage };
}
