// Draws each world's map in code. The map is 1200 x 900.
export const MAP = { w: 1200, h: 900 };

export const SPOTS = [
  { id: 'gate', x: 600, y: 300, label: '▶ Start a race' },
  { id: 'shop', x: 220, y: 440, label: '🐾 Visit the pet shop', page: 'inventory' },
  { id: 'cup', x: 980, y: 440, label: '🏆 See the leaderboards', page: 'leaderboards' },
];

const THEMES = {
  meadow:  { ground: '#4cc96a', patch: '#3db95b', path: '#f3dca0', water: '#4db8ff', deco: 'tree' },
  lagoon:  { ground: '#f6dd95', patch: '#eacb76', path: '#fff0c4', water: '#1f8fe0', deco: 'palm' },
  volcano: { ground: '#7a3b3b', patch: '#682f33', path: '#b9786a', water: '#ff7a1a', deco: 'rock' },
  sky:     { ground: '#bfe3ff', patch: '#d8efff', path: '#ffffff', water: '#8fc8ff', deco: 'cloud' },
  galaxy:  { ground: '#231b52', patch: '#2f2468', path: '#5a48a8', water: '#b14ce0', deco: 'crystal' },
};

const DECO = {
  tree: '<ellipse cy="4" rx="34" ry="10" fill="#0003"/><rect x="-7" y="-28" width="14" height="32" rx="4" fill="#8a5a32"/><circle cy="-52" r="34" fill="#1f8f46"/><circle cx="-20" cy="-36" r="22" fill="#27a352"/><circle cx="20" cy="-38" r="24" fill="#2fb45c"/><circle cx="8" cy="-60" r="5" fill="#e23b3b"/><circle cx="-16" cy="-40" r="5" fill="#e23b3b"/>',
  palm: '<ellipse cy="4" rx="30" ry="9" fill="#0003"/><path d="M-6 4Q4-35-2-68L10-68Q16-30 8 4Z" fill="#a8763e"/><path d="M4-68Q-34-92-52-58Q-24-72 4-64ZM4-68Q42-94 58-56Q30-72 4-64ZM4-70Q-6-112-34-104Q-8-94 2-66ZM4-70Q22-112 46-100Q20-94 8-66Z" fill="#1f9d55"/><circle cx="-2" cy="-64" r="7" fill="#8a5a32"/><circle cx="10" cy="-62" r="7" fill="#8a5a32"/>',
  rock: '<ellipse cy="4" rx="40" ry="11" fill="#0004"/><path d="M-40 4L-24-44L-4-30L12-64L40 4Z" fill="#4a2a2e"/><path d="M12-64L2-38L12-44L18-34L22-42Z" fill="#ff7a1a"/>',
  cloud: '<ellipse cy="6" rx="44" ry="9" fill="#3b7fd022"/><g fill="#fff"><circle cx="-22" cy="-16" r="22"/><circle cx="6" cy="-30" r="30"/><circle cx="32" cy="-14" r="20"/><rect x="-40" y="-18" width="88" height="22" rx="11"/></g>',
  crystal: '<ellipse cy="4" rx="32" ry="9" fill="#0005"/><path d="M-10 2L-22-34L-10-62L2-34Z" fill="#2fe0d0"/><path d="M4 2L-2-48L16-80L32-46L20 2Z" fill="#b14ce0"/><path d="M16-80L14-40L32-46Z" fill="#d98cff"/>',
};

// Scenery positions are fixed so everyone sees the same map.
const PLACES = [[70, 130], [180, 210], [340, 120], [860, 130], [1010, 220], [1130, 120], [70, 320], [1130, 350], [90, 620], [60, 830],
  [200, 760], [400, 850], [800, 860], [960, 780], [1130, 640], [1110, 850], [390, 230], [810, 230]];

export function mapSVG(worldId) {
  const t = THEMES[worldId];
  let dots = '';
  for (let i = 0; i < 90; i++) {
    const x = (i * 197) % 1200, y = (i * 331) % 900;
    if (worldId === 'galaxy') dots += `<circle cx="${x}" cy="${y}" r="${1 + (i % 3)}" fill="#fff" opacity=".8"/>`;
    else if (i % 2) dots += `<ellipse cx="${x}" cy="${y}" rx="${14 + (i % 5) * 6}" ry="${8 + (i % 4) * 3}" fill="${t.patch}"/>`;
    else if (worldId === 'meadow') dots += `<circle cx="${x}" cy="${y}" r="5" fill="${['#fff', '#ffd23f', '#ff6f7d'][i % 3]}"/>`;
  }
  return `<svg width="1200" height="900" viewBox="0 0 1200 900" aria-hidden="true">
  <rect width="1200" height="900" fill="${t.ground}"/>${dots}
  <path d="M600 320V600M600 600Q420 600 220 460M600 600Q780 600 980 460M600 600V900" fill="none" stroke="${t.path}" stroke-width="70" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="600" cy="600" r="100" fill="${t.path}"/>
  <ellipse cx="300" cy="680" rx="130" ry="70" fill="${t.water}" stroke="#ffffff88" stroke-width="8"/>
  <path d="M250 670q20-12 40 0t40 0M290 700q20-12 40 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  <g transform="translate(600 300)">
    <rect x="-130" y="-150" width="34" height="160" rx="8" fill="#e23b3b"/><rect x="96" y="-150" width="34" height="160" rx="8" fill="#1769e0"/>
    <rect x="-150" y="-190" width="300" height="70" rx="22" fill="#12a85a" stroke="#fff" stroke-width="7"/>
    <text y="-142" text-anchor="middle" font-size="40" font-weight="800" fill="#fff" font-family="Fredoka,sans-serif">DASH RACE</text></g>
  <g transform="translate(220 420)">
    <rect x="-90" y="-100" width="180" height="110" rx="10" fill="#fff3d6"/><path d="M-112-96L0-176L112-96Z" fill="#e23b3b"/>
    <rect x="-26" y="-50" width="52" height="60" rx="24" fill="#8a5a32"/>
    <text y="-70" text-anchor="middle" font-size="26" font-weight="800" fill="#10203f" font-family="Fredoka,sans-serif">PET SHOP</text></g>
  <g transform="translate(980 420)">
    <rect x="-60" y="-36" width="120" height="46" rx="6" fill="#8b97a8"/>
    <path d="M-44-150H44V-112Q40-74 0-70Q-40-74-44-112Z" fill="#ffd23f"/><path d="M-44-140h-22q0 34 30 40M44-140h22q0 34-30 40" fill="none" stroke="#ffd23f" stroke-width="10"/>
    <rect x="-10" y="-76" width="20" height="44" fill="#e0a800"/>
    <text y="-2" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" font-family="Fredoka,sans-serif">CHAMPIONS</text></g>
  ${PLACES.map(([x, y]) => `<g transform="translate(${x} ${y})">${DECO[t.deco]}</g>`).join('')}
</svg>`;
}
