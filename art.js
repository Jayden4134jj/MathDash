// All art is original SVG drawn in code, so there are no image files to manage.
export function dashSVG(size = 120) {
  return `<svg class="dash" width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Dash the mascot">
  <path d="M52 70 Q22 62 8 78 Q28 80 34 92 Q16 92 6 108 Q36 108 56 86Z" fill="#e23b3b"/>
  <ellipse cx="76" cy="178" rx="26" ry="13" fill="#e23b3b"/><ellipse cx="132" cy="178" rx="26" ry="13" fill="#e23b3b"/>
  <path d="M56 178h38M112 178h38" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <path d="M108 6 L84 46 h18 L92 70 L130 30 h-19 L126 6Z" fill="#22b861" stroke="#0f6b37" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="104" cy="112" r="64" fill="#1f74ea"/>
  <ellipse cx="108" cy="136" rx="38" ry="32" fill="#cfe4ff"/>
  <path d="M113 118 L96 142 h12 l-5 20 22-28 h-13 l8-16Z" fill="#22b861"/>
  <path d="M43 93 Q104 68 165 93 L163 78 Q104 50 45 78Z" fill="#e23b3b"/>
  <ellipse cx="86" cy="103" rx="15" ry="17" fill="#fff"/><ellipse cx="128" cy="103" rx="15" ry="17" fill="#fff"/>
  <circle cx="90" cy="105" r="8" fill="#10203f"/><circle cx="132" cy="105" r="8" fill="#10203f"/>
  <circle cx="93" cy="101" r="3" fill="#fff"/><circle cx="135" cy="101" r="3" fill="#fff"/>
  <path d="M93 122 Q108 136 124 122" fill="none" stroke="#10203f" stroke-width="5" stroke-linecap="round"/>
  <path d="M44 122 Q22 128 24 148" fill="none" stroke="#1f74ea" stroke-width="13" stroke-linecap="round"/>
  <path d="M164 118 Q190 108 184 86" fill="none" stroke="#1f74ea" stroke-width="13" stroke-linecap="round"/>
</svg>`;
}

const LOOKS = {
  pixel: ['#3b8cff', '#22b861', 'square'], ziggy: ['#22b861', '#e23b3b', 'antenna'],
  pebble: ['#8b97a8', '#3b8cff', 'round'], orbit: ['#e23b3b', '#3b8cff', 'ring'],
  nova: ['#5a63d8', '#ffd23f', 'star'], mossy: ['#3f9d4f', '#b7e36b', 'leaf'],
  splash: ['#22a7e0', '#c8f1ff', 'fin'], coral: ['#ff6f7d', '#ffd0a8', 'horns'],
  ember: ['#f2542d', '#ffd23f', 'point'], magmo: ['#8f2424', '#ff8c2b', 'horns'],
  zephyr: ['#8cc8ff', '#ffffff', 'wings'], comet: ['#4b2d8f', '#ff5fb0', 'ring'],
  confetti: ['#ff5fb0', '#22b861', 'star'], mini_dash: ['#1f74ea', '#22b861', 'bolt'],
  founder_dash: ['#ffc531', '#e23b3b', 'crown'],
};

const TOPS = {
  square: (a) => `<rect x="22" y="14" width="18" height="18" fill="${a}"/><rect x="60" y="14" width="18" height="18" fill="${a}"/>`,
  antenna: (a) => `<path d="M38 34 L30 12 M62 34 L70 12" stroke="${a}" stroke-width="5"/><circle cx="30" cy="12" r="7" fill="${a}"/><circle cx="70" cy="12" r="7" fill="${a}"/>`,
  round: (a) => `<circle cx="27" cy="30" r="13" fill="${a}"/><circle cx="73" cy="30" r="13" fill="${a}"/>`,
  ring: (a) => `<ellipse cx="50" cy="60" rx="47" ry="13" fill="none" stroke="${a}" stroke-width="5" transform="rotate(-18 50 60)"/>`,
  star: (a) => `<path d="M50 2l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="${a}"/>`,
  leaf: (a) => `<path d="M50 30Q34 2 62 6Q74 22 50 30Z" fill="${a}"/>`,
  fin: (a) => `<path d="M38 30Q52 0 70 28Z" fill="${a}"/><path d="M14 62L0 50v26zM86 62l14-12v26z" fill="${a}"/>`,
  horns: (a) => `<path d="M24 40L18 12l22 18zM76 40l6-28-22 18z" fill="${a}"/>`,
  point: (a) => `<path d="M20 46L22 10l24 22zM80 46L78 10 54 32z" fill="${a}"/>`,
  wings: (a) => `<path d="M20 62Q-6 34 4 76Q10 84 22 76zM80 62q26-28 16 14-6 8-18 0z" fill="${a}"/>`,
  bolt: (a) => `<path d="M54 2L40 24h10l-5 14 21-22H55l7-14z" fill="${a}"/>`,
  crown: (a) => `<path d="M28 32V8l12 12L50 4l10 16L72 8v24z" fill="#ffc531" stroke="${a}" stroke-width="3"/>`,
};

export function petSVG(id, size = 72) {
  const look = LOOKS[id];
  if (!look) return '';
  const [body, accent, top] = look;
  const behind = top !== 'ring';
  const shape = top === 'square'
    ? `<rect x="18" y="30" width="64" height="62" rx="12" fill="${body}"/>`
    : `<ellipse cx="50" cy="62" rx="33" ry="31" fill="${body}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
  ${behind ? TOPS[top](accent) : ''}${shape}${behind ? '' : TOPS[top](accent)}
  <circle cx="39" cy="57" r="7" fill="#fff"/><circle cx="61" cy="57" r="7" fill="#fff"/>
  <circle cx="40" cy="58" r="3.8" fill="#10203f"/><circle cx="62" cy="58" r="3.8" fill="#10203f"/>
  <path d="M42 72q8 8 16 0" fill="none" stroke="#10203f" stroke-width="3" stroke-linecap="round"/>
</svg>`;
}
