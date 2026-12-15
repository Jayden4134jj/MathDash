// One place for every Firebase import.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { firebaseConfig } from './firebase-config.js';

export {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, sendPasswordResetEmail,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
export {
  doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, writeBatch,
  query, where, orderBy, limit, serverTimestamp, onSnapshot,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export {
  ref as rtRef, set as rtSet, update as rtUpdate, remove as rtRemove,
  onValue, onDisconnect, serverTimestamp as rtTime,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

export const configured = !firebaseConfig.apiKey.startsWith('PASTE');
const app = configured ? initializeApp(firebaseConfig) : null;
export const auth = app && getAuth(app);
export const db = app && getFirestore(app);
// Live players need the Realtime Database address. The rest of the game works without it.
export const rtdb = app && firebaseConfig.databaseURL?.startsWith('https://') ? getDatabase(app) : null;
