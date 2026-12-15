// The walkable world: see other players, chat with safe lines, and start races.
import { h, act, toast, friendlyError } from './ui.js';
import { dashSVG, petSVG } from './art.js';
import { WORLDS, MODES, CHAT_LINES, REPORT_REASONS, levelFromXp } from './data.js';
import { state, getUser, friendData, sendRequest, report } from './db.js';
import { MAP, SPOTS, mapSVG } from './scenery.js';
import { joinWorld } from './presence.js';
import { startRace } from './game.js';

const SPEED = 260; // map pixels per second
const COLORS = ['#1f74ea', '#e23b3b', '#12a85a', '#8b3fd1', '#e08a00', '#d6338a'];
const colorFor = (uid) => COLORS[[...uid].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function remember(id) { try { localStorage.setItem('mathdash-world', id); } catch { /* storage blocked */ } }
function lastWorld() { try { return localStorage.getItem('mathdash-world'); } catch { return null; } }

function makeAvatar(uid) {
  const body = h('div', { class: 'body' });
  const pet = h('div', { class: 'follower' });
  const tag = h('div', { class: 'nametag' });
  const bubble = h('div', { class: 'bubble', hidden: true });
  const el = h('div', { class: 'avatar-w' }, bubble, pet, body, tag);
  return { uid, el, body, pet, tag, bubble, x: 600, y: 600, tx: 600, ty: 600, sayAt: 0, user: null, look: '' };
}

function dress(a, user, star) {
  a.user = user;
  const look = `${user.equippedPet}|${user.displayName}|${levelFromXp(user.xp)}|${user.role}|${star}`;
  if (look === a.look) return;
  a.look = look;
  a.body.innerHTML = dashSVG(72).replaceAll('#1f74ea', colorFor(a.uid));
  a.pet.innerHTML = user.equippedPet ? petSVG(user.equippedPet, 40) : '';
  a.tag.textContent = `${user.role === 'owner' ? '👑 ' : ''}${star ? '⭐ ' : ''}${user.displayName} · ${levelFromXp(user.xp)}`;
}

function speak(a, line) {
  a.bubble.textContent = CHAT_LINES[line] ?? '';
  a.bubble.hidden = !a.bubble.textContent;
  clearTimeout(a.hush);
  a.hush = setTimeout(() => { a.bubble.hidden = true; }, 4000);
}

export function worldPage(root) {
  const level = levelFromXp(state.me.xp);
  const unlocked = WORLDS.filter((w) => level >= w.level);
  let world = unlocked.find((w) => w.id === lastWorld()) || unlocked.at(-1);
  let room = null, frame = null, stopRace = null, target = null, lastSaid = 0, lastSent = 0, leaving = false;
  const keys = new Set();
  const others = new Map();
  const users = new Map(); // uid -> { user, at }
  let friends = new Set();
  const me = makeAvatar(state.uid);
  me.el.classList.add('me');

  const layer = h('div', { class: 'map' });
  const count = h('span', { class: 'chip count' }, '👥 1 here');
  const action = h('button', { class: 'btn big green action', hidden: true });
  const phrases = h('div', { class: 'sheet say-sheet', hidden: true }, CHAT_LINES.map((line, i) =>
    h('button', { class: 'phrase', onclick: () => say(i) }, line)));
  const card = h('div', { class: 'sheet', hidden: true });
  const view = h('div', { class: 'viewport' }, layer,
    h('div', { class: 'hud top' }, count),
    h('div', { class: 'hud bottom' },
      h('button', { class: 'btn alt', onclick: () => { card.hidden = true; phrases.hidden = !phrases.hidden; } }, '💬 Say'),
      action,
      h('button', { class: 'btn race-now', onclick: () => pickMode() }, '🏁 Race')),
    phrases, card);
  const switcher = h('div', { class: 'switcher' }, WORLDS.map((w) => h('button', {
    class: 'wbtn' + (level >= w.level ? '' : ' locked'), 'data-world': w.id, style: `--c:${w.ground}`,
    onclick: () => (level >= w.level ? enter(w) : toast(`Reach level ${w.level} to open ${w.name}.`, true)),
  }, level >= w.level ? w.name : `🔒 ${w.name}`)));
  const holder = h('div', {});
  root.append(holder);

  const fail = (err) => { console.error(err); toast('Could not reach the live world. ' + friendlyError(err), true); };

  function say(line) {
    if (state.me.muted) return toast('You are muted right now.', true);
    if (Date.now() - lastSaid < 2000) return toast('Slow down a little!', true);
    lastSaid = Date.now();
    phrases.hidden = true;
    speak(me, line);
    room.say(line);
  }

  function showPlayer(a) {
    const user = a.user;
    const reason = h('select', { 'aria-label': 'Report reason' }, REPORT_REASONS.map((r, i) => h('option', { value: i }, r)));
    phrases.hidden = true;
    card.hidden = false;
    card.replaceChildren(
      h('h2', {}, user.displayName), h('p', {}, `@${user.username} · Level ${levelFromXp(user.xp)}`),
      h('div', { class: 'inline' },
        h('button', { class: 'btn small green', onclick: act(async () => { await sendRequest(a.uid); toast('Done!'); }) }, 'Add friend'),
        h('a', { class: 'btn small', href: `#profile/${a.uid}` }, 'Profile'),
        h('button', { class: 'btn small alt', onclick: () => { card.hidden = true; } }, 'Close')),
      h('div', { class: 'inline' }, reason,
        h('button', { class: 'btn small alt', onclick: act(async () => { await report(user, Number(reason.value)); toast('Thanks. An admin will look.'); }) }, 'Report')));
  }

  async function lookup(uid) {
    const known = users.get(uid);
    if (known && Date.now() - known.at < 120000) return known.user;
    users.set(uid, { user: known?.user || null, at: Date.now() });
    const user = await getUser(uid);
    users.set(uid, { user, at: Date.now() });
    return user;
  }

  function onPlayers(list, now) {
    const here = new Set(list.map(([uid]) => uid));
    for (const [uid, a] of others) if (!here.has(uid)) { a.el.remove(); others.delete(uid); }
    for (const [uid, p] of list) {
      let a = others.get(uid);
      if (!a) {
        a = makeAvatar(uid);
        a.x = a.tx = p.x; a.y = a.ty = p.y;
        a.el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (a.user) showPlayer(a); });
        others.set(uid, a);
      }
      a.tx = clamp(p.x, 0, MAP.w); a.ty = clamp(p.y, 0, MAP.h);
      a.el.classList.toggle('busy', !!p.busy);
      lookup(uid).then((user) => {
        if (others.get(uid) !== a) return;
        if (!user || user.banned) { a.el.remove(); return; }
        dress(a, user, friends.has(uid));
        if (!a.el.isConnected) layer.append(a.el);
        if (p.sayAt > a.sayAt && now - p.sayAt < 4000 && !user.muted) speak(a, p.say);
        a.sayAt = p.sayAt || 0;
        updateCount();
      }).catch(console.error);
    }
    updateCount();
  }

  function updateCount() {
    const n = 1 + [...others.values()].filter((a) => a.el.isConnected).length;
    count.textContent = room?.offline ? 'Live players are off (see README)' : `👥 ${n} here`;
  }

  function step(a, dt) {
    const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
    const moving = dist > 1;
    if (moving) {
      const move = Math.min(dist, SPEED * dt);
      a.x += (dx / dist) * move; a.y += (dy / dist) * move;
      if (Math.abs(dx) > 2) a.el.classList.toggle('left', dx < 0);
    }
    a.el.classList.toggle('walking', moving);
    a.el.style.transform = `translate(${a.x}px, ${a.y}px)`;
    a.el.style.zIndex = Math.round(a.y);
  }

  let before = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    const kx = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    const ky = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);
    if (kx || ky) {
      me.tx = clamp(me.x + kx * 60, 40, MAP.w - 40); me.ty = clamp(me.y + ky * 60, 120, MAP.h - 30);
      if (now - lastSent > 200) { lastSent = now; room.move(me.tx, me.ty); }
    }
    step(me, dt);
    for (const a of others.values()) step(a, dt);

    // Camera follows you, without showing past the edge of the map.
    const vw = view.clientWidth, vh = view.clientHeight;
    const zoom = Math.max(0.75, vw / MAP.w, vh / MAP.h);
    const cx = clamp(vw / 2 - me.x * zoom, vw - MAP.w * zoom, 0);
    const cy = clamp(vh / 2 - me.y * zoom, vh - MAP.h * zoom, 0);
    layer.style.transform = `translate(${cx}px, ${cy}px) scale(${zoom})`;
    view.dataset.zoom = zoom; view.dataset.cx = cx; view.dataset.cy = cy;

    const spot = SPOTS.find((s) => Math.hypot(s.x - me.x, s.y - me.y) < 110);
    if (spot !== target) {
      target = spot;
      action.hidden = !spot;
      if (spot) action.textContent = spot.label;
    }
    frame = requestAnimationFrame(tick);
  }

  action.addEventListener('click', () => {
    if (!target) return;
    if (target.page) location.hash = target.page; else pickMode();
  });

  view.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.hud, .sheet')) return;
    phrases.hidden = true; card.hidden = true;
    const box = view.getBoundingClientRect();
    const zoom = Number(view.dataset.zoom) || 1;
    me.tx = clamp((e.clientX - box.left - Number(view.dataset.cx)) / zoom, 40, MAP.w - 40);
    me.ty = clamp((e.clientY - box.top - Number(view.dataset.cy)) / zoom, 120, MAP.h - 30);
    room.move(me.tx, me.ty);
  });

  const typing = (e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName);
  const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const onDown = (e) => {
    if (stopRace || typing(e) || !/^(Arrow\w+|[wasd])$/.test(keyName(e))) return;
    e.preventDefault(); keys.add(keyName(e));
  };
  const onUp = (e) => {
    if (keys.delete(keyName(e)) && !keys.size) { me.tx = me.x; me.ty = me.y; room.move(me.x, me.y); }
  };
  const onBlur = () => keys.clear();
  document.addEventListener('keydown', onDown);
  document.addEventListener('keyup', onUp);
  addEventListener('blur', onBlur);

  const fit = () => { if (view.isConnected) view.style.height = `${Math.max(360, innerHeight - view.getBoundingClientRect().top - 8)}px`; };
  addEventListener('resize', fit);

  function show() {
    stopRace?.(); stopRace = null;
    document.body.classList.add('inworld');
    holder.replaceChildren(switcher, view);
    room.busy(false);
    fit();
    cancelAnimationFrame(frame);
    before = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function pickMode() {
    phrases.hidden = true;
    card.hidden = false;
    card.replaceChildren(h('h2', {}, `${world.name}: pick your math`),
      h('div', { class: 'modes' }, MODES.map((m) => h('button', { class: 'mode', 'data-mode': m.id, onclick: () => race(m.id) },
        h('span', {}, m.sign), m.name))),
      h('button', { class: 'link', onclick: () => { card.hidden = true; } }, 'Keep exploring'));
  }

  function race(mode) {
    if (leaving) return;
    card.hidden = true;
    keys.clear();
    cancelAnimationFrame(frame);
    document.body.classList.remove('inworld');
    room.busy(true);
    stopRace = startRace(holder, world, mode, show);
  }

  function enter(next) {
    room?.leave();
    world = next;
    remember(world.id);
    for (const a of others.values()) a.el.remove();
    others.clear();
    card.hidden = true; phrases.hidden = true;
    me.x = me.tx = 540 + Math.random() * 120;
    me.y = me.ty = 570 + Math.random() * 60;
    layer.innerHTML = mapSVG(world.id);
    layer.append(me.el);
    dress(me, state.me, false);
    switcher.querySelectorAll('.wbtn').forEach((b) => b.classList.toggle('on', b.dataset.world === world.id));
    room = joinWorld(world.id, state.uid, me, onPlayers, fail);
    updateCount();
  }

  enter(world);
  show();
  friendData().then((d) => {
    friends = new Set(d.friends.map((f) => f.id));
    for (const a of others.values()) if (a.user) dress(a, a.user, friends.has(a.uid));
  }).catch(console.error);

  return () => {
    leaving = true;
    stopRace?.();
    cancelAnimationFrame(frame);
    room.leave();
    document.body.classList.remove('inworld');
    document.removeEventListener('keydown', onDown);
    document.removeEventListener('keyup', onUp);
    removeEventListener('blur', onBlur);
    removeEventListener('resize', fit);
  };
}
