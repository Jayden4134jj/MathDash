// Dash Race: the 60-second math race against friends' best scores or practice bots.
import { h, toast, friendlyError } from './ui.js';
import { dashSVG, petSVG } from './art.js';
import { GAME_SECONDS, MAX_SCORE, MODES } from './data.js';
import { saveGame, friendData, state } from './db.js';
import { sound, confetti, isMuted, toggleMute } from './fx.js';

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

export function makeQuestion(world, mode) {
  const kind = mode === 'mix' ? ['add', 'sub', 'mul', 'div'][rand(0, 3)] : mode;
  if (kind === 'add') { const a = rand(1, world.add), b = rand(1, world.add); return { text: `${a} + ${b}`, answer: a + b }; }
  if (kind === 'sub') { const a = rand(1, world.add), b = rand(1, world.add); return { text: `${a + b} − ${b}`, answer: a }; }
  const a = rand(2, world.mul), b = rand(2, world.mul);
  if (kind === 'mul') return { text: `${a} × ${b}`, answer: a * b };
  return { text: `${a * b} ÷ ${b}`, answer: a };
}

// Rivals are friends' best scores (replayed at a steady pace), topped up with bots.
async function pickRivals() {
  let friends = [];
  try { friends = (await friendData()).friends; } catch (err) { console.error(err); }
  const rivals = friends.filter((f) => f.bestScore > 0)
    .sort(() => Math.random() - 0.5).slice(0, 3)
    .map((f) => ({ name: f.displayName, note: 'best run', pet: f.equippedPet, final: f.bestScore }));
  const mine = Math.max(8, state.me.bestScore);
  const bots = [['Zippy Bot', 'pebble', 0.6], ['Bolt Bot', 'ziggy', 0.85], ['Turbo Bot', 'orbit', 1.1]];
  for (const [name, pet, skill] of bots) {
    if (rivals.length >= 3) break;
    rivals.push({ name, note: 'bot', pet, final: Math.max(3, Math.round(mine * skill)) });
  }
  return rivals;
}

const PLACES = ['1st', '2nd', '3rd', '4th'];

// Starts a race inside `root`. Returns a function that cancels it.
export function startRace(root, world, mode, onExit) {
  let score = 0, streak = 0, best = 0, typed = '', question, shown = '';
  let over = false, locked = false, running = false, endsAt = 0, goal = 20, timer = null, rivals = [];
  const waits = [];
  const later = (fn, ms) => waits.push(setTimeout(fn, ms));

  const timeEl = h('strong', {}, String(GAME_SECONDS));
  const scoreEl = h('strong', {}, '0');
  const placeEl = h('strong', {}, '–');
  const streakEl = h('div', { class: 'streak' });
  const questionEl = h('div', { class: 'question', 'aria-live': 'polite' });
  const answerEl = h('div', { class: 'answer' }, '?');
  const lanes = h('div', { class: 'lanes' });
  const stage = h('div', { class: 'stage' }, questionEl, answerEl);

  const key = (label, fn, cls = '') => h('button', { type: 'button', class: 'key ' + cls, onclick: fn }, label);
  const pad = h('div', { class: 'keypad' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => key(n, () => press(n))),
    key('⌫', () => press('Backspace'), 'del'), key('0', () => press('0')), key('Go', () => press('Enter'), 'go'));
  const mute = h('button', { type: 'button', class: 'chip', 'aria-label': 'Sound on or off', onclick: () => { mute.textContent = toggleMute() ? '🔇' : '🔊'; } }, isMuted() ? '🔇' : '🔊');

  document.body.classList.add('racing');
  root.replaceChildren(h('section', { class: 'race' },
    h('div', { class: 'race-top' },
      h('span', { class: 'chip' }, '⏱ ', timeEl),
      h('span', { class: 'chip' }, '✅ ', scoreEl),
      h('span', { class: 'chip' }, '🏁 ', placeEl), mute),
    h('p', { class: 'where' }, `${world.name} · ${MODES.find((m) => m.id === mode).name}`),
    lanes, streakEl, stage, pad,
    h('button', { type: 'button', class: 'link', onclick: () => { stop(); onExit(); } }, 'Quit race')));

  const lane = (racer, mineLane) => {
    const runner = h('div', { class: 'runner', art: mineLane
      ? dashSVG(40) + (state.me.equippedPet ? petSVG(state.me.equippedPet, 30) : '')
      : petSVG(racer.pet, 36) || dashSVG(36) });
    const count = h('b', {}, '0');
    const el = h('div', { class: 'lane' + (mineLane ? ' you' : '') },
      h('span', { class: 'lane-name' }, racer.name, h('small', {}, racer.note)),
      h('div', { class: 'road' }, runner), count);
    return Object.assign(racer, { el, runner, count, now: 0 });
  };
  const me = { name: 'You', note: '', final: 0 };

  function place() { return 1 + rivals.filter((r) => r.now > score).length; }

  function draw() {
    const elapsed = running ? 1 - Math.max(0, endsAt - Date.now()) / (GAME_SECONDS * 1000) : 0;
    for (const r of rivals) r.now = Math.floor(r.final * elapsed);
    me.now = score;
    for (const r of [me, ...rivals]) {
      r.runner.style.setProperty('--at', Math.min(1, r.now / goal));
      r.count.textContent = r.now;
    }
    placeEl.textContent = PLACES[place() - 1];
  }

  function next() {
    do { question = makeQuestion(world, mode); } while (question.text === shown);
    shown = question.text;
    typed = '';
    questionEl.textContent = question.text;
    answerEl.textContent = '?';
    stage.classList.remove('pop'); void stage.offsetWidth; stage.classList.add('pop');
  }

  function check() {
    if (Number(typed) === question.answer) {
      score += 1; streak += 1; best = Math.max(best, streak);
      scoreEl.textContent = score;
      sound.right(streak);
      streakEl.textContent = streak >= 3 ? `🔥 ${streak} in a row!` : '';
      const plus = h('span', { class: 'plus' }, '+1');
      stage.append(plus);
      later(() => plus.remove(), 600);
      if (streak % 10 === 0) confetti(40);
      draw();
      if (score >= MAX_SCORE) return finish();
      next();
    } else {
      locked = true; streak = 0;
      streakEl.textContent = '';
      sound.wrong();
      answerEl.classList.add('wrong');
      later(() => { locked = false; typed = ''; answerEl.textContent = '?'; answerEl.classList.remove('wrong'); }, 700);
    }
  }

  function press(k) {
    if (!running || over || locked) return;
    if (k === 'Backspace') typed = typed.slice(0, -1);
    else if (k === 'Enter') { if (typed) check(); return; }
    else if (typed.length < 6) typed += k;
    answerEl.textContent = typed || '?';
    // Correct answers go through right away, no Enter needed.
    if (typed && Number(typed) === question.answer) check();
  }

  const onKey = (e) => {
    if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Enter') { e.preventDefault(); press(e.key); }
  };
  document.addEventListener('keydown', onKey);

  function countdown(step) {
    if (over) return;
    if (step > 0) {
      questionEl.textContent = step;
      stage.classList.remove('pop'); void stage.offsetWidth; stage.classList.add('pop');
      sound.tick();
      return later(() => countdown(step - 1), 800);
    }
    sound.go();
    running = true;
    endsAt = Date.now() + GAME_SECONDS * 1000;
    next();
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      timeEl.textContent = left;
      timeEl.parentElement.classList.toggle('hurry', left <= 10);
      draw();
      if (left === 0) finish();
    }, 200);
  }

  function stop() {
    over = true;
    document.body.classList.remove('racing');
    clearInterval(timer);
    waits.forEach(clearTimeout);
    document.removeEventListener('keydown', onKey);
  }

  async function finish() {
    if (over) return;
    draw();
    stop();
    const standings = [me, ...rivals].map((r) => ({ ...r, total: r === me ? score : r.final }))
      .sort((a, b) => b.total - a.total || (a.name === 'You' ? -1 : b.name === 'You' ? 1 : 0));
    const rank = standings.findIndex((r) => r.name === 'You') + 1;
    const step = (i) => h('div', { class: `step p${i + 1}` + (standings[i].name === 'You' ? ' you' : '') },
      h('div', { art: standings[i].name === 'You' ? dashSVG(64) : petSVG(standings[i].pet, 58) || dashSVG(58) }),
      h('strong', {}, standings[i].name), h('small', {}, `${standings[i].total} ✅`),
      h('div', { class: 'block' }, String(i + 1)));
    const body = h('div', {}, h('p', {}, 'Saving your rewards…'));
    root.replaceChildren(h('section', { class: 'card center results' },
      h('h1', {}, score > 0 && rank === 1 ? '🏆 You win!' : `You finished ${PLACES[rank - 1]}`),
      h('div', { class: 'podium' }, step(1), step(0), step(2)),
      h('p', {}, `${score} correct · longest streak ${best}`),
      body,
      h('button', { class: 'btn big green', onclick: onExit }, 'Race again')));
    if (score > 0 && rank === 1) { sound.win(); confetti(); }
    const save = async () => {
      try {
        const reward = await saveGame(world.id, mode, score);
        body.replaceChildren(
          h('p', { class: 'reward' }, `+${reward.xp} XP   ·   +${reward.coins} coins`),
          reward.newLevel ? h('p', { class: 'levelup' }, `⭐ Level up! You are level ${reward.newLevel}`) : '');
        if (reward.newLevel) { sound.win(); confetti(); }
      } catch (err) {
        console.error(err);
        toast(friendlyError(err), true);
        body.replaceChildren(h('p', {}, 'Your rewards did not save. Check your internet.'),
          h('button', { class: 'btn alt', onclick: save }, 'Try again'));
      }
    };
    await save();
  }

  questionEl.textContent = 'Get ready…';
  pickRivals().then((picked) => {
    if (over) return;
    rivals = picked.map((r) => lane(r, false));
    lane(me, true);
    goal = Math.max(20, Math.ceil(Math.max(...rivals.map((r) => r.final)) * 1.15));
    lanes.replaceChildren(me.el, ...rivals.map((r) => r.el));
    draw();
    countdown(3);
  });
  return stop;
}
