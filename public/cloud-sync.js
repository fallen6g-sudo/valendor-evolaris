import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

const VALID_RACES = new Set(['aerithar', 'gorhun', 'drahmari', 'xerian', 'stelmar', 'heliark', 'paraloid']);
const CANONICAL_RACE_NAMES = {
  aerithar: 'Aerithar',
  gorhun: 'Gorhûn',
  drahmari: 'Drahmari',
  xerian: 'Xerián',
  stelmar: 'Stelmar',
  heliark: 'Heliark',
  paraloid: 'Paraloid',
};
const VALID_REALMS = new Set(['Elareth', 'Gorventhar', 'Khelldomar', 'Evoxira', 'Drahquloth', 'Cealmyra', 'Valendor']);
const VALID_ENDINGS = new Set(['order', 'balance', 'chaos', 'sovereign']);
const VALID_RELICS = new Set(['pestilence', 'war', 'famine', 'calamity', 'madness', 'liar', 'death']);
const VALID_DEMONS = new Set(['v_eman', 'hi_rd', 'ari_s', 'yell_owe', 'const_aid', 'soolee_th', 'horelaa_th', 'v_ale_ekor']);

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

let auth = null;
let db = null;
let unsubSave = null;
let unsubLeaderboard = null;
const listeners = new Set();

const state = {
  ready: false,
  user: null,
  savedRun: null,
  leaderboard: [],
  busy: false,
  statusMsg: null,
  errorMsg: null,
  needsExternalBrowser: false,
  standaloneUrl: window.location.href,
};

function notify() {
  for (const fn of listeners) {
    try {
      fn({ ...state });
    } catch (e) {
      console.error('Cloud listener error:', e);
    }
  }
}

function getStandaloneUrl() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
  }
  return u.toString();
}

export function handleFirestoreError(error, operationType, path) {
  const u = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email })) : [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  state.errorMsg = errInfo.error;
  notify();
  throw new Error(JSON.stringify(errInfo));
}

function safeDisplayName(user) {
  const raw = (user && user.displayName ? user.displayName : 'Valendor Champion').trim();
  const withoutEmail = raw.includes('@') ? raw.split('@')[0] : raw;
  return (withoutEmail || 'Valendor Champion').slice(0, 60);
}

function clampInt(val, min, max) {
  const n = Math.trunc(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function detachListeners() {
  if (unsubSave) {
    unsubSave();
    unsubSave = null;
  }
  if (unsubLeaderboard) {
    unsubLeaderboard();
    unsubLeaderboard = null;
  }
}

function attachUserListeners(user) {
  detachListeners();
  if (!user || !db) return;

  const saveRef = doc(db, 'run_saves', user.uid);
  unsubSave = onSnapshot(
    saveRef,
    (snap) => {
      state.savedRun = snap.exists() ? { id: snap.id, ...snap.data() } : null;
      notify();
    },
    (err) => handleFirestoreError(err, OperationType.GET, `run_saves/${user.uid}`)
  );

  const lbQuery = query(collection(db, 'leaderboard'), orderBy('score', 'desc'), limit(25));
  unsubLeaderboard = onSnapshot(
    lbQuery,
    (snap) => {
      state.leaderboard = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      notify();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
  );
}

async function initCloud() {
  state.standaloneUrl = getStandaloneUrl();
  if (window.self !== window.top) {
    state.needsExternalBrowser = true;
  }

  try {
    const res = await fetch('/api/firebase-config', { cache: 'no-store' });
    if (!res.ok) {
      state.ready = false;
      notify();
      return;
    }
    const cfg = await res.json();
    const app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    state.ready = true;

    onAuthStateChanged(auth, (user) => {
      state.user = user
        ? { uid: user.uid, displayName: safeDisplayName(user), photoURL: user.photoURL || '' }
        : null;
      if (!user) {
        detachListeners();
        state.savedRun = null;
        state.leaderboard = [];
      } else {
        state.needsExternalBrowser = false;
        attachUserListeners(user);
      }
      notify();
    });

    notify();
  } catch (err) {
    console.error('Cloud initialization error:', err);
    state.ready = false;
    notify();
  }
}

async function signIn() {
  if (!auth) throw new Error('Cloud sync is not ready yet.');
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  state.busy = true;
  state.errorMsg = null;
  notify();

  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    state.needsExternalBrowser = false;
    state.busy = false;
    notify();
    return result.user;
  } catch (err) {
    state.busy = false;
    const code = err && err.code ? err.code : '';
    if (POPUP_FALLBACK_CODES.has(code) || window.self !== window.top) {
      state.needsExternalBrowser = true;
      state.standaloneUrl = getStandaloneUrl();
    }
    state.errorMsg = code === 'auth/unauthorized-domain'
      ? 'Sign-in domain is still propagating — reload in ~60 seconds or open directly in your browser.'
      : err instanceof Error
      ? err.message
      : String(err);
    notify();
    return null;
  }
}

async function signOut() {
  if (!auth) return;
  detachListeners();
  await fbSignOut(auth);
  state.user = null;
  state.savedRun = null;
  state.leaderboard = [];
  state.statusMsg = null;
  notify();
}

async function ensureSignedIn() {
  if (!auth) throw new Error('Cloud sync is not ready yet.');
  if (auth.currentUser) return auth.currentUser;
  return await signIn();
}

async function saveRun(payload) {
  const user = await ensureSignedIn();
  if (!user || !db) return false;

  if (!VALID_RACES.has(payload.raceId) || !VALID_REALMS.has(payload.currentRealm)) {
    throw new Error('Invalid race or realm in save payload.');
  }

  const cleanRelics = Array.from(new Set((payload.relics || []).filter((id) => VALID_RELICS.has(id)))).slice(0, 7);
  const cleanDemons = Array.from(new Set((payload.defeatedDemons || []).filter((id) => VALID_DEMONS.has(id)))).slice(0, 8);

  const docData = {
    ownerId: user.uid,
    displayName: safeDisplayName(user),
    raceId: payload.raceId,
    currentRealm: payload.currentRealm,
    level: clampInt(payload.level, 1, 6),
    hp: clampInt(payload.hp, 0, 100000),
    currency: clampInt(payload.currency, 0, 10000000),
    mat1: clampInt(payload.mat1, 0, 1000000),
    mat2: clampInt(payload.mat2, 0, 1000000),
    alliance: Boolean(payload.alliance),
    paraloidUnlocked: Boolean(payload.paraloidUnlocked),
    relics: cleanRelics,
    defeatedDemons: cleanDemons,
    turnCount: clampInt(payload.turnCount, 0, 100000),
    lang: payload.lang === 'eng' ? 'eng' : 'hun',
    updatedAt: serverTimestamp(),
  };

  state.busy = true;
  state.errorMsg = null;
  notify();

  try {
    await setDoc(doc(db, 'run_saves', user.uid), docData);
    state.busy = false;
    state.statusMsg = 'saved';
    notify();
    return true;
  } catch (err) {
    state.busy = false;
    handleFirestoreError(err, OperationType.WRITE, `run_saves/${user.uid}`);
  }
}

async function deleteSavedRun() {
  const user = await ensureSignedIn();
  if (!user || !db) return false;

  state.busy = true;
  state.errorMsg = null;
  notify();

  try {
    await deleteDoc(doc(db, 'run_saves', user.uid));
    state.busy = false;
    state.statusMsg = 'deleted';
    notify();
    return true;
  } catch (err) {
    state.busy = false;
    handleFirestoreError(err, OperationType.DELETE, `run_saves/${user.uid}`);
  }
}

export function computeChampionScore({ demonsDefeated, relicsCount, paraloidRun, endingId, turns }) {
  const d = clampInt(demonsDefeated, 0, 8);
  const r = clampInt(relicsCount, 0, 7);
  const t = clampInt(turns, 1, 100000);
  const base = 1000 + d * 150 + r * 200 + (paraloidRun ? 500 : 0) + (endingId === 'sovereign' ? 400 : 0);
  const turnPenalty = Math.min(500, t * 5);
  return Math.max(100, base - turnPenalty);
}

async function submitLeaderboard(summary) {
  const user = await ensureSignedIn();
  if (!user || !db) return false;

  if (!VALID_RACES.has(summary.raceId) || !VALID_ENDINGS.has(summary.endingId)) {
    throw new Error('Invalid leaderboard race or ending.');
  }

  const paraloidRun = summary.raceId === 'paraloid';
  const turns = clampInt(summary.turns, 1, 100000);
  const relicsCount = clampInt(summary.relicsCount, 0, 7);
  const demonsDefeated = clampInt(summary.demonsDefeated, 0, 8);
  const score = computeChampionScore({
    demonsDefeated,
    relicsCount,
    paraloidRun,
    endingId: summary.endingId,
    turns,
  });

  const entry = {
    ownerId: user.uid,
    playerName: safeDisplayName(user),
    raceId: summary.raceId,
    raceName: CANONICAL_RACE_NAMES[summary.raceId],
    endingId: summary.endingId,
    endingTitle: String(summary.endingTitle || summary.endingId).slice(0, 120),
    level: 6,
    turns,
    relicsCount,
    demonsDefeated,
    paraloidRun,
    score,
    completedAt: serverTimestamp(),
  };

  state.busy = true;
  state.errorMsg = null;
  notify();

  try {
    await addDoc(collection(db, 'leaderboard'), entry);
    state.busy = false;
    state.statusMsg = 'submitted';
    notify();
    return true;
  } catch (err) {
    state.busy = false;
    handleFirestoreError(err, OperationType.CREATE, 'leaderboard');
  }
}

async function deleteLeaderboardEntry(entryId) {
  const user = await ensureSignedIn();
  if (!user || !db || !entryId) return false;

  state.busy = true;
  state.errorMsg = null;
  notify();

  try {
    await deleteDoc(doc(db, 'leaderboard', entryId));
    state.busy = false;
    notify();
    return true;
  } catch (err) {
    state.busy = false;
    handleFirestoreError(err, OperationType.DELETE, `leaderboard/${entryId}`);
  }
}

window.ValendorCloud = {
  getState: () => ({ ...state }),
  subscribe: (fn) => {
    listeners.add(fn);
    fn({ ...state });
    return () => listeners.delete(fn);
  },
  signIn,
  signOut,
  saveRun,
  deleteSavedRun,
  submitLeaderboard,
  deleteLeaderboardEntry,
  computeChampionScore,
};

initCloud();
