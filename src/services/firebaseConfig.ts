/**
 * ============================================================================
 *  BLOCK CITY ROYALE — FIREBASE v10 CONFIGURATION
 * ============================================================================
 *  Paste your Firebase Web App credentials below to enable live Google Sign-In,
 *  Email/Password Auth, Cloud Profiles (/users/{uid}), and real-time 2–8 player
 *  multiplayer rooms (/rooms/{roomCode}/players/{uid}).
 *
 *  When `apiKey` is empty, the app automatically runs in Local Demo Fallback Mode
 *  so everything remains playable offline with zero crashes.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyBF4C_4LSuIIkh6V7pZY9CCf9EYfrH7B6E",
  authDomain: "block-city-royale.firebaseapp.com",
  databaseURL: "https://block-city-royale-default-rtdb.firebaseio.com",
  projectId: "block-city-royale",
  storageBucket: "block-city-royale.firebasestorage.app",
  messagingSenderId: "117656439628",
  appId: "1:117656439628:web:fcd295996626b1cb915de9",
  measurementId: "G-D3G1MN3KGH",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.apiKey.trim().length > 5 && firebaseConfig.databaseURL,
);

export const FIREBASE_CDN_BASE = 'https://www.gstatic.com/firebasejs/10.14.1';
