// Admin panel. Hiding it is only for looks: firestore.rules is what actually blocks players.
import { h, act, toast } from './ui.js';
import * as data from './db.js';
import { PETS, BADGES, REPORT_REASONS, CHAT_LINES, levelFromXp } from './data.js';

const { state, admin } = data;
const card = (heading, ...kids) => h('section', { class: 'card' }, h('h2', {}, heading), ...kids);
const row = (...kids) => h('div', { class: 'inline' }, ...kids);
const button = (label, fn, cls = '') => h('button', { class: 'btn small ' + cls, onclick: act(fn) }, label);

export async function adminPage(root) {
  const owner = data.isOwner();
  let target = null;
  let typedAmount = 1000; // kept while you give several things
  const search = h('input', { placeholder: 'Username', 'aria-label': 'Player username', id: 'admin-search' });
  const panel = h('div', {}, h('p', { class: 'muted' }, 'Pick a player to manage.'));

  async function pick(uid) {
    target = await data.getUser(uid);
    if (target) renderPlayer(); else panel.replaceChildren(h('p', {}, 'Player not found.'));
  }
  const done = async (message) => { toast(message); await pick(target.id); };

  function renderPlayer() {
    const u = target;
    const locked = !owner && u.role !== 'player' && u.id !== state.uid;
    const amount = h('input', { type: 'number', value: typedAmount, min: 1, step: 1, 'aria-label': 'Amount', id: 'amount' });
    const value = () => {
      const n = Math.floor(Number(amount.value));
      if (!(n > 0 && n <= 1e9)) throw new Error('Type an amount from 1 to 1,000,000,000.');
      typedAmount = n;
      return n;
    };
    const pet = h('select', { 'aria-label': 'Pet', id: 'pet' }, PETS.filter((p) => owner || !p.ownerOnly).map((p) => h('option', { value: p.id }, `${p.name} (${p.tier})`)));
    const badge = h('select', { 'aria-label': 'Badge', id: 'badge' }, BADGES.filter((b) => owner || !b.ownerOnly).map((b) => h('option', { value: b.id }, `${b.icon} ${b.name}`)));
    const newName = h('input', { placeholder: 'New username', maxlength: 16, 'aria-label': 'New username', id: 'newname' });
    const number = (field, sign, label) => button(label, async () => { await admin.addNumber(u.id, field, sign * value()); await done('Updated.'); }, sign < 0 ? 'alt' : '');
    const flag = (field, label) => button(label, async () => { await admin.update(u.id, { [field]: !u[field] }); await done('Updated.'); }, 'alt');

    panel.replaceChildren(
      h('h3', {}, `@${u.username} (${u.role})`),
      h('p', { id: 'player-data' }, `Level ${levelFromXp(u.xp)} · ${u.xp} XP · ${u.coins} coins · ${u.gamesPlayed} games · best ${u.bestScore}`),
      h('p', {}, `Pets: ${u.pets.join(', ') || 'none'}. Badges: ${u.badges.join(', ') || 'none'}.${u.banned ? ' BANNED.' : ''}${u.muted ? ' MUTED.' : ''}`),
      locked ? h('p', {}, 'Only the owner can change another admin.') : h('div', { class: 'tools' },
        row(amount, number('xp', 1, 'Give XP'), number('xp', -1, 'Remove XP'), number('coins', 1, 'Give coins'), number('coins', -1, 'Remove coins')),
        row(pet, button('Give pet', async () => { await admin.givePet(u.id, pet.value); await done('Pet given.'); }),
          button('Remove pet', async () => { await admin.removePet(u.id, pet.value); await done('Pet removed.'); }, 'alt')),
        row(badge, button('Give badge', async () => { await admin.setBadge(u.id, badge.value, true); await done('Badge given.'); }),
          button('Remove badge', async () => { await admin.setBadge(u.id, badge.value, false); await done('Badge removed.'); }, 'alt')),
        row(newName, button('Change username', async () => { await admin.rename(u.id, newName.value.trim()); await done('Renamed.'); })),
        u.id === state.uid ? '' : row(flag('banned', u.banned ? 'Unban' : 'Ban'), flag('muted', u.muted ? 'Unmute' : 'Mute')),
        owner && u.id !== state.uid ? row(
          button(u.role === 'admin' ? 'Remove admin' : 'Make admin', async () => { await admin.update(u.id, { role: u.role === 'admin' ? 'player' : 'admin' }); await done('Role changed.'); }),
          button('Delete player data', async () => {
            if (!confirm(`Delete all game data for @${u.username}? This cannot be undone.`)) return;
            await admin.deletePlayer(u.id); toast('Deleted.'); panel.replaceChildren(); await loadPlayers();
          }, 'alt')) : ''));
  }

  const players = h('div', { class: 'chips' });
  async function loadPlayers() {
    const all = await admin.allPlayers();
    players.replaceChildren(...all.map((u) => h('button', { class: 'phrase', onclick: act(() => pick(u.id)) }, `@${u.username}${u.banned ? ' ⛔' : ''}`)));
  }

  // Gift one thing to every friend at once.
  const gift = h('select', { 'aria-label': 'Gift' },
    h('option', { value: 'coins' }, '500 coins'), h('option', { value: 'xp' }, '500 XP'),
    PETS.filter((p) => owner || !p.ownerOnly).map((p) => h('option', { value: p.id }, p.name)));
  const giftFriends = button('Send to all my friends', async () => {
    const { friends } = await data.friendData();
    const eligible = friends.filter((f) => owner || f.role === 'player');
    for (const f of eligible) {
      if (gift.value === 'coins' || gift.value === 'xp') await admin.addNumber(f.id, gift.value, 500);
      else await admin.givePet(f.id, gift.value);
    }
    toast(eligible.length ? `Sent to ${eligible.length} friend(s)!` : 'Add some friends first.');
  });

  const eventBox = h('div', {});
  async function loadEvents() {
    eventBox.replaceChildren(...(await data.getEvents()).map((e) => {
      const name = h('input', { value: e.name, maxlength: 60, 'aria-label': `${e.label} event name` });
      return row(h('strong', {}, e.label), name,
        button(e.active ? 'Turn off' : 'Turn on', async () => { await admin.setEvent(e.id, name.value.trim() || e.label, !e.active); await loadEvents(); }, e.active ? 'alt' : ''));
    }));
  }

  const announcement = h('input', { placeholder: 'Announcement for everyone', maxlength: 200, 'aria-label': 'Announcement', id: 'announcement' });
  const posted = h('div', {});
  async function loadPosts() {
    posted.replaceChildren(...(await data.announcements()).map((p) =>
      row(h('span', {}, p.text), button('Delete', async () => { await admin.removeAnnouncement(p.id); await loadPosts(); }, 'alt'))));
  }

  const reportBox = h('div', {});
  async function loadReports() {
    const list = await admin.reports();
    reportBox.replaceChildren(...(list.length ? list.map((r) => row(
      h('span', {}, `@${r.aboutName}: ${REPORT_REASONS[r.reason]}`),
      button('View player', () => pick(r.about)),
      button('Dismiss', async () => { await admin.dismissReport(r.id); await loadReports(); }, 'alt'))) : [h('p', { class: 'muted' }, 'No reports. 🎉')]));
  }

  const chatBox = h('div', { class: 'chatlog' });
  const stopChat = data.watchChat((messages) => chatBox.replaceChildren(...messages.map((m) => row(
    h('span', {}, `@${m.username}: ${CHAT_LINES[m.msg]}`),
    button('Delete', () => admin.deleteChat(m.id), 'alt'),
    button('Manage sender', () => pick(m.uid))))), console.error);

  root.append(h('h1', {}, owner ? '👑 Owner panel' : '🛡 Admin panel'),
    card('Players',
      h('form', { class: 'inline', onsubmit: act(async () => {
        const found = await data.findUser(search.value);
        if (found) await pick(found.id); else toast('No player with that username.', true);
      }) }, search, h('button', { class: 'btn' }, 'Find'),
        h('button', { type: 'button', class: 'btn alt', onclick: act(() => pick(state.uid)) }, 'Me')),
      players, panel),
    card('Gift my friends', row(gift, giftFriends)),
    card('Events', eventBox),
    card('Announcements',
      h('form', { class: 'inline', onsubmit: act(async () => {
        if (!announcement.value.trim()) return;
        await admin.announce(announcement.value.trim()); announcement.value = ''; await loadPosts(); toast('Posted!');
      }) }, announcement, h('button', { class: 'btn' }, 'Post')), posted),
    card('Reports', reportBox),
    card('Chat log', chatBox));

  await Promise.all([loadPlayers(), loadEvents(), loadPosts(), loadReports()]);
  return stopChat;
}
