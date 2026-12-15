// Starts the app: login, profile setup and page switching.
import {
  configured, auth, db, doc, onSnapshot, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from './firebase.js';
import { h, act, toast, friendlyError } from './ui.js';
import { dashSVG, petSVG } from './art.js';
import { STARTERS, petById, levelFromXp } from './data.js';
import { state, createProfile, heartbeat, isAdmin, ensureFounderRewards } from './db.js';
import * as pages from './pages.js';
import { adminPage } from './admin.js';

const view = document.getElementById('view');
const nav = document.getElementById('nav');
const stats = document.getElementById('stats');
document.getElementById('logo').innerHTML = dashSVG(40);

const MENU = [['home', 'Home'], ['play', 'Play'], ['inventory', 'Pets'], ['friends', 'Friends'],
  ['leaderboards', 'Ranks'], ['chat', 'Chat'], ['profile', 'Profile'], ['settings', 'Settings']];
const ROUTES = { ...pages, admin: adminPage };

let wasLoggedIn = false, cleanup = null, unwatchMe = null, beat = null, renderId = 0, signature = '';

async function render() {
  const id = ++renderId;
  cleanup?.(); cleanup = null;
  if (!state.me) return;
  if (state.me.banned) {
    nav.replaceChildren();
    return view.replaceChildren(h('section', { class: 'card center' }, h('h1', {}, 'Account banned'),
      h('p', {}, 'Ask the game owner if you think this is a mistake.'),
      h('button', { class: 'btn', onclick: act(() => signOut(auth)) }, 'Log out')));
  }
  let [page, arg] = location.hash.slice(1).split('/');
  if (!ROUTES[page] || (page === 'admin' && !isAdmin())) page = 'home';
  drawNav(page);
  const root = h('div', {});
  view.replaceChildren(root);
  try {
    const stop = await ROUTES[page](root, arg);
    if (id === renderId) cleanup = stop || null;
    else stop?.();
  } catch (err) {
    console.error(err);
    toast(friendlyError(err), true);
  }
}

function drawNav(page) {
  const items = isAdmin() ? [...MENU, ['admin', 'Admin']] : MENU;
  nav.replaceChildren(...items.map(([id, label]) =>
    h('a', { href: `#${id}`, class: id === page ? 'on' : '', 'aria-current': id === page ? 'page' : null }, label)));
}

function drawStats() {
  stats.textContent = state.me ? `⭐ ${levelFromXp(state.me.xp)}   🪙 ${state.me.coins}` : '';
}

function authScreen() {
  const email = h('input', { type: 'email', placeholder: 'Email', required: true, autocomplete: 'email', 'aria-label': 'Email' });
  const password = h('input', { type: 'password', placeholder: 'Password (6+ characters)', required: true, minlength: 6, 'aria-label': 'Password' });
  view.replaceChildren(h('section', { class: 'card center auth' },
    h('div', { art: dashSVG(160) }),
    h('h1', {}, 'MathDash'),
    h('p', {}, 'Race through worlds, solve math and collect pets!'),
    h('form', { onsubmit: act(async (e) => {
      const signUp = e.submitter.value === 'signup';
      await (signUp ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email.value, password.value);
    }) }, email, password,
      h('button', { class: 'btn big', value: 'login' }, 'Log in'),
      h('button', { class: 'btn big green', value: 'signup' }, 'Sign up')),
    h('button', { class: 'link', onclick: act(async () => {
      if (!email.value) throw new Error('Type your email first.');
      await sendPasswordResetEmail(auth, email.value);
      toast('If that email has an account, a reset link is on its way.');
    }) }, 'Forgot password?')));
}

function setupScreen() {
  let starter = STARTERS[0];
  const username = h('input', { placeholder: 'Username (like Jayden123)', required: true, maxlength: 16, 'aria-label': 'Username' });
  const display = h('input', { placeholder: 'Display name', required: true, maxlength: 20, 'aria-label': 'Display name' });
  const picks = STARTERS.map((id) => h('button', {
    type: 'button', class: 'pet' + (id === starter ? ' equipped' : ''), 'data-pet': id,
    onclick: () => { starter = id; picks.forEach((b) => b.classList.toggle('equipped', b.dataset.pet === id)); },
  }, h('div', { art: petSVG(id, 64) }), h('strong', {}, petById(id).name)));
  view.replaceChildren(h('section', { class: 'card center auth' },
    h('h1', {}, 'Make your player'),
    h('p', {}, 'Do not use your real full name.'),
    h('form', { onsubmit: act(() => createProfile(username.value.trim(), display.value.trim(), starter)) },
      username, display, h('h2', {}, 'Pick your first pet'), h('div', { class: 'grid' }, picks),
      h('button', { class: 'btn big green' }, 'Start dashing')),
    h('button', { class: 'link', onclick: act(() => signOut(auth)) }, 'Log out')));
}

function reset() {
  renderId++;
  cleanup?.(); cleanup = null;
  unwatchMe?.(); unwatchMe = null;
  clearInterval(beat);
  state.me = null; signature = '';
  nav.replaceChildren();
  drawStats();
}

if (!configured) {
  view.replaceChildren(h('section', { class: 'card center' }, h('div', { art: dashSVG(160) }),
    h('h1', {}, 'Almost there!'),
    h('p', {}, 'Paste your Firebase keys into js/firebase-config.js. Step 2 of the README shows how.')));
} else {
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  onAuthStateChanged(auth, (user) => {
    reset();
    state.uid = user?.uid || null;
    if (!user) {
      // After logging out, the next login starts on Home.
      if (wasLoggedIn) history.replaceState(null, '', location.pathname);
      wasLoggedIn = false;
      return authScreen();
    }
    wasLoggedIn = true;
    let inSetup = false;
    // Watching your own record means gifts from an admin show up instantly.
    unwatchMe = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (!snap.exists()) {
        state.me = null;
        if (!inSetup) { inSetup = true; nav.replaceChildren(); setupScreen(); }
        return;
      }
      const first = !state.me;
      inSetup = false;
      state.me = { id: user.uid, ...snap.data() };
      drawStats();
      if (first) {
        clearInterval(beat);
        beat = setInterval(() => heartbeat().catch(console.error), 60000);
        heartbeat().catch(console.error);
      }
      ensureFounderRewards().catch(console.error);
      const { role, banned, muted, pets, equippedPet, favorites, coins, displayName, username } = state.me;
      const next = JSON.stringify([role, banned, muted, pets, equippedPet, favorites, coins, displayName, username]);
      const changed = next !== signature;
      signature = next;
      const page = location.hash.slice(1).split('/')[0];
      // Redraw only pages that show this data, so a race or a form is never interrupted.
      if (first || banned || (changed && ['', 'home', 'inventory'].includes(page))) render();
      else if (changed) drawNav(page);
    }, (err) => toast(friendlyError(err), true));
  });
}
