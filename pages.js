// The screens players see.
import { h, act, toast, friendlyError } from './ui.js';
import { dashSVG, petSVG } from './art.js';
import { auth, sendPasswordResetEmail, signOut } from './firebase.js';
import * as data from './db.js';
import {
  WORLDS, PETS, TIERS, BADGES, CHAT_LINES, REPORT_REASONS,
  petById, levelFromXp, xpForLevel,
} from './data.js';

const { state } = data;
const title = (text) => h('h1', {}, text);
const card = (...kids) => h('section', { class: 'card' }, ...kids);
const empty = (text) => h('p', { class: 'muted' }, text);
const tierTag = (tier) => h('span', { class: 'tag', style: `background:${TIERS[tier].color}` }, TIERS[tier].name);

function playerRow(user, ...actions) {
  return h('li', { class: 'row' },
    h('span', { class: 'avatar', art: user.equippedPet ? petSVG(user.equippedPet, 44) : dashSVG(44) }),
    h('a', { href: `#profile/${user.id}`, class: 'who' },
      h('strong', {}, user.displayName),
      h('small', {}, `@${user.username} · Level ${levelFromXp(user.xp)}`)),
    h('span', { class: 'actions' }, ...actions));
}

export async function home(root) {
  const me = state.me;
  const level = levelFromXp(me.xp);
  const pct = Math.round(100 * (me.xp - xpForLevel(level)) / (xpForLevel(level + 1) - xpForLevel(level)));
  const news = h('div', {}, empty('Loading news…'));
  root.append(
    h('section', { class: 'card hero' },
      h('div', { art: dashSVG(150) }),
      h('div', {},
        h('h1', {}, `Ready to dash, ${me.displayName}?`),
        h('p', {}, `Level ${level} · ${xpForLevel(level + 1) - me.xp} XP to level ${level + 1}`),
        h('div', { class: 'bar' }, h('div', { style: `width:${pct}%` })),
        h('a', { href: '#play', class: 'btn big green pulse' }, '▶ ENTER THE WORLD'))),
    h('div', { class: 'tiles' }, [['inventory', '🐾', 'Pets'], ['friends', '🤝', 'Friends'], ['leaderboards', '🏆', 'Ranks'], ['chat', '💬', 'Chat']]
      .map(([page, icon, label]) => h('a', { href: `#${page}`, class: 'tile' }, h('span', {}, icon), label))),
    card(h('h2', {}, 'News'), news));
  const [posts, events] = await Promise.all([data.announcements(), data.getEvents()]);
  const items = [
    ...events.filter((e) => e.active).map((e) => h('p', { class: 'event' }, `🎉 ${e.name} is on!`)),
    ...posts.map((p) => h('p', { class: 'post' }, `📣 ${p.text}`)),
  ];
  news.replaceChildren(...(items.length ? items : [empty('No news yet.')]));
}

export { worldPage as play } from './world.js';

export async function inventory(root) {
  const me = state.me;
  const level = levelFromXp(me.xp);
  const festival = (await data.getEvents()).find((e) => e.id === 'festival').active;
  const run = (fn, done) => act(async () => { await fn(); if (done) toast(done); });

  const owned = PETS.filter((p) => me.pets.includes(p.id))
    .sort((a, b) => me.favorites.includes(b.id) - me.favorites.includes(a.id));
  const shop = PETS.filter((p) => p.price !== null && !me.pets.includes(p.id) && (!p.event || festival));

  root.append(title('Pet inventory'),
    owned.length ? h('div', { class: 'grid' }, owned.map((p) => {
      const on = me.equippedPet === p.id;
      const fav = me.favorites.includes(p.id);
      return h('div', { class: 'pet' + (on ? ' equipped' : ''), 'data-pet': p.id },
        h('button', {
          class: 'fav', title: 'Favorite', 'aria-pressed': String(fav),
          onclick: run(() => data.setFavorites(fav ? me.favorites.filter((x) => x !== p.id) : [...me.favorites, p.id])),
        }, fav ? '★' : '☆'),
        h('div', { art: petSVG(p.id, 90) }), h('strong', {}, p.name), tierTag(p.tier),
        h('button', { class: 'btn small' + (on ? ' alt' : ''), onclick: run(() => data.equipPet(on ? '' : p.id)) }, on ? 'Unequip' : 'Equip'));
    })) : empty('No pets yet. Win some coins and visit the shop!'),
    h('h2', {}, `Pet shop · you have ${me.coins} coins`),
    shop.length ? h('div', { class: 'grid' }, shop.map((p) => {
      const world = WORLDS.find((w) => w.id === p.world);
      const locked = world && level < world.level;
      return h('div', { class: 'pet shop' + (locked ? ' locked' : ''), 'data-pet': p.id },
        h('div', { art: petSVG(p.id, 90) }), h('strong', {}, p.name), tierTag(p.tier),
        h('small', {}, p.event ? 'Festival pet' : world.name),
        h('button', {
          class: 'btn small', disabled: locked || me.coins < p.price,
          onclick: run(() => data.buyPet(p.id), `${p.name} joined your team!`),
        }, locked ? `🔒 Level ${world.level}` : `${p.price} coins`));
    })) : empty('You collected every pet in the shop!'));
}

export async function friends(root) {
  const results = h('ul', { class: 'list' });
  const lists = h('div', {}, empty('Loading friends…'));
  const input = h('input', { placeholder: 'Username, like Jayden123', 'aria-label': 'Username', maxlength: 17 });
  root.append(title('Friends'),
    card(h('h2', {}, 'Find a player'),
      h('form', {
        class: 'inline', onsubmit: act(async () => {
          const user = await data.findUser(input.value);
          if (!user) return results.replaceChildren(empty('No player with that username.'));
          results.replaceChildren(playerRow(user, user.id === state.uid ? 'You' :
            h('button', { class: 'btn small', onclick: act(async () => { await data.sendRequest(user.id); toast('Friend request sent!'); await refresh(); }) }, 'Add friend')));
        }),
      }, input, h('button', { class: 'btn' }, 'Search')), results),
    lists);

  const button = (label, fn, cls = '') => h('button', { class: 'btn small ' + cls, onclick: act(async () => { await fn(); await refresh(); }) }, label);
  async function refresh() {
    const { incoming, outgoing, friends: all } = await data.friendData();
    all.sort((a, b) => data.isOnline(b) - data.isOnline(a));
    lists.replaceChildren(
      incoming.length ? card(h('h2', {}, 'Friend requests'), h('ul', { class: 'list' }, incoming.map((u) =>
        playerRow(u, button('Accept', () => data.acceptRequest(u.id)), button('No', () => data.declineRequest(u.id), 'alt'))))) : '',
      card(h('h2', {}, `Your friends (${all.length})`),
        all.length ? h('ul', { class: 'list' }, all.map((u) => playerRow(u,
          h('span', { class: data.isOnline(u) ? 'online' : 'offline' }, data.isOnline(u) ? '● Online' : '○ Offline'),
          button('Remove', () => data.removeFriend(u.id), 'alt')))) : empty('Search a username to add your first friend.')),
      outgoing.length ? card(h('h2', {}, 'Waiting for a reply'), h('ul', { class: 'list' }, outgoing.map((u) =>
        playerRow(u, button('Cancel', () => data.cancelRequest(u.id), 'alt'))))) : '');
  }
  await refresh();
  const timer = setInterval(() => refresh().catch(console.error), 60000);
  return () => clearInterval(timer);
}

export async function leaderboards(root) {
  const list = h('ol', { class: 'list ranked' });
  const podium = h('div', { class: 'podium' });
  const tabs = [['xp', 'Top XP', (u) => `${u.xp} XP`], ['bestScore', 'High scores', (u) => `${u.bestScore} correct`]];
  const show = async ([field, , format]) => {
    buttons.forEach((b) => b.classList.toggle('alt', b.dataset.field !== field));
    const users = await data.leaders(field);
    list.replaceChildren(...users.map((u) => playerRow(u, h('strong', {}, format(u)))));
    podium.replaceChildren(...[1, 0, 2].filter((i) => users[i]).map((i) => {
      const u = users[i];
      return h('a', { href: `#profile/${u.id}`, class: `step p${i + 1}` },
        h('div', { art: u.equippedPet ? petSVG(u.equippedPet, 60) : dashSVG(60) }),
        h('strong', {}, u.displayName), h('small', {}, format(u)),
        h('div', { class: 'block' }, String(i + 1)));
    }));
  };
  const buttons = tabs.map((t) => h('button', { class: 'btn', 'data-field': t[0], onclick: act(() => show(t)) }, t[1]));
  root.append(title('Leaderboards'), h('div', { class: 'tabs' }, buttons), card(podium, list));
  await show(tabs[0]);
}

export function chat(root) {
  const log = h('div', { class: 'chatlog' }, empty('Loading chat…'));
  root.append(title('Safe chat'), card(log,
    state.me.muted ? h('p', { class: 'muted' }, 'You are muted right now.') :
      h('div', { class: 'phrases' }, CHAT_LINES.map((line, i) => h('button', { class: 'phrase', onclick: act(() => data.sendChat(i)) }, line)))));
  return data.watchChat((messages) => {
    log.replaceChildren(...(messages.length ? messages.map((m) =>
      h('p', { class: m.uid === state.uid ? 'mine' : '' },
        h('a', { href: `#profile/${m.uid}` }, `@${m.username}`), ' ', CHAT_LINES[m.msg] ?? '')) : [empty('Say hi!')]));
    log.scrollTop = log.scrollHeight;
  }, (err) => toast(friendlyError(err), true));
}

export async function profile(root, uid = state.uid) {
  const user = await data.getUser(uid);
  if (!user) return root.append(title('Player not found'));
  const level = levelFromXp(user.xp);
  const badges = BADGES.filter((b) => user.badges.includes(b.id));
  const stat = (label, value) => h('div', { class: 'stat' }, h('strong', {}, String(value)), h('small', {}, label));
  const reason = h('select', { 'aria-label': 'Report reason' }, REPORT_REASONS.map((r, i) => h('option', { value: i }, r)));
  root.append(
    h('section', { class: 'card center' },
      h('div', { art: user.equippedPet ? petSVG(user.equippedPet, 130) : dashSVG(130) }),
      h('h1', {}, user.displayName), h('p', { class: 'muted' }, `@${user.username}`),
      user.role !== 'player' ? h('span', { class: 'tag', style: 'background:#e23b3b' }, user.role === 'owner' ? '👑 Owner' : '🛡 Admin') : '',
      h('div', { class: 'stats' }, stat('Level', level), stat('XP', user.xp), stat('Coins', user.coins),
        stat('Games', user.gamesPlayed), stat('Best score', user.bestScore), stat('Pets', user.pets.length)),
      h('p', {}, user.equippedPet ? `Equipped pet: ${petById(user.equippedPet)?.name}` : 'No pet equipped'),
      h('div', { class: 'badges' }, badges.length ? badges.map((b) => h('span', { class: 'badge' }, `${b.icon} ${b.name}`)) : empty('No badges yet'))),
    uid === state.uid ? '' : card(h('h2', {}, 'Actions'),
      h('div', { class: 'inline' },
        h('button', { class: 'btn', onclick: act(async () => { await data.sendRequest(uid); toast('Done!'); }) }, 'Add friend'),
        reason,
        h('button', { class: 'btn alt', onclick: act(async () => { await data.report(user, Number(reason.value)); toast('Thanks. An admin will look.'); }) }, 'Report'))));
}

export function settings(root) {
  const name = h('input', { value: state.me.displayName, maxlength: 20, 'aria-label': 'Display name' });
  root.append(title('Settings'),
    card(h('h2', {}, 'Display name'),
      h('form', { class: 'inline', onsubmit: act(async () => { await data.setDisplayName(name.value.trim()); toast('Saved!'); }) },
        name, h('button', { class: 'btn' }, 'Save'))),
    card(h('h2', {}, 'Account'),
      h('p', {}, `Username: @${state.me.username}`), h('p', {}, `Email: ${auth.currentUser.email}`),
      h('div', { class: 'inline' },
        h('button', { class: 'btn alt', onclick: act(async () => { await sendPasswordResetEmail(auth, auth.currentUser.email); toast('Password email sent.'); }) }, 'Change password'),
        h('button', { class: 'btn', onclick: act(() => signOut(auth)) }, 'Log out'))));
}
