// Paste the values from Firebase console > Project settings > Your apps > Web app.
// These keys are meant to be public. firestore.rules is what protects your data.
export const firebaseConfig = {
  apiKey: 'PASTE_API_KEY',
  authDomain: 'PASTE_PROJECT_ID.firebaseapp.com',
  projectId: 'PASTE_PROJECT_ID',
  appId: 'PASTE_APP_ID',
  // From Realtime Database > Data. Needed to see other players in the worlds.
  databaseURL: 'PASTE_DATABASE_URL',
};
