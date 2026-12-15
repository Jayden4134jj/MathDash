// Everything that reads or writes the database.
import {
  db, doc, collection, getDoc, getDocs, updateDoc, deleteDoc, addDoc, setDoc,
  writeBatch, query, where, orderBy, limit, serverTimestamp, onSnapshot,
} from './firebase.js';
import { petById, worldById, levelFromXp, MAX_SCORE, RESERVED_NAMES, isClean, EVENTS } from './data.js';

export const state = { uid: null, me: null };
export const isAdmin = () => ['admin', 'owner'].includes(state.me?.role);
export const isOwner = () => state.me?.role === 'owner';

const userRef = (uid) => doc(db, 'users', uid);
const nameRef = (name) => doc(db, 'usernames', name.toLowerCase());
const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

export async function getUser(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? { id: uid, ...snap.data() } : null;
}

export async function findUser(username) {
  const clean = username.trim().replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{3,16}$/.test(clean)) return null;
  const snap = await getDoc(nameRef(clean));
  return snap.exists() ? getUser(snap.data().uid) : null;
}

export function checkUsername(name, allowReserved = false) {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new Error('Usernames are 3-16 letters, numbers or _');
  if (!isClean(name)) throw new Error('Please pick a friendlier username.');
  if (!allowReserved && RESERVED_NAMES.includes(name.toLowerCase())) throw new Error('That username is reserved.');
}

export function checkDisplayName(name) {
  if (!/^[A-Za-z0-9 _]{1,20}$/.test(name) || !name.trim()) throw new Error('Display names are 1-20 letters, numbers or spaces.');
  if (!isClean(name)) throw new Error('Please pick a friendlier display name.');
}

export async function createProfile(username, displayName, starter) {
  checkUsername(username);
  checkDisplayName(displayName);
  if ((await getDoc(nameRef(username))).exists()) throw new Error('That username is taken.');
  const batch = writeBatch(db);
  batch.set(nameRef(username), { uid: state.uid });
  batch.set(userRef(state.uid), {
    username, usernameLower: username.toLowerCase(), displayName, role: 'player',
    xp: 0, coins: 0, gamesPlayed: 0, bestScore: 0,
    pets: [starter], equippedPet: starter, favorites: [], badges: [],
    banned: false, muted: false,
    createdAt: serverTimestamp(), lastSeen: serverTimestamp(),
    lastGameAt: null, lastGame: null, lastChatAt: null,
  });
  await batch.commit();
}

export const heartbeat = () => updateDoc(userRef(state.uid), { lastSeen: serverTimestamp() });
export const isOnline = (user) => !!user.lastSeen && Date.now() - user.lastSeen.toMillis() < 150000;

export async function getEvents() {
  const found = Object.fromEntries(rows(await getDocs(collection(db, 'events'))).map((e) => [e.id, e]));
  return EVENTS.map((e) => ({ ...e, name: found[e.id]?.name || e.label, active: !!found[e.id]?.active }));
}

export async function saveGame(worldId, mode, rawScore) {
  const world = worldById(worldId);
  const score = Math.min(MAX_SCORE, rawScore);
  const active = (await getEvents()).filter((e) => e.active).map((e) => e.id);
  const me = await getUser(state.uid);
  const xp = score * world.xpPer * (active.includes('doubleXp') ? 2 : 1);
  const coins = score * world.coinPer * (active.includes('doubleCoins') ? 2 : 1);
  await updateDoc(userRef(state.uid), {
    xp: me.xp + xp,
    coins: me.coins + coins,
    gamesPlayed: me.gamesPlayed + 1,
    bestScore: Math.max(me.bestScore, score),
    lastGame: { score, world: worldId, mode },
    lastGameAt: serverTimestamp(),
    lastSeen: serverTimestamp(),
  });
  return { xp, coins, newLevel: levelFromXp(me.xp + xp) > levelFromXp(me.xp) ? levelFromXp(me.xp + xp) : null };
}

export async function buyPet(petId) {
  const me = await getUser(state.uid);
  const pet = petById(petId);
  if (me.pets.includes(petId)) throw new Error('You already have that pet.');
  if (me.coins < pet.price) throw new Error(`You need ${pet.price - me.coins} more coins.`);
  await updateDoc(userRef(state.uid), { pets: [...me.pets, petId], coins: me.coins - pet.price });
}

export const equipPet = (petId) => updateDoc(userRef(state.uid), { equippedPet: petId });
export const setFavorites = (favorites) => updateDoc(userRef(state.uid), { favorites });
export const setDisplayName = (displayName) => {
  checkDisplayName(displayName);
  return updateDoc(userRef(state.uid), { displayName });
};

/* Friends */
const pairId = (a, b) => [a, b].sort().join('_');

export async function friendData() {
  const [incoming, outgoing, friendships] = await Promise.all([
    getDocs(query(collection(db, 'requests'), where('to', '==', state.uid))),
    getDocs(query(collection(db, 'requests'), where('from', '==', state.uid))),
    getDocs(query(collection(db, 'friendships'), where('members', 'array-contains', state.uid))),
  ]);
  const load = async (ids) => (await Promise.all(ids.map(getUser))).filter(Boolean);
  return {
    incoming: await load(rows(incoming).map((r) => r.from)),
    outgoing: await load(rows(outgoing).map((r) => r.to)),
    friends: await load(rows(friendships).map((f) => f.members.find((m) => m !== state.uid))),
  };
}

export async function sendRequest(uid) {
  if (uid === state.uid) throw new Error('That is you!');
  const data = await friendData();
  if (data.friends.some((f) => f.id === uid)) throw new Error('You are already friends.');
  if (data.outgoing.some((f) => f.id === uid)) throw new Error('Request already sent.');
  if (data.incoming.some((f) => f.id === uid)) return acceptRequest(uid);
  await setDoc(doc(db, 'requests', `${state.uid}_${uid}`), { from: state.uid, to: uid, createdAt: serverTimestamp() });
}

export async function acceptRequest(fromUid) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'friendships', pairId(state.uid, fromUid)), { members: [state.uid, fromUid].sort() });
  batch.delete(doc(db, 'requests', `${fromUid}_${state.uid}`));
  await batch.commit();
}
export const declineRequest = (fromUid) => deleteDoc(doc(db, 'requests', `${fromUid}_${state.uid}`));
export const cancelRequest = (toUid) => deleteDoc(doc(db, 'requests', `${state.uid}_${toUid}`));
export const removeFriend = (uid) => deleteDoc(doc(db, 'friendships', pairId(state.uid, uid)));

/* Leaderboards */
export async function leaders(field) {
  const snap = await getDocs(query(collection(db, 'users'), orderBy(field, 'desc'), limit(30)));
  return rows(snap).filter((u) => !u.banned).slice(0, 25);
}

/* Safe chat */
export function watchChat(onData, onError) {
  const q = query(collection(db, 'chat'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(q, (snap) => onData(rows(snap).reverse()), onError);
}

export async function sendChat(msg) {
  if (state.me.muted) throw new Error('You are muted right now.');
  if (state.me.lastChatAt && Date.now() - state.me.lastChatAt.toMillis() < 3500) throw new Error('Slow down a little!');
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'chat')), { uid: state.uid, username: state.me.username, msg, createdAt: serverTimestamp() });
  batch.update(userRef(state.uid), { lastChatAt: serverTimestamp() });
  await batch.commit();
}

export async function report(user, reason) {
  try {
    await setDoc(doc(db, 'reports', `${state.uid}_${user.id}`), {
      from: state.uid, about: user.id, aboutName: user.username, reason, createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (err.code === 'permission-denied') throw new Error('You already reported this player.');
    throw err;
  }
}

export async function announcements() {
  return rows(await getDocs(query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(5))));
}

/* Admin tools (firestore.rules checks every one of these) */
export const admin = {
  update: (uid, changes) => updateDoc(userRef(uid), changes),
  async addNumber(uid, field, amount) {
    const user = await getUser(uid);
    await updateDoc(userRef(uid), { [field]: Math.max(0, user[field] + amount) });
  },
  async givePet(uid, petId) {
    const user = await getUser(uid);
    if (!user.pets.includes(petId)) await updateDoc(userRef(uid), { pets: [...user.pets, petId] });
  },
  async removePet(uid, petId) {
    const user = await getUser(uid);
    await updateDoc(userRef(uid), {
      pets: user.pets.filter((p) => p !== petId),
      favorites: user.favorites.filter((p) => p !== petId),
      equippedPet: user.equippedPet === petId ? '' : user.equippedPet,
    });
  },
  async setBadge(uid, badge, on) {
    const user = await getUser(uid);
    const others = user.badges.filter((b) => b !== badge);
    await updateDoc(userRef(uid), { badges: on ? [...others, badge] : others });
  },
  async rename(uid, newName) {
    checkUsername(newName, true);
    const user = await getUser(uid);
    const lower = newName.toLowerCase();
    if (lower !== user.usernameLower && (await getDoc(nameRef(lower))).exists()) throw new Error('That username is taken.');
    const batch = writeBatch(db);
    if (lower !== user.usernameLower) {
      batch.delete(nameRef(user.usernameLower));
      batch.set(nameRef(lower), { uid });
    }
    batch.update(userRef(uid), { username: newName, usernameLower: lower, displayName: newName });
    await batch.commit();
  },
  async deletePlayer(uid) {
    const user = await getUser(uid);
    const batch = writeBatch(db);
    batch.delete(nameRef(user.usernameLower));
    batch.delete(userRef(uid));
    await batch.commit();
  },
  async allPlayers() {
    return rows(await getDocs(query(collection(db, 'users'), orderBy('usernameLower'), limit(200))));
  },
  announce: (text) => addDoc(collection(db, 'announcements'), { text, by: state.me.username, createdAt: serverTimestamp() }),
  removeAnnouncement: (id) => deleteDoc(doc(db, 'announcements', id)),
  setEvent: (id, name, active) => setDoc(doc(db, 'events', id), { name, active }),
  async reports() { return rows(await getDocs(collection(db, 'reports'))); },
  dismissReport: (id) => deleteDoc(doc(db, 'reports', id)),
  deleteChat: (id) => deleteDoc(doc(db, 'chat', id)),
};

export async function ensureFounderRewards() {
  const me = state.me;
  if (!isOwner() || (me.badges.includes('founder') && me.pets.includes('founder_dash'))) return;
  await updateDoc(userRef(state.uid), {
    badges: [...new Set([...me.badges, 'founder'])],
    pets: [...new Set([...me.pets, 'founder_dash'])],
  });
}
