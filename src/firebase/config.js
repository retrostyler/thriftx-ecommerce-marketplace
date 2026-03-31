import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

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
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
