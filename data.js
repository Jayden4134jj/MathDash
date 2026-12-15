// Game content. If you change prices, worlds or chat lines, update firestore.rules to match.
export const GAME_SECONDS = 60;
export const MAX_SCORE = 90;

export const WORLDS = [
  { id: 'meadow',  name: 'Green Meadows', level: 1,  minXp: 0,     xpPer: 10, coinPer: 1, add: 10,  mul: 5,  sky: '#d9f7e3', ground: '#1faa59', blurb: 'Friendly numbers to warm up your legs.' },
  { id: 'lagoon',  name: 'Blue Lagoon',   level: 3,  minXp: 400,   xpPer: 12, coinPer: 1, add: 25,  mul: 9,  sky: '#d6ecff', ground: '#1769e0', blurb: 'Bigger sums and splashier times tables.' },
  { id: 'volcano', name: 'Red Volcano',   level: 5,  minXp: 1600,  xpPer: 15, coinPer: 2, add: 60,  mul: 12, sky: '#ffe0dc', ground: '#e23b3b', blurb: 'Things heat up. Full times tables.' },
  { id: 'sky',     name: 'Sky Kingdom',   level: 8,  minXp: 4900,  xpPer: 20, coinPer: 2, add: 150, mul: 15, sky: '#e7f3ff', ground: '#3b8cff', blurb: 'Three-digit math above the clouds.' },
  { id: 'galaxy',  name: 'Dash Galaxy',   level: 12, minXp: 12100, xpPer: 25, coinPer: 3, add: 500, mul: 20, sky: '#161b3d', ground: '#7a2ea8', blurb: 'The final frontier for math champions.' },
];

export const MODES = [
  { id: 'add', name: 'Addition', sign: '+' },
  { id: 'sub', name: 'Subtraction', sign: '−' },
  { id: 'mul', name: 'Multiplication', sign: '×' },
  { id: 'div', name: 'Division', sign: '÷' },
  { id: 'mix', name: 'Mixed Math', sign: '★' },
];

export const TIERS = {
  common: { name: 'Common', color: '#5f6b7a' },
  rare: { name: 'Rare', color: '#1769e0' },
  epic: { name: 'Epic', color: '#8b3fd1' },
  legendary: { name: 'Legendary', color: '#c77700' },
  mythic: { name: 'Mythic', color: '#e23b3b' },
  dash: { name: 'Dash', color: '#12894a' },
};

// price: null means it cannot be bought, only granted by an admin.
export const PETS = [
  { id: 'pixel',  name: 'Pixel',  tier: 'common',    price: 60,   world: 'meadow' },
  { id: 'ziggy',  name: 'Ziggy',  tier: 'common',    price: 60,   world: 'meadow' },
  { id: 'pebble', name: 'Pebble', tier: 'common',    price: 60,   world: 'meadow' },
  { id: 'orbit',  name: 'Orbit',  tier: 'common',    price: 60,   world: 'meadow' },
  { id: 'nova',   name: 'Nova',   tier: 'common',    price: 60,   world: 'meadow' },
  { id: 'mossy',  name: 'Mossy',  tier: 'rare',      price: 250,  world: 'meadow' },
  { id: 'splash', name: 'Splash', tier: 'rare',      price: 250,  world: 'lagoon' },
  { id: 'coral',  name: 'Coral',  tier: 'epic',      price: 700,  world: 'lagoon' },
  { id: 'ember',  name: 'Ember',  tier: 'epic',      price: 700,  world: 'volcano' },
  { id: 'magmo',  name: 'Magmo',  tier: 'legendary', price: 1800, world: 'volcano' },
  { id: 'zephyr', name: 'Zephyr', tier: 'legendary', price: 1800, world: 'sky' },
  { id: 'comet',  name: 'Comet',  tier: 'mythic',    price: 4500, world: 'galaxy' },
  { id: 'confetti', name: 'Confetti', tier: 'epic',  price: 300,  world: null, event: true },
  { id: 'mini_dash', name: 'Mini Dash', tier: 'dash', price: null, world: null },
  { id: 'founder_dash', name: 'Founder Dash', tier: 'dash', price: null, world: null, ownerOnly: true },
];
export const STARTERS = ['pixel', 'ziggy', 'pebble', 'orbit', 'nova'];

export const BADGES = [
  { id: 'founder', name: 'Founder', icon: '🏅', ownerOnly: true },
  { id: 'tester', name: 'Early Tester', icon: '🧪' },
  { id: 'champion', name: 'Champion', icon: '🏆' },
  { id: 'helper', name: 'Kind Helper', icon: '🤝' },
  { id: 'genius', name: 'Math Genius', icon: '🧠' },
];

// Chat stores only the number of the line, so nobody can type their own words.
// Add new lines at the END and raise the limit in firestore.rules.
export const CHAT_LINES = [
  'Hi! 👋', 'Good luck!', 'Great job! 🎉', 'Nice pet!', 'Wow!', 'Good game!',
  'Want to race?', 'I leveled up! ⭐', 'I got a new pet! 🐾', 'Keep going, you can do it!',
  'Thank you!', 'Bye! 👋', 'Math is fun!', 'That was close!',
];

export const REPORT_REASONS = ['Inappropriate name', 'Cheating', 'Being unkind', 'Something else'];

export const EVENTS = [
  { id: 'doubleXp', label: 'Double XP' },
  { id: 'doubleCoins', label: 'Double Coins' },
  { id: 'festival', label: 'Pet Festival (Confetti in shop)' },
];

export const RESERVED_NAMES = ['owner', 'admin', 'mathdash', 'dash', 'moderator'];
const BAD = /(fuck|shit|bitch|cunt|dick|penis|vagina|porn|sex|nazi)/i;
export const isClean = (text) => !BAD.test(text.replace(/[ _]/g, ''));

export const petById = (id) => PETS.find((p) => p.id === id);
export const worldById = (id) => WORLDS.find((w) => w.id === id);
export const levelFromXp = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
export const xpForLevel = (level) => 100 * (level - 1) ** 2;
