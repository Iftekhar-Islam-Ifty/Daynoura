// Crisp inline SVG icons and storybook scene preview illustrations for Daynoura.
// Zero external image dependencies — works 100% offline.

const svg = (paths, size = 18, extra = '') =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths}</svg>`;

const ICON_PATHS = {
  Today: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/>',
  Index: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3"/>',
  Year: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18M8 14h2M14 14h2M8 17h2"/>',
  Month: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  Week: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18M9 9v12M15 9v12"/>',
  'Daily plan': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  'Important dates': '<path d="M12 3l2.7 5.5L21 9.4l-4.5 4.4 1 6.2L12 17l-5.5 3 1-6.2L3 9.4l6.3-.9Z"/>',
  Habits: '<path d="M12 21c4.5-2.6 7-6.6 7-11a7 7 0 0 0-7-7 7 7 0 0 0-7 7c0 4.4 2.5 8.4 7 11Z"/><path d="m9 11 2 2 4-4"/>',
  Dreams: '<path d="M12 3c.6 4.2 4.8 8.4 9 9-4.2.6-8.4 4.8-9 9-.6-4.2-4.8-8.4-9-9 4.2-.6 8.4-4.8 9-9Z"/>',
  Goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  Projects: '<rect x="3" y="4" width="7" height="16" rx="2"/><rect x="14" y="4" width="7" height="10" rx="2"/>',
  'Weekly review': '<path d="M4 19h16M7 15v-4M12 15V7M17 15v-2"/>',
  Meals: '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6Z"/><path d="M7 7h10M9 4v3M15 4v3"/>',
  Groceries: '<path d="M6 7h12l1 13H5Z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  'Self care': '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
  Workouts: '<path d="M13 2 3 14h7l-1 8 10-12h-7Z"/>',
  Journal: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M4 19.5V5.5M9 8h7M9 12h5"/>',
  Notebook: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  Library: '<path d="M4 19.5V5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-1.5Z"/><path d="M9 3h5v18H9ZM14 6l4-1 2 14-4 1Z"/>',
  Sleep: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/><path d="M18 4v3M16.5 5.5h3" stroke-width="1.6"/>',
  Orchard: '<path d="M12 22V11"/><path d="M12 14c-4 0-6-2.5-6-6 3.5 0 6 2 6 6ZM12 11c0-4 2.5-7 6-7 0 4-2.5 7-6 7Z"/><path d="M7 22h10"/>',
  Breathe: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="6.5" r="3.5" opacity=".7"/><circle cx="12" cy="17.5" r="3.5" opacity=".7"/><circle cx="6.5" cy="12" r="3.5" opacity=".7"/><circle cx="17.5" cy="12" r="3.5" opacity=".7"/>',
  Customize: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  Account: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
  Backup: '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  Search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  Plus: '<path d="M12 5v14M5 12h14"/>',
  Menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  SidebarMenu: '<path d="M4.5 7.5h15" stroke-width="2"/><path d="M4.5 12h10.5" stroke-width="2"/><path d="M4.5 16.5h15" stroke-width="2"/>',
  More: '<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>',
  Logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  Login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5M15 12H3"/>',
  Collapse: '<path d="M15 18l-6-6 6-6"/>',
  Expand: '<path d="M9 18l6-6-6-6"/>',
  AutoLight: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" fill="none"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" opacity=".75"/>',
  Sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  Sunset: '<path d="M12 3v3M5.2 6.8l2 2M18.8 6.8l-2 2M3 16h18M7 16a5 5 0 0 1 10 0M6 20h12"/>',
  Moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  Palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 7.5C21 5 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/>',
  Flame: '<path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-2.5 1.5-4.3 2.7-5.5.2 1.7 1.3 2.5 1.3 2.5s.4-3.3 1-6Z"/>',
  Sparkle: '<path d="M12 3c.5 4 4 7.5 8 8-4 .5-7.5 4-8 8-.5-4-4-7.5-8-8 4-.5 7.5-4 8-8Z"/>',
  Check: '<path d="m5 12 5 5 9-9"/>',
  ChevronLeft: '<path d="m15 18-6-6 6-6"/>',
  ChevronRight: '<path d="m9 18 6-6-6-6"/>',
  Play: '<path d="M8 5.5v13l11-6.5Z" fill="currentColor" stroke="none"/>',
  Pause: '<rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  Droplet: '<path d="M12 3s6.5 6.8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3Z"/>',
  Medicine: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  Notes: '<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M9 3v18M12 8h4M12 12h4M12 16h3"/>',
  Pin: '<path d="M12 17v5"/><path d="M9 4h6l1 6 3 2v2H5v-2l3-2 1-6Z"/>',
  Copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  Printer: '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7" rx="1"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
  ListCheck: '<path d="m4 7 1.5 1.5L8 6M4 13l1.5 1.5L8 12M11 7h9M11 13h9M4 19h16"/>',
  Trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
};

export function navIcon(name, size = 18) {
  return svg(ICON_PATHS[name] || ICON_PATHS.Dreams, size);
}

export const SCENE_META = [
  { name: 'Christmas village', desc: 'Snowy pines & warm lights', unit: 'lights on', icon: 'Sparkle' },
  { name: 'Night sky', desc: 'Stars & glowing camp', unit: 'stars shining', icon: 'Moon' },
  { name: 'Meadow', desc: 'Hills, lake & blooms', unit: 'in bloom', icon: 'Habits' },
  { name: 'Coral reef', desc: 'Bubbles & glowing pearls', unit: 'pearls', icon: 'Dreams' },
  { name: 'Koi pond', desc: 'Lily pads & lotuses', unit: 'lotuses', icon: 'Breathe' },
];

export function scenePreviewSvg(index) {
  switch (index) {
    case 0: // Christmas village
      return `<svg viewBox="0 0 240 120" class="scene-thumb-svg" aria-hidden="true">
        <defs><linearGradient id="sc0" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#192848"/><stop offset="100%" stop-color="#485f8c"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#sc0)"/>
        <circle cx="195" cy="28" r="14" fill="#fff4d6" opacity=".9"/>
        <circle cx="48" cy="22" r="2" fill="#fff"/><circle cx="122" cy="18" r="1.5" fill="#fff"/><circle cx="82" cy="34" r="1.5" fill="#fff"/><circle cx="160" cy="40" r="2" fill="#fff"/>
        <path d="M0 88 Q65 68 130 85 T240 80 V120 H0 Z" fill="#dce7f5"/>
        <path d="M0 98 Q85 84 170 96 T240 90 V120 H0 Z" fill="#eef4fb"/>
        <g transform="translate(34,62)"><polygon points="0,34 14,6 28,34" fill="#224a42"/><polygon points="4,22 14,0 24,22" fill="#2b5d52"/><circle cx="14" cy="0" r="2.5" fill="#ffd97d"/></g>
        <g transform="translate(76,66)"><rect width="38" height="28" rx="2" fill="#f2d5c4"/><polygon points="-4,0 19,-18 42,0" fill="#a83e48"/><rect x="8" y="8" width="9" height="9" rx="1.5" fill="#ffd77a"/><rect x="23" y="12" width="9" height="16" rx="1" fill="#6b4436"/></g>
        <g transform="translate(132,68)"><rect width="34" height="26" rx="2" fill="#e6d3e8"/><polygon points="-4,0 17,-16 38,0" fill="#465d85"/><rect x="19" y="8" width="8" height="8" rx="1.5" fill="#ffd77a"/><rect x="6" y="12" width="8" height="14" rx="1" fill="#5e4038"/></g>
        <g transform="translate(182,58)"><polygon points="0,40 16,6 32,40" fill="#1e403b"/><polygon points="5,26 16,0 27,26" fill="#2a5951"/><circle cx="11" cy="24" r="2" fill="#ffd97d"/><circle cx="21" cy="30" r="2" fill="#ff9bb0"/><circle cx="16" cy="14" r="2" fill="#ffd97d"/></g>
      </svg>`;
    case 1: // Night sky
      return `<svg viewBox="0 0 240 120" class="scene-thumb-svg" aria-hidden="true">
        <defs><linearGradient id="sc1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0d1430"/><stop offset="65%" stop-color="#22305c"/><stop offset="100%" stop-color="#3a4c7f"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#sc1)"/>
        <circle cx="52" cy="28" r="14" fill="#fff3c9"/><circle cx="58" cy="24" r="12" fill="#141e41"/>
        <path d="M126 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff6cf"/>
        <path d="M174 30l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" fill="#d9e7ff"/>
        <circle cx="95" cy="24" r="2" fill="#fff"/><circle cx="204" cy="20" r="1.8" fill="#fff"/><circle cx="148" cy="46" r="1.6" fill="#ffe6a8"/><circle cx="28" cy="54" r="1.5" fill="#fff"/>
        <path d="M0 90 Q60 60 120 82 T240 72 V120 H0 Z" fill="#1a2442"/>
        <path d="M0 98 Q80 78 165 95 T240 88 V120 H0 Z" fill="#111932"/>
        <polygon points="82,98 106,68 130,98" fill="#e8a75e"/><polygon points="106,68 106,98 94,98" fill="#ffcf82"/><circle cx="152" cy="95" r="5" fill="#ffae5c" opacity=".9"/>
      </svg>`;
    case 2: // Meadow
      return `<svg viewBox="0 0 240 120" class="scene-thumb-svg" aria-hidden="true">
        <defs><linearGradient id="sc2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c4e4f4"/><stop offset="58%" stop-color="#f7ebd2"/><stop offset="100%" stop-color="#d2e7c3"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#sc2)"/>
        <circle cx="156" cy="34" r="22" fill="#ffd98a" opacity=".9"/>
        <ellipse cx="140" cy="42" rx="34" ry="11" fill="#fff" opacity=".82"/>
        <path d="M0 72 Q56 48 118 68 T240 62 V120 H0 Z" fill="#9bc29b"/>
        <path d="M0 80 H240 V96 H0 Z" fill="#cbe2ea"/>
        <path d="M0 88 Q68 108 158 88 T240 94 V120 H0 Z" fill="#82ad7e"/>
        <polygon points="100,82 110,64 116,82" fill="#fff"/><path d="M96 84 h22 l-4 5 h-14Z" fill="#b4755e"/>
        <g transform="translate(178,56)"><rect width="30" height="24" rx="2" fill="#f9f3e7"/><polygon points="-3,0 15,-14 33,0" fill="#c96b59"/><rect x="11" y="12" width="8" height="12" fill="#855a45"/><rect x="4" y="6" width="5" height="6" fill="#ffd98a"/></g>
        <circle cx="52" cy="100" r="5" fill="#f497b6"/><circle cx="72" cy="105" r="4" fill="#ffe17c"/><circle cx="132" cy="104" r="5" fill="#b79bf2"/><circle cx="196" cy="102" r="4.5" fill="#f7b29c"/>
      </svg>`;
    case 3: // Coral reef
      return `<svg viewBox="0 0 240 120" class="scene-thumb-svg" aria-hidden="true">
        <defs><linearGradient id="sc3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2e7ca0"/><stop offset="55%" stop-color="#194d72"/><stop offset="100%" stop-color="#102f4d"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#sc3)"/>
        <path d="M0 98 Q80 86 160 98 T240 92 V120 H0 Z" fill="#183f5e"/>
        <path d="M40 100 C36 74 22 66 26 52 C32 48 40 64 46 74 C52 60 64 50 66 64 C66 78 52 88 48 100Z" fill="#e58ca8"/>
        <path d="M180 102 C176 70 190 54 198 62 C202 72 192 84 190 102Z" fill="#f29b7a"/>
        <circle cx="88" cy="40" r="4" fill="#fff" opacity=".5"/><circle cx="102" cy="24" r="2.5" fill="#fff" opacity=".6"/><circle cx="152" cy="36" r="3" fill="#fff" opacity=".45"/>
        <g transform="translate(86,58)"><ellipse rx="14" ry="8" fill="#ffb880"/><polygon points="-12,0 -22,-7 -22,7" fill="#f28c6b"/><circle cx="7" cy="-2" r="1.5" fill="#14324c"/></g>
        <circle cx="96" cy="94" r="7" fill="#fff2f7" stroke="#ffd1e1" stroke-width="2"/><circle cx="144" cy="96" r="6" fill="#d9f4ff"/>
      </svg>`;
    case 4: // Koi pond
    default:
      return `<svg viewBox="0 0 240 120" class="scene-thumb-svg" aria-hidden="true">
        <defs><linearGradient id="sc4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#35687a"/><stop offset="50%" stop-color="#457f87"/><stop offset="100%" stop-color="#2c5868"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#sc4)"/>
        <circle cx="52" cy="42" r="22" fill="#639a76"/><path d="M52 42 L74 36 L68 56 Z" fill="#3a7180"/>
        <circle cx="184" cy="76" r="25" fill="#598f6d"/><path d="M184 76 L208 82 L198 98 Z" fill="#346775"/>
        <circle cx="152" cy="28" r="16" fill="#70a681"/>
        <g transform="translate(116,66) rotate(-18)"><ellipse rx="20" ry="7" fill="#fff"/><ellipse cx="6" cy="-1" rx="7" ry="4" fill="#ea7852"/><ellipse cx="-9" cy="1" rx="5" ry="3" fill="#ea7852"/><path d="M-19 0 L-28 -7 L-26 0 L-28 7 Z" fill="#f7f2eb"/></g>
        <g transform="translate(52,42)"><circle r="9" fill="#f6bfd4"/><circle r="5" fill="#ffe6f0"/><circle r="2.2" fill="#ffd166"/></g>
        <g transform="translate(184,76)"><circle r="10" fill="#f9d2df"/><circle r="5.5" fill="#fff"/><circle r="2.5" fill="#ffd166"/></g>
      </svg>`;
  }
}

export function moodFaceSvg(index) {
  const palette = ['#b8b3c7', '#c4b8e8', '#e6cf93', '#f4c66a', '#f7b249'];
  const mouths = [
    '<path d="M14 27.5 Q20 21 26 27.5" stroke="#362c3d" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    '<path d="M15 26.2 Q20 23 25 26.2" stroke="#362c3d" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    '<line x1="15" y1="25" x2="25" y2="25" stroke="#362c3d" stroke-width="2.2" stroke-linecap="round"/>',
    '<path d="M14 23 Q20 29.5 26 23" stroke="#362c3d" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    '<path d="M12.5 21.5 Q20 31.5 27.5 21.5 Z" fill="#362c3d"/><path d="M16.5 26.4 Q20 29 23.5 26.4 Q20 24.4 16.5 26.4 Z" fill="#f0828f"/>',
  ];
  const extras = [
    '<path d="M11.5 13 L15.5 14.5M28.5 13 L24.5 14.5" stroke="#362c3d" stroke-width="1.6" stroke-linecap="round" opacity=".6"/><path class="mood-tear" d="M27.5 19.5 Q29.5 22.8 27.5 24 Q25.5 22.8 27.5 19.5Z" fill="#7fa8e8" opacity=".78"/>',
    '<path d="M12 13.5 Q14 12.2 16 13.2M24 13.2 Q26 12.2 28 13.5" stroke="#362c3d" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".42"/>',
    '',
    '<circle class="mood-cheek" cx="10.5" cy="21" r="2.8" fill="#f29aa0" opacity=".42"/><circle class="mood-cheek" cx="29.5" cy="21" r="2.8" fill="#f29aa0" opacity=".42"/>',
    '<circle class="mood-cheek" cx="9.8" cy="21.5" r="3.2" fill="#f0848c" opacity=".52"/><circle class="mood-cheek" cx="30.2" cy="21.5" r="3.2" fill="#f0848c" opacity=".52"/>',
  ];
  const eyes =
    index === 4
      ? '<path d="M11.5 16.8 Q14 13.8 16.5 16.8" stroke="#362c3d" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M23.5 16.8 Q26 13.8 28.5 16.8" stroke="#362c3d" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
      : '<circle cx="14" cy="16" r="2" fill="#362c3d"/><circle cx="26" cy="16" r="2" fill="#362c3d"/>';
  const color = palette[index] || palette[2];
  return `<svg viewBox="0 0 40 40" class="mood-svg" aria-hidden="true">
    <circle cx="20" cy="20" r="18" fill="${color}"/>
    ${extras[index] || ''}
    <g class="mood-eyes">${eyes}</g>
    ${mouths[index] || mouths[2]}
  </svg>`;
}

export function orchardTreeSvg(level) {
  if (level <= 2) {
    // Seedling
    return `<svg viewBox="0 0 180 140" class="tree-svg" aria-hidden="true">
      <ellipse cx="90" cy="122" rx="48" ry="8" fill="color-mix(in srgb,#6fb37b 22%,transparent)"/>
      <path d="M90 120 Q88 94 90 76" stroke="#6c5848" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M90 92 Q66 88 62 66 Q84 68 90 92Z" fill="#7ab07e"/>
      <path d="M90 82 Q114 78 118 56 Q96 58 90 82Z" fill="#5e9669"/>
    </svg>`;
  }
  if (level <= 4) {
    // Sprout / Young Bud
    return `<svg viewBox="0 0 180 140" class="tree-svg" aria-hidden="true">
      <ellipse cx="90" cy="122" rx="54" ry="8" fill="color-mix(in srgb,#6fb37b 24%,transparent)"/>
      <path d="M90 120 Q87 90 90 62" stroke="#6b4f3d" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M89 88 Q68 82 58 70" stroke="#6b4f3d" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M90 80 Q114 72 124 60" stroke="#6b4f3d" stroke-width="4" stroke-linecap="round" fill="none"/>
      <circle cx="90" cy="50" r="22" fill="#74ae79"/>
      <circle cx="62" cy="64" r="16" fill="#89be86"/>
      <circle cx="118" cy="58" r="17" fill="#639b6c"/>
      <circle cx="94" cy="40" r="4" fill="#f7bfd2"/>
    </svg>`;
  }
  if (level <= 7) {
    // Lush Tree
    return `<svg viewBox="0 0 180 140" class="tree-svg" aria-hidden="true">
      <ellipse cx="90" cy="122" rx="60" ry="9" fill="color-mix(in srgb,#6fb37b 24%,transparent)"/>
      <path d="M90 121 Q86 88 90 60" stroke="#674b39" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="M86 88 Q64 78 52 68" stroke="#674b39" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M92 84 Q116 74 128 62" stroke="#674b39" stroke-width="5" stroke-linecap="round" fill="none"/>
      <circle cx="90" cy="48" r="30" fill="#5e9a6b"/>
      <circle cx="56" cy="60" r="23" fill="#72ad79"/>
      <circle cx="124" cy="56" r="24" fill="#6ba572"/>
      <circle cx="76" cy="36" r="19" fill="#83be84"/>
      <circle cx="108" cy="38" r="18" fill="#77b37b"/>
      <circle cx="66" cy="54" r="4.5" fill="#f9bfd4"/>
      <circle cx="114" cy="50" r="4.5" fill="#ffd98a"/>
      <circle cx="90" cy="28" r="4" fill="#f9bfd4"/>
    </svg>`;
  }
  // Full Blossom Tree
  return `<svg viewBox="0 0 180 140" class="tree-svg" aria-hidden="true">
    <ellipse cx="90" cy="122" rx="62" ry="9" fill="#f4b5cd33"/>
    <path d="M90 121 Q86 90 90 60" stroke="#69483b" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="M86 88 Q62 76 48 66" stroke="#69483b" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    <path d="M92 84 Q118 72 132 60" stroke="#69483b" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    <circle cx="90" cy="46" r="32" fill="#e98eb2"/>
    <circle cx="54" cy="60" r="24" fill="#f2a7c3"/>
    <circle cx="126" cy="56" r="25" fill="#f19dbb"/>
    <circle cx="74" cy="34" r="20" fill="#f7bdd3"/>
    <circle cx="108" cy="36" r="20" fill="#f6b2cb"/>
    <circle cx="92" cy="24" r="14" fill="#fbd2e2"/>
    <circle cx="50" cy="112" r="2.5" fill="#f7bdd3"/><circle cx="132" cy="116" r="2" fill="#f2a7c3"/><circle cx="116" cy="108" r="2" fill="#fbd2e2"/>
  </svg>`;
}

const BOOK_PALETTES = [
  { bg: '#2f6587', bg2: '#1d4460', wave1: '#e6d39c', wave2: '#75a7c2', accent: '#3c779c', spine: '#2a5a79', band: '#e6d39c', ink: '#fffaf0', pattern: 'waves' },
  { bg: '#b89448', bg2: '#8d6c2c', wave1: '#f4e4bd', wave2: '#d9be78', accent: '#b89448', spine: '#8d6c2c', band: '#f3e1b4', ink: '#fffaf0', pattern: 'bands' },
  { bg: '#3f766a', bg2: '#274f47', wave1: '#d8eadf', wave2: '#6ea89a', accent: '#3f766a', spine: '#2e5e54', band: '#cde4d8', ink: '#fffaf0', pattern: 'arc' },
  { bg: '#a85a5c', bg2: '#783a3e', wave1: '#f4d6cc', wave2: '#cf8282', accent: '#a85a5c', spine: '#7d3d41', band: '#f1cfc4', ink: '#fffaf0', pattern: 'waves' },
  { bg: '#4e5b8c', bg2: '#313a61', wave1: '#e6c9a8', wave2: '#8391c4', accent: '#4e5b8c', spine: '#3d4772', band: '#e6cfa8', ink: '#fffaf0', pattern: 'arc' },
  { bg: '#6c5a7a', bg2: '#483a54', wave1: '#eed8e6', wave2: '#9c86ae', accent: '#6c5a7a', spine: '#52425f', band: '#ead2e1', ink: '#fffaf0', pattern: 'bands' },
  { bg: '#9e6c45', bg2: '#6f482a', wave1: '#f4dfc4', wave2: '#c9966e', accent: '#9e6c45', spine: '#7a5131', band: '#f0d7b8', ink: '#fffaf0', pattern: 'waves' },
];

export function bookCoverPalette(seed = 0) {
  let n = 0;
  if (typeof seed === 'number') {
    n = Math.abs(Math.floor(seed));
  } else {
    const s = String(seed || '');
    for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 997;
  }
  return BOOK_PALETTES[n % BOOK_PALETTES.length];
}

export function bookCoverArtSvg(pal) {
  if (pal.pattern === 'bands') {
    return `<svg viewBox="0 0 120 72" preserveAspectRatio="none" class="book-art-svg" aria-hidden="true">
      <rect x="0" y="16" width="120" height="10" fill="${pal.wave2}" opacity=".45"/>
      <rect x="0" y="32" width="120" height="14" fill="${pal.wave1}" opacity=".8"/>
      <rect x="0" y="52" width="120" height="9" fill="${pal.wave2}" opacity=".4"/>
    </svg>`;
  }
  if (pal.pattern === 'arc') {
    return `<svg viewBox="0 0 120 72" preserveAspectRatio="none" class="book-art-svg" aria-hidden="true">
      <circle cx="92" cy="54" r="34" fill="${pal.wave2}" opacity=".48"/>
      <circle cx="38" cy="64" r="42" fill="${pal.wave1}" opacity=".72"/>
      <circle cx="88" cy="18" r="10" fill="${pal.wave1}" opacity=".5"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 72" preserveAspectRatio="none" class="book-art-svg" aria-hidden="true">
    <path d="M0 30 Q30 10 60 30 T120 26 L120 72 L0 72 Z" fill="${pal.wave2}" opacity=".55"/>
    <path d="M0 44 Q30 24 60 44 T120 42 L120 72 L0 72 Z" fill="${pal.wave1}" opacity=".88"/>
    <path d="M0 58 Q30 42 60 58 T120 56 L120 72 L0 72 Z" fill="${pal.bg2}" opacity=".55"/>
  </svg>`;
}

export function openBookMiniSvg(color = '#6a5b4e') {
  return `<svg viewBox="0 0 36 26" class="book-mini-svg" aria-hidden="true">
    <path d="M3 5.5C3 4.1 4.2 3 5.6 3H14c2.2 0 4 1.4 4 3.4V22c-.9-.9-2.4-1.5-4-1.5H5.6A2.6 2.6 0 0 1 3 17.9V5.5Z" fill="#fffdf8" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M33 5.5C33 4.1 31.8 3 30.4 3H22c-2.2 0-4 1.4-4 3.4V22c.9-.9 2.4-1.5 4-1.5h8.4a2.6 2.6 0 0 0 2.6-2.6V5.5Z" fill="#fffdf8" stroke="${color}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M7.5 8.5h6M7.5 12h6M22.5 8.5h6M22.5 12h4.5" stroke="${color}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
  </svg>`;
}

export function shelfPlantSvg() {
  return `<svg viewBox="0 0 64 82" class="shelf-decor-plant" aria-hidden="true">
    <ellipse cx="32" cy="79" rx="18" ry="3.2" fill="rgba(0,0,0,.3)"/>
    <path d="M31 54 Q20 34 10 26 Q24 26 32 45Z" fill="#6b9f72"/>
    <path d="M32 52 Q24 22 25 8 Q35 20 34 46Z" fill="#4f835a"/>
    <path d="M33 54 Q46 30 55 24 Q42 26 34 48Z" fill="#78ad7b"/>
    <path d="M32 50 Q42 18 48 12 Q45 30 34 46Z" fill="#5e9367"/>
    <path d="M32 56 Q16 48 12 42 Q22 42 32 52Z" fill="#82b682"/>
    <path d="M32 56 Q48 48 52 40 Q42 42 32 52Z" fill="#588a62"/>
    <path d="M18 54 h28 l-3.5 23 a3 3 0 0 1-3 2.5 H24.5 a3 3 0 0 1-3-2.5 Z" fill="#c98562"/>
    <rect x="16" y="51" width="32" height="6" rx="2.5" fill="#d99774"/>
  </svg>`;
}

export function shelfFrameSvg() {
  return `<svg viewBox="0 0 58 68" class="shelf-decor-frame" aria-hidden="true">
    <rect x="6" y="10" width="46" height="54" rx="4" fill="#f6efe2" stroke="#85634b" stroke-width="3.5"/>
    <rect x="13" y="17" width="32" height="36" rx="2" fill="#e8dfd0"/>
    <circle cx="34" cy="27" r="4.5" fill="#d9a574"/>
    <path d="M13 53 L24 37 L33 46 L40 40 L45 53 Z" fill="#7c968d"/>
    <rect x="16" y="62" width="26" height="4" rx="2" fill="rgba(0,0,0,.22)"/>
  </svg>`;
}

export function shelfCatSvg() {
  return `<svg viewBox="0 0 64 56" class="shelf-decor-cat" aria-hidden="true">
    <ellipse cx="32" cy="52" rx="22" ry="3.5" fill="rgba(0,0,0,.34)"/>
    <path d="M46 46 Q57 42 56 31 Q55 24 49 26" stroke="#221d26" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M14 50 C14 34 22 24 34 24 C46 24 50 35 48 50 Z" fill="#231d27"/>
    <path d="M18 28 L16 14 L27 21 Z" fill="#231d27"/>
    <path d="M36 22 L45 12 L46 27 Z" fill="#231d27"/>
    <circle cx="31" cy="26" r="14" fill="#261f2b"/>
    <circle cx="26" cy="26" r="2.2" fill="#f2d282"/>
    <circle cx="36" cy="26" r="2.2" fill="#f2d282"/>
    <circle cx="26.5" cy="25.5" r=".7" fill="#fff"/>
    <circle cx="36.5" cy="25.5" r=".7" fill="#fff"/>
  </svg>`;
}

export const MED_CATEGORIES = [
  { key: 'capsule', label: 'Capsule', shortLabel: 'Capsule', defaultDosage: '1 capsule', tint: '#e47c67', accent2: '#f6d28b', desc: 'Pills & capsules' },
  { key: 'tablet', label: 'Tablet', shortLabel: 'Tablet', defaultDosage: '1 tablet', tint: '#7999c7', accent2: '#d5e4f7', desc: 'Round tablets' },
  { key: 'lotion', label: 'Lotion / Cream', shortLabel: 'Lotion', defaultDosage: 'Apply thin layer', tint: '#df95b0', accent2: '#f7dbe6', desc: 'Creams & skincare' },
  { key: 'syrup', label: 'Syrup / Liquid', shortLabel: 'Syrup', defaultDosage: '10 ml / 1 spoon', tint: '#c96f8f', accent2: '#f2adc4', desc: 'Tonics & syrups' },
  { key: 'drops', label: 'Drops', shortLabel: 'Drops', defaultDosage: '2 drops', tint: '#5da6cf', accent2: '#bfe5f8', desc: 'Eye, ear & serum drops' },
  { key: 'inhaler', label: 'Inhaler / Spray', shortLabel: 'Inhaler', defaultDosage: '1–2 puffs', tint: '#6ca98b', accent2: '#cae7d7', desc: 'Inhalers & sprays' },
  { key: 'patch', label: 'Patch / Care', shortLabel: 'Patch', defaultDosage: 'Fresh patch', tint: '#c58f65', accent2: '#eed1b6', desc: 'Patches & care' },
  { key: 'gummy', label: 'Vitamin / Gummy', shortLabel: 'Vitamin', defaultDosage: '1 chewable', tint: '#e3a54d', accent2: '#fde29c', desc: 'Vitamins & gummies' },
];

export const MED_PRESETS = [
  { name: 'Morning Vitamin Capsule', cat: 'capsule', time: '08:30', tag: '1 capsule · After breakfast', days: [0, 1, 2, 3, 4, 5, 6], durationDays: 0 },
  { name: 'Night Face Lotion', cat: 'lotion', time: '21:30', tag: 'Apply thin layer · Before bed', days: [0, 1, 2, 3, 4, 5, 6], durationDays: 0 },
  { name: '7-Day Recovery Capsule', cat: 'capsule', time: '09:00', tag: '1 capsule · Morning', days: [0, 1, 2, 3, 4, 5, 6], durationDays: 7 },
  { name: 'Soothing Eye Drops', cat: 'drops', time: '14:00', tag: '2 drops each eye', days: [1, 3, 5], durationDays: 0 },
];

export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export function getMedCategory(catKey) {
  return MED_CATEGORIES.find((c) => c.key === catKey) || MED_CATEGORIES[0];
}

export function normalizeMedDays(days) {
  if (!Array.isArray(days)) return [...ALL_WEEKDAYS];
  const clean = [...new Set(days.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => a - b);
  return clean.length ? clean : [...ALL_WEEKDAYS];
}

export function normalizeMedDuration(val) {
  const n = Math.round(Number(val) || 0);
  return n >= 1 ? Math.min(365, n) : 0;
}

export function parseMedUnit(unit) {
  const parts = String(unit || '').split(':');
  const cat = getMedCategory(parts[1] || 'capsule').key;
  let days = [...ALL_WEEKDAYS];
  let durationDays = 0;

  if (parts[2] && /^[0-6]{1,7}$/.test(parts[2])) {
    days = normalizeMedDays(parts[2].split('').map(Number));
  }
  const durPart = parts[3] || (!parts[2] || /^[0-6]{1,7}$/.test(parts[2]) ? '' : parts[2]);
  const m = /^(\d{1,3})d$/.exec(durPart || '');
  if (m) {
    durationDays = normalizeMedDuration(m[1]);
  }
  return { cat, days, durationDays };
}

export function encodeMedUnit(catKey, days = ALL_WEEKDAYS, durationDays = 0) {
  const cat = getMedCategory(catKey).key;
  const cleanDays = normalizeMedDays(days);
  const dur = normalizeMedDuration(durationDays);
  if (cleanDays.length === 7 && dur === 0) return `med:${cat}`;
  const dayStr = cleanDays.join('');
  return dur > 0 ? `med:${cat}:${dayStr}:${dur}d` : `med:${cat}:${dayStr}`;
}

export function formatMedDaysSummary(days) {
  const clean = normalizeMedDays(days);
  if (clean.length === 7) return 'Every day';
  if (clean.length === 5 && [1, 2, 3, 4, 5].every((d) => clean.includes(d))) return 'Weekdays';
  if (clean.length === 2 && clean.includes(0) && clean.includes(6)) return 'Weekends';
  return WEEKDAY_ORDER.filter((d) => clean.includes(d))
    .map((d) => WEEKDAY_SHORT[d])
    .join(', ');
}

export function addMedDaysIso(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + Number(deltaDays || 0));
  const pad2 = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function evaluateMedSchedule(item, dateKey) {
  const parsed = parseMedUnit(item?.unit);
  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(String(item?.date || ''));
  const startDate = validStart ? item.date : dateKey;
  const endDate = parsed.durationDays > 0 ? addMedDaysIso(startDate, parsed.durationDays - 1) : '';
  const startTs = Date.parse(`${startDate}T12:00:00`);
  const curTs = Date.parse(`${dateKey}T12:00:00`);
  const dayNum = Number.isFinite(startTs) && Number.isFinite(curTs) ? Math.round((curTs - startTs) / 86400000) + 1 : 1;
  const weekday = new Date(`${dateKey}T12:00:00`).getDay();

  let status = 'active';
  if (dateKey < startDate) status = 'before_start';
  else if (parsed.durationDays > 0 && dateKey > endDate) status = 'completed';
  else if (!parsed.days.includes(weekday)) status = 'off_day';

  return {
    status,
    scheduled: status === 'active',
    cat: parsed.cat,
    days: parsed.days,
    durationDays: parsed.durationDays,
    startDate,
    endDate,
    dayNum,
  };
}

export function nextMedScheduledDate(item, fromDateKey, maxLookahead = 30) {
  const sched = evaluateMedSchedule(item, fromDateKey);
  if (sched.status === 'completed') return '';
  for (let i = 1; i <= maxLookahead; i++) {
    const candidate = addMedDaysIso(fromDateKey, i);
    const res = evaluateMedSchedule(item, candidate);
    if (res.scheduled) return candidate;
    if (res.status === 'completed') return '';
  }
  return '';
}

export function formatMedDurationSummary(durationDays, dayNum = 0, endDate = '') {
  const dur = normalizeMedDuration(durationDays);
  if (!dur) return 'Ongoing';
  if (dayNum >= 1 && dayNum <= dur) return `Day ${dayNum} of ${dur}`;
  if (endDate) return `${dur}d course`;
  return `${dur} days`;
}

function medFaceSvg(state = 'waiting', cx = 60, cy = 62, faceScale = 1) {
  const ink = '#2d2336';
  const s = faceScale;
  const cheeks =
    state === 'happy' || state === 'waiting'
      ? `<g class="med-cheeks" opacity="${state === 'happy' ? '.72' : '.38'}">
          <circle cx="${-11 * s}" cy="${3.5 * s}" r="${3.1 * s}" fill="#f07e8e"/>
          <circle cx="${11 * s}" cy="${3.5 * s}" r="${3.1 * s}" fill="#f07e8e"/>
        </g>`
      : '';

  let eyes = '';
  if (state === 'happy') {
    eyes = `<g class="med-eyes">
      <path d="M${-9.2 * s} ${-1 * s} Q${-6.2 * s} ${-5.4 * s} ${-3.2 * s} ${-1 * s}" stroke="${ink}" stroke-width="${2.3 * s}" fill="none" stroke-linecap="round"/>
      <path d="M${3.2 * s} ${-1 * s} Q${6.2 * s} ${-5.4 * s} ${9.2 * s} ${-1 * s}" stroke="${ink}" stroke-width="${2.3 * s}" fill="none" stroke-linecap="round"/>
    </g>`;
  } else if (state === 'sad') {
    eyes = `<g class="med-eyes">
      <path d="M${-9.5 * s} ${-5.2 * s} L${-4.4 * s} ${-3.5 * s}" stroke="${ink}" stroke-width="${1.7 * s}" stroke-linecap="round" opacity=".78"/>
      <path d="M${9.5 * s} ${-5.2 * s} L${4.4 * s} ${-3.5 * s}" stroke="${ink}" stroke-width="${1.7 * s}" stroke-linecap="round" opacity=".78"/>
      <circle cx="${-6.4 * s}" cy="${-0.8 * s}" r="${2.2 * s}" fill="${ink}"/>
      <circle cx="${6.4 * s}" cy="${-0.8 * s}" r="${2.2 * s}" fill="${ink}"/>
      <circle cx="${-7.1 * s}" cy="${-1.5 * s}" r="${0.7 * s}" fill="#fff"/>
      <circle cx="${5.7 * s}" cy="${-1.5 * s}" r="${0.7 * s}" fill="#fff"/>
    </g>
    <path class="med-tear" d="M${9.2 * s} ${2 * s} Q${11.8 * s} ${6 * s} ${9.2 * s} ${7.8 * s} Q${6.6 * s} ${6 * s} ${9.2 * s} ${2 * s}Z" fill="#6db5f2"/>`;
  } else if (state === 'due') {
    eyes = `<g class="med-eyes">
      <path d="M${-9.2 * s} ${-5.8 * s} Q${-6.2 * s} ${-7.6 * s} ${-3.4 * s} ${-5.8 * s}" stroke="${ink}" stroke-width="${1.6 * s}" fill="none" stroke-linecap="round" opacity=".68"/>
      <path d="M${3.4 * s} ${-5.8 * s} Q${6.2 * s} ${-7.6 * s} ${9.2 * s} ${-5.8 * s}" stroke="${ink}" stroke-width="${1.6 * s}" fill="none" stroke-linecap="round" opacity=".68"/>
      <circle cx="${-6.3 * s}" cy="${-1.5 * s}" r="${2.4 * s}" fill="${ink}"/>
      <circle cx="${6.3 * s}" cy="${-1.5 * s}" r="${2.4 * s}" fill="${ink}"/>
      <circle cx="${-5.5 * s}" cy="${-2.4 * s}" r="${0.8 * s}" fill="#fff"/>
      <circle cx="${7.1 * s}" cy="${-2.4 * s}" r="${0.8 * s}" fill="#fff"/>
    </g>`;
  } else {
    eyes = `<g class="med-eyes">
      <circle cx="${-6.2 * s}" cy="${-1.4 * s}" r="${2.1 * s}" fill="${ink}"/>
      <circle cx="${6.2 * s}" cy="${-1.4 * s}" r="${2.1 * s}" fill="${ink}"/>
      <circle cx="${-5.5 * s}" cy="${-2.1 * s}" r="${0.7 * s}" fill="#fff"/>
      <circle cx="${6.9 * s}" cy="${-2.1 * s}" r="${0.7 * s}" fill="#fff"/>
    </g>`;
  }

  let mouth = '';
  if (state === 'happy') {
    mouth = `<path class="med-mouth" d="M${-6.4 * s} ${4 * s} Q0 ${12 * s} ${6.4 * s} ${4 * s} Z" fill="${ink}"/>
      <path d="M${-3.4 * s} ${7.6 * s} Q0 ${10.2 * s} ${3.4 * s} ${7.6 * s} Q0 ${6 * s} ${-3.4 * s} ${7.6 * s}Z" fill="#f28492"/>`;
  } else if (state === 'sad') {
    mouth = `<path class="med-mouth" d="M${-5.4 * s} ${7.2 * s} Q0 ${2.4 * s} ${5.4 * s} ${7.2 * s}" stroke="${ink}" stroke-width="${2.1 * s}" fill="none" stroke-linecap="round"/>`;
  } else if (state === 'due') {
    mouth = `<ellipse class="med-mouth" cx="0" cy="${6 * s}" rx="${2.8 * s}" ry="${2.3 * s}" fill="${ink}" opacity=".88"/>`;
  } else {
    mouth = `<path class="med-mouth" d="M${-4.8 * s} ${4.8 * s} Q0 ${8.2 * s} ${4.8 * s} ${4.8 * s}" stroke="${ink}" stroke-width="${2 * s}" fill="none" stroke-linecap="round"/>`;
  }

  return `<g transform="translate(${cx} ${cy})">${cheeks}${eyes}${mouth}</g>`;
}

function medSparksLayer(tint = '#ffd36b', active = false) {
  if (!active) return '';
  return `<g class="med-sparks" aria-hidden="true">
    <path class="med-spark s1" d="M22 24 L24.2 30.2 L30.4 32.4 L24.2 34.6 L22 40.8 L19.8 34.6 L13.6 32.4 L19.8 30.2 Z" fill="#ffd96b"/>
    <path class="med-spark s2" d="M97 22 L98.8 27.2 L104 29 L98.8 30.8 L97 36 L95.2 30.8 L90 29 L95.2 27.2 Z" fill="#ff9fb8"/>
    <path class="med-spark s3" d="M101 80 L102.6 84.4 L107 86 L102.6 87.6 L101 92 L99.4 87.6 L95 86 L99.4 84.4 Z" fill="#ffd96b"/>
    <circle class="med-spark s4" cx="19" cy="84" r="3.4" fill="${tint}"/>
    <circle class="med-spark s2" cx="60" cy="12" r="2.6" fill="#fff3b0"/>
  </g>`;
}

export function medicineMascotSvg(catKey = 'capsule', state = 'waiting', size = 120) {
  const cat = getMedCategory(catKey);
  const s = ['happy', 'waiting', 'due', 'sad'].includes(state) ? state : 'waiting';
  const stroke = 'rgba(42,30,48,.18)';
  let body = '';
  let face = medFaceSvg(s, 60, 62, 1);

  switch (cat.key) {
    case 'tablet':
      body = `
        <circle cx="60" cy="64" r="34" fill="#6382b0" opacity=".25"/>
        <circle cx="60" cy="60" r="34" fill="#dfe9f7" stroke="${stroke}" stroke-width="2"/>
        <circle cx="60" cy="60" r="29" fill="#f3f7fe"/>
        <path d="M36 42 Q60 28 84 42" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".82"/>
        <line x1="36" y1="36" x2="84" y2="36" stroke="#c3d3ea" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
      face = medFaceSvg(s, 60, 62, 1.05);
      break;

    case 'lotion':
      body = `
        <path d="M55 24 L65 24 L65 34 L55 34 Z" fill="#e9c8d6" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M46 18 L76 18 Q81 18 81 22.5 Q81 25 76 25 L52 25 L52 28 L46 28 Z" fill="#ffffff" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="81" cy="31" r="3.6" fill="#fff7fa" stroke="${stroke}" stroke-width="1.2"/>
        <rect x="33" y="34" width="54" height="62" rx="18" fill="#f6c6d8" stroke="${stroke}" stroke-width="2"/>
        <rect x="39" y="45" width="42" height="40" rx="12" fill="#fff9fb" opacity=".92"/>
        <path d="M42 41 Q45 38 49 38" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
      face = medFaceSvg(s, 60, 64, 0.96);
      break;

    case 'syrup':
      body = `
        <rect x="47" y="18" width="26" height="12" rx="4" fill="#f3dce5" stroke="${stroke}" stroke-width="1.6"/>
        <path d="M49 30 L71 30 L79 44 Q84 50 84 60 L84 86 Q84 96 73 96 L47 96 Q36 96 36 86 L36 60 Q36 50 41 44 Z" fill="#f9eaf0" stroke="${stroke}" stroke-width="2"/>
        <path d="M38 62 Q49 58 60 62 T82 62 L82 86 Q82 94 73 94 L47 94 Q38 94 38 86 Z" fill="#df7ea0" opacity=".86"/>
        <rect x="43" y="49" width="34" height="36" rx="10" fill="#fffafc" opacity=".92"/>
        <path d="M42 46 L42 54" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`;
      face = medFaceSvg(s, 60, 67, 0.92);
      break;

    case 'drops':
      body = `
        <path d="M55 17 Q60 11 65 17 L66 32 L54 32 Z" fill="#d9eef9" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="48" y="31" width="24" height="8" rx="3" fill="#ffffff" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M37 56 Q37 40 60 40 Q83 40 83 56 L83 84 Q83 96 70 96 L50 96 Q37 96 37 84 Z" fill="#9ed4f0" stroke="${stroke}" stroke-width="2"/>
        <rect x="43" y="52" width="34" height="34" rx="12" fill="#f4fbff" opacity=".94"/>
        <path d="M89 24 Q95 33 89 37 Q83 33 89 24Z" fill="#7ec6f2" stroke="${stroke}" stroke-width="1.2"/>`;
      face = medFaceSvg(s, 60, 69, 0.92);
      break;

    case 'inhaler':
      body = `
        <rect x="43" y="19" width="24" height="22" rx="6" fill="#d8eee1" stroke="${stroke}" stroke-width="1.6"/>
        <path d="M37 37 L73 37 L73 74 Q73 84 85 84 L89 84 Q93 84 93 90 Q93 96 86 96 L53 96 Q37 96 37 80 Z" fill="#82bf9f" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="42" y="47" width="26" height="34" rx="8" fill="#f4fcf7" opacity=".94"/>
        <circle cx="96" cy="70" r="5" fill="#d9f2e4" opacity="${s === 'happy' || s === 'due' ? '.95' : '.48'}"/>
        <circle cx="104" cy="63" r="3.6" fill="#e6f7ee" opacity="${s === 'happy' || s === 'due' ? '.92' : '.38'}"/>`;
      face = medFaceSvg(s, 55, 64, 0.84);
      break;

    case 'patch':
      body = `
        <g transform="rotate(-12 60 60)">
          <rect x="20" y="39" width="80" height="42" rx="20" fill="#e5b38a" stroke="${stroke}" stroke-width="2"/>
          <rect x="38" y="41" width="44" height="38" rx="10" fill="#fff7ee"/>
          <circle cx="29" cy="54" r="1.8" fill="#b77f54" opacity=".6"/><circle cx="29" cy="66" r="1.8" fill="#b77f54" opacity=".6"/>
          <circle cx="91" cy="54" r="1.8" fill="#b77f54" opacity=".6"/><circle cx="91" cy="66" r="1.8" fill="#b77f54" opacity=".6"/>
        </g>`;
      face = medFaceSvg(s, 60, 60, 0.94);
      break;

    case 'gummy':
      body = `
        <path d="M60 22 C72 22 76 30 84 35 C94 40 97 52 91 63 C87 70 89 82 81 89 C73 96 66 91 60 91 C54 91 47 96 39 89 C31 82 33 70 29 63 C23 52 26 40 36 35 C44 30 48 22 60 22 Z" fill="#f7c465" stroke="${stroke}" stroke-width="2"/>
        <path d="M40 38 Q56 26 76 34" fill="none" stroke="#fff6d4" stroke-width="4" stroke-linecap="round" opacity=".82"/>
        <circle cx="44" cy="40" r="1.4" fill="#fff7dc" opacity=".8"/><circle cx="77" cy="44" r="1.5" fill="#fff7dc" opacity=".8"/><circle cx="42" cy="78" r="1.4" fill="#fff7dc" opacity=".8"/>`;
      face = medFaceSvg(s, 60, 60, 1);
      break;

    case 'capsule':
    default:
      body = `
        <g transform="rotate(-14 60 60)">
          <rect x="35" y="18" width="50" height="84" rx="25" fill="#fae2b8" stroke="${stroke}" stroke-width="2"/>
          <path d="M35 60 L35 43 A25 25 0 0 1 85 43 L85 60 Z" fill="#ef8771"/>
          <line x1="36" y1="60" x2="84" y2="60" stroke="${stroke}" stroke-width="1.6"/>
          <path d="M45 31 Q45 25 53 25" fill="none" stroke="rgba(255,255,255,.78)" stroke-width="3.6" stroke-linecap="round"/>
          <rect x="43" y="45" width="34" height="30" rx="14" fill="rgba(255,255,255,.64)"/>
        </g>`;
      face = medFaceSvg(s, 60, 60, 0.98);
      break;
  }

  return `<svg class="med-mascot-svg" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    <circle class="med-halo" cx="60" cy="60" r="48" fill="${cat.accent2}" opacity="${s === 'happy' ? '.42' : s === 'due' ? '.3' : '.18'}"/>
    <g class="med-body">${body}${face}</g>
    ${medSparksLayer(cat.tint, s === 'happy')}
  </svg>`;
}

// ============================================================================
// Ruled Notebook Notes — Paper Tints, Starter Templates & Checklist Helpers
// ============================================================================
export const NOTE_TINTS = [
  { key: 'default', label: 'Paper', swatch: 'var(--card)' },
  { key: 'ivory', label: 'Warm Cream', swatch: '#f5ebd6' },
  { key: 'sage', label: 'Sage Wash', swatch: '#dceadb' },
  { key: 'rose', label: 'Blush Tint', swatch: '#f4dce3' },
  { key: 'lavender', label: 'Dusk Lavender', swatch: '#e5dff6' },
];

export const NOTE_TEMPLATES = [
  {
    key: 'blank',
    label: 'Blank page',
    title: '',
    tag: '',
    body: '',
  },
  {
    key: 'braindump',
    label: 'Brain dump',
    title: 'Brain dump',
    tag: 'Ideas',
    body: 'On my mind right now:\n- \n\nSmall next steps:\n[ ] ',
  },
  {
    key: 'checklist',
    label: 'Checklist',
    title: 'Quick checklist',
    tag: 'Personal',
    body: '[ ] First item\n[ ] Second item\n[ ] Third item',
  },
  {
    key: 'meeting',
    label: 'Meeting',
    title: 'Meeting notes',
    tag: 'Work',
    body: 'Topic:\n\nKey takeaways:\n- \n\nFollow-ups:\n[ ] ',
  },
  {
    key: 'study',
    label: 'Study',
    title: 'Study summary',
    tag: 'Study',
    body: 'Subject:\n\nMain ideas:\n- \n\nQuestions to revisit:\n[ ] ',
  },
];

const NOTE_TINT_KEYS = new Set(NOTE_TINTS.map((t) => t.key));

export function parseNoteTint(unit = '') {
  const raw = String(unit || '').trim().toLowerCase();
  if (raw.startsWith('tint:')) {
    const key = raw.slice(5);
    if (NOTE_TINT_KEYS.has(key)) return key;
  }
  return 'default';
}

export function encodeNoteTint(tintKey = 'default') {
  const key = NOTE_TINT_KEYS.has(tintKey) ? tintKey : 'default';
  return key === 'default' ? '' : `tint:${key}`;
}

const CHECKLIST_RE = /^(\s*(?:[-*]\s+)?)\[( |x|X)\]\s*(.*)$/;

export function parseNoteLines(text = '') {
  const lines = String(text ?? '').split(/\r?\n/);
  return lines.map((raw, index) => {
    const match = raw.match(CHECKLIST_RE);
    if (match) {
      return {
        index,
        isCheck: true,
        checked: match[2].toLowerCase() === 'x',
        prefix: match[1] || '',
        text: match[3] || '',
        raw,
      };
    }
    return {
      index,
      isCheck: false,
      checked: false,
      prefix: '',
      text: raw,
      raw,
    };
  });
}

export function toggleNoteChecklistAt(text = '', lineIndex = -1) {
  const lines = String(text ?? '').split(/\r?\n/);
  const idx = Number(lineIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= lines.length) return String(text ?? '');
  const match = lines[idx].match(CHECKLIST_RE);
  if (!match) return String(text ?? '');
  const nextBox = match[2].toLowerCase() === 'x' ? '[ ]' : '[x]';
  lines[idx] = `${match[1] || ''}${nextBox}${match[3] ? ` ${match[3]}` : ' '}`.replace(/\s+$/, (m) => (match[3] ? '' : m));
  return lines.join('\n');
}

export function noteChecklistStats(text = '') {
  const parsed = parseNoteLines(text);
  let total = 0;
  let done = 0;
  for (const line of parsed) {
    if (line.isCheck) {
      total += 1;
      if (line.checked) done += 1;
    }
  }
  return { total, done };
}

export function noteWordCount(text = '') {
  const cleaned = String(text ?? '')
    .replace(/\[(?: |x|X)\]/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

// ============================================================================
// Subject Notebooks & Real Fixed-Line Pages (Pure Helpers)
// ============================================================================
export const NOTEBOOK_MIN_LINES = 6;
export const NOTEBOOK_MAX_LINES = 36;
export const NOTEBOOK_DEFAULT_LINES = 18;

export const NOTEBOOK_COVERS = [
  { key: 'cocoa', label: 'Warm Cocoa', cover: '#7d533d', spine: '#5b3928', foil: '#f6e4cd', ink: '#fffaf3' },
  { key: 'sage', label: 'Sage Cloth', cover: '#567860', spine: '#3d5845', foil: '#e7f2e8', ink: '#f8fcf8' },
  { key: 'ocean', label: 'Deep Slate', cover: '#3b5c78', spine: '#284158', foil: '#e1eef8', ink: '#f6fbff' },
  { key: 'rose', label: 'Terracotta Rose', cover: '#9c5660', spine: '#733b44', foil: '#f9e3e7', ink: '#fff8f9' },
  { key: 'plum', label: 'Dusk Plum', cover: '#6a567a', spine: '#4a3b57', foil: '#efe6f7', ink: '#fbf8ff' },
  { key: 'ochre', label: 'Honey Linen', cover: '#a67b42', spine: '#7c592c', foil: '#fbf0da', ink: '#fffcf4' },
];

export const PAPER_STYLES = [
  { key: 'margin', label: 'Ruled + Margin' },
  { key: 'ruled', label: 'Wide Ruled' },
  { key: 'dots', label: 'Dot Grid' },
  { key: 'grid', label: 'Square Grid' },
  { key: 'blank', label: 'Blank Paper' },
];

const NB_COVER_KEYS = new Set(NOTEBOOK_COVERS.map((c) => c.key));
const PAPER_STYLE_KEYS = new Set(PAPER_STYLES.map((p) => p.key));

export function clampNotebookLines(n) {
  const num = Math.round(Number(n));
  if (!Number.isFinite(num) || num <= 0) return NOTEBOOK_DEFAULT_LINES;
  return Math.max(NOTEBOOK_MIN_LINES, Math.min(NOTEBOOK_MAX_LINES, num));
}

export function getNotebookCover(key = 'cocoa') {
  return NOTEBOOK_COVERS.find((c) => c.key === key) || NOTEBOOK_COVERS[0];
}

export function encodeNotebookUnit({ cover = 'cocoa', style = 'margin', lines = NOTEBOOK_DEFAULT_LINES, tint = 'default' } = {}) {
  const cov = NB_COVER_KEYS.has(cover) ? cover : 'cocoa';
  const sty = PAPER_STYLE_KEYS.has(style) ? style : 'margin';
  const ln = clampNotebookLines(lines);
  const t = NOTE_TINT_KEYS.has(tint) ? tint : 'default';
  return t === 'default' ? `nb:${cov}:${sty}:${ln}` : `nb:${cov}:${sty}:${ln}:${t}`;
}

export function parseNotebookUnit(unit = '') {
  const s = String(unit || '').trim();
  if (!s.startsWith('nb:')) return null;
  const parts = s.split(':');
  const cover = NB_COVER_KEYS.has(parts[1]) ? parts[1] : 'cocoa';
  const style = PAPER_STYLE_KEYS.has(parts[2]) ? parts[2] : 'margin';
  const lines = clampNotebookLines(parts[3]);
  const tint = NOTE_TINT_KEYS.has(parts[4]) ? parts[4] : 'default';
  return { cover, style, lines, tint };
}

export function encodeNotebookPageUnit(notebookId) {
  const clean = String(notebookId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
  return clean ? `pg:${clean}` : '';
}

export function parseNotebookPageUnit(unit = '') {
  const s = String(unit || '').trim();
  if (!s.startsWith('pg:')) return '';
  const id = s.slice(3).replace(/[^a-zA-Z0-9_-]/g, '');
  return id;
}

export function isNotebookCoverItem(item) {
  return Boolean(item && item.kind === 'Notebook' && String(item.unit || '').startsWith('nb:'));
}

export function isNotebookPageItem(item) {
  return Boolean(item && item.kind === 'Notebook' && String(item.unit || '').startsWith('pg:'));
}

export function isStickyNoteItem(item) {
  return Boolean(item && item.kind === 'Notebook' && !isNotebookCoverItem(item) && !isNotebookPageItem(item));
}

export function calcSheetLineMetrics(linesCount = NOTEBOOK_DEFAULT_LINES, targetHeightPx = 468) {
  const lines = clampNotebookLines(linesCount);
  const rawLineH = targetHeightPx / lines;
  const lineHeight = Math.round(Math.max(14, Math.min(54, rawLineH)) * 10) / 10;
  const fontSize = Math.round(Math.max(11.5, Math.min(20, lineHeight * 0.56)) * 10) / 10;
  const sheetHeight = Math.round(lines * lineHeight);
  return { lines, lineHeight, fontSize, sheetHeight };
}

export const NOTEBOOK_FONTS = [
  { key: 'serif', label: 'Book Serif' },
  { key: 'sans', label: 'Clean Sans' },
  { key: 'hand', label: 'Handwriting' },
];

const NB_FONT_KEYS = new Set(NOTEBOOK_FONTS.map((f) => f.key));

export function normalizeNotebookFont(key = 'serif') {
  const k = String(key || '').toLowerCase();
  return NB_FONT_KEYS.has(k) ? k : 'serif';
}

export function clampNotebookPageNumber(pageNum, totalPages) {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const raw = Math.floor(Number(pageNum));
  if (!Number.isFinite(raw) || raw < 1) return 1;
  return Math.min(total, raw);
}

export function resolveNotebookResumePage({ savedPageNum = 1, lastEditedPageNum = 0, totalPages = 1 } = {}) {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const edited = Number(lastEditedPageNum);
  if (Number.isFinite(edited) && edited >= 1) {
    return clampNotebookPageNumber(edited, total);
  }
  return clampNotebookPageNumber(savedPageNum, total);
}

export function computePaperStackLayers(totalPages = 1, currentIndex = 0) {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const idx = Math.max(0, Math.min(total - 1, Math.floor(Number(currentIndex) || 0)));
  const remaining = Math.max(0, total - 1 - idx);
  return Math.min(4, remaining);
}

export function computeShelfLiftTransform(originRect, targetRect) {
  if (!originRect || !targetRect) return null;
  const ow = Number(originRect.width);
  const oh = Number(originRect.height);
  const tw = Number(targetRect.width);
  const th = Number(targetRect.height);
  if (![ow, oh, tw, th].every((n) => Number.isFinite(n) && n > 10)) return null;
  const ocx = Number(originRect.left) + ow / 2;
  const ocy = Number(originRect.top) + oh / 2;
  const tcx = Number(targetRect.left) + tw / 2;
  const tcy = Number(targetRect.top) + th / 2;
  if (![ocx, ocy, tcx, tcy].every(Number.isFinite)) return null;
  const dx = Math.round(ocx - tcx);
  const dy = Math.round(ocy - tcy);
  const sx = Math.max(0.18, Math.min(1, Number((ow / tw).toFixed(3))));
  const sy = Math.max(0.18, Math.min(1, Number((oh / th).toFixed(3))));
  const rotateDeg = dx === 0 ? 0 : Math.max(-4, Math.min(4, Number((dx * -0.008).toFixed(2))));
  return { dx, dy, sx, sy, rotateDeg };
}

export function filterNotebooksAndSticky({ notebooks = [], stickyNotes = [], query = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const safeNbs = Array.isArray(notebooks) ? notebooks : [];
  const safeSticky = Array.isArray(stickyNotes) ? stickyNotes : [];
  if (!q) {
    return { notebooks: safeNbs, stickyNotes: safeSticky };
  }
  const matchedNbs = safeNbs.filter((nb) => {
    const hay = `${nb?.name || ''} ${nb?.tag || ''}`.toLowerCase();
    return hay.includes(q);
  });
  const matchedSticky = safeSticky.filter((s) => {
    const hay = `${s?.name || ''} ${s?.note || ''} ${s?.tag || ''}`.toLowerCase();
    return hay.includes(q);
  });
  return { notebooks: matchedNbs, stickyNotes: matchedSticky };
}

export function computeShelfBookTilt(index = 0, seed = '') {
  const idx = Math.max(0, Math.floor(Number(index) || 0));
  const str = String(seed || idx);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 997;
  }
  const leanPattern = [-1.1, 0, 0.85, -0.5, 1.15, -0.3];
  const leanDeg = leanPattern[(idx + (hash % 3)) % leanPattern.length];
  const heightBoost = (hash % 4) * 5; // 0, 5, 10, or 15px natural notebook height variance
  return { leanDeg, heightBoost };
}

export function computeShelfReturnTransform(sourceRect, destRect) {
  if (!sourceRect || !destRect) return null;
  const sw = Number(sourceRect.width);
  const sh = Number(sourceRect.height);
  const dw = Number(destRect.width);
  const dh = Number(destRect.height);
  if (![sw, sh, dw, dh].every((n) => Number.isFinite(n) && n > 10)) return null;
  const scx = Number(sourceRect.left) + sw / 2;
  const scy = Number(sourceRect.top) + sh / 2;
  const dcx = Number(destRect.left) + dw / 2;
  const dcy = Number(destRect.top) + dh / 2;
  if (![scx, scy, dcx, dcy].every(Number.isFinite)) return null;
  const dx = Math.round(dcx - scx);
  const dy = Math.round(dcy - scy);
  const sx = Math.max(0.16, Math.min(1, Number((dw / sw).toFixed(3))));
  const sy = Math.max(0.16, Math.min(1, Number((dh / sh).toFixed(3))));
  return { dx, dy, sx, sy };
}

export function evalCubicBezier(p1x, p1y, p2x, p2y, t) {
  const xTarget = Math.max(0, Math.min(1, Number(t) || 0));
  if (xTarget <= 0) return 0;
  if (xTarget >= 1) return 1;

  const sampleX = (u) => {
    const inv = 1 - u;
    return 3 * inv * inv * u * p1x + 3 * inv * u * u * p2x + u * u * u;
  };
  const sampleDX = (u) => {
    const inv = 1 - u;
    return 3 * inv * inv * p1x + 6 * inv * u * (p2x - p1x) + 3 * u * u * (1 - p2x);
  };
  const sampleY = (u) => {
    const inv = 1 - u;
    return 3 * inv * inv * u * p1y + 3 * inv * u * u * p2y + u * u * u;
  };

  let lo = 0;
  let hi = 1;
  let u = xTarget;
  for (let i = 0; i < 6; i++) {
    const xErr = sampleX(u) - xTarget;
    if (Math.abs(xErr) < 1e-5) break;
    if (xErr < 0) lo = u;
    else hi = u;
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-5) {
      u = (lo + hi) * 0.5;
    } else {
      const next = u - xErr / dx;
      u = next > lo && next < hi ? next : (lo + hi) * 0.5;
    }
  }
  if (Math.abs(sampleX(u) - xTarget) >= 1e-4) {
    for (let i = 0; i < 10; i++) {
      const x = sampleX(u);
      if (Math.abs(x - xTarget) < 1e-5) break;
      if (x < xTarget) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
  }
  return Math.max(0, Math.min(1, sampleY(u)));
}

export function evaluatePageTurnIntent({ dx = 0, dy = 0, pointerType = 'touch' } = {}) {
  const numDx = Number(dx) || 0;
  const numDy = Number(dy) || 0;
  const ax = Math.abs(numDx);
  const ay = Math.abs(numDy);
  const isTouch = pointerType === 'touch';

  if (isTouch) {
    if (ay >= 10 && ay >= ax * 1.05) return 'vertical';
    if (ax >= 14 && ax > ay * 1.35) return numDx < 0 ? 'next' : 'prev';
    return 'pending';
  }

  if (ay >= 12 && ay > ax * 1.15) return 'vertical';
  if (ax >= 6 && ax > ay * 1.1) return numDx < 0 ? 'next' : 'prev';
  return 'pending';
}

export function computePageTurnFrame({ dir = 'next', progress = 0 } = {}) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const leafP = dir === 'prev' ? 1 - clamped : clamped;
  const angleDeg = Number((-168 * leafP).toFixed(2));
  const curveBell = Math.sin(leafP * Math.PI);
  const liftZPx = Number((curveBell * 14).toFixed(2));
  const scaleX = Number((1 - curveBell * 0.024).toFixed(4));
  const frontVisible = angleDeg > -90;
  const backVisible = angleDeg <= -90;
  const leafOpacity = leafP <= 0.92 ? 1 : Number(Math.max(0, 1 - (leafP - 0.92) / 0.08).toFixed(3));
  const frontShade = Number((curveBell * 0.34).toFixed(3));
  const backShade = Number((curveBell * 0.38).toFixed(3));
  const edgeLight = Number((curveBell * 0.88).toFixed(3));
  const underShadowOpacity = Number((Math.max(0, 1 - leafP) * 0.56).toFixed(3));
  const underShadowShiftPct = Number((-leafP * 38).toFixed(2));

  return {
    progress: clamped,
    leafProgress: leafP,
    angleDeg,
    liftZPx,
    scaleX,
    frontVisible,
    backVisible,
    leafOpacity,
    frontShade,
    backShade,
    edgeLight,
    underShadowOpacity,
    underShadowShiftPct,
  };
}

export function shouldCommitPageTurn({ progress = 0, velocityPxPerMs = 0, dir = 'next' } = {}) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const v = Number(velocityPxPerMs) || 0;
  if (p >= 0.34) return true;
  if (p >= 0.1) {
    if (dir === 'next' && v <= -0.32) return true;
    if (dir === 'prev' && v >= 0.32) return true;
  }
  return false;
}



