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
      <ellipse cx="90" cy="122" rx="48" ry="8" fill="color-mix(in srgb,var(--accent) 18%,transparent)"/>
      <path d="M90 120 Q88 94 90 76" stroke="#6c5848" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M90 92 Q66 88 62 66 Q84 68 90 92Z" fill="#7ab07e"/>
      <path d="M90 82 Q114 78 118 56 Q96 58 90 82Z" fill="#5e9669"/>
    </svg>`;
  }
  if (level <= 4) {
    // Sprout / Young Bud
    return `<svg viewBox="0 0 180 140" class="tree-svg" aria-hidden="true">
      <ellipse cx="90" cy="122" rx="54" ry="8" fill="color-mix(in srgb,var(--accent) 20%,transparent)"/>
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
      <ellipse cx="90" cy="122" rx="60" ry="9" fill="color-mix(in srgb,var(--accent) 20%,transparent)"/>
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

