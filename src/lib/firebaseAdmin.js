import admin from "firebase-admin";

let app;

function initAdmin() {
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;

    console.log('🔥 Firebase Admin Init - Project ID:', projectId);
    console.log('🔥 Firebase Admin Init - Client Email:', clientEmail ? 'SET' : 'MISSING');
    console.log('🔥 Firebase Admin Init - Private Key:', privateKey ? 'SET' : 'MISSING');

    if (projectId && clientEmail && privateKey) {
      try {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            clientEmail,
            privateKey: privateKey.replace(/\\n/g, "\n"),
          }),
        });
        console.log('✅ Firebase Admin initialized successfully for project:', projectId);
      } catch (error) {
        console.error("Firebase Admin initialization failed:", error);
        throw error;
      }
    } else {
      console.warn("Missing Firebase Admin environment variables (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).");
     
      if (process.env.NODE_ENV === 'development') {
         console.warn("Running in development mode without full Admin SDK credentials. Some features may not work.");
      }
      
      try {
        const config = projectId ? { projectId } : {};
        admin.initializeApp(config);
      } catch (e) {
         console.error("Failed to initialize Firebase Admin with default/partial config:", e);
      }
    }
  }
  return admin;
}

export function getAdminDb() {
  const adminApp = initAdmin();
  const db = adminApp.firestore();
  
  console.log(' Firestore Database initialized');
  console.log(' Database path:', db._referencePath?.path || 'default');
  
  return db;
}

export function getAdminAuth() {
  const adminApp = initAdmin();
  return adminApp.auth();
}