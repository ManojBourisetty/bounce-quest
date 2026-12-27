// Unlockable character skins. Stars collected in bonus rounds turn into
// coins, which buy new ones here - no real-world purchases. Two full
// styles are available side by side: realistic-style illustrated sprite
// images (icons/characters/<id>.webp), and the original hand-drawn
// cartoon look (color palette + `shape`, rendered procedurally). `shape`
// is also used to pick the right voice blip in audio.js for both styles.
export const CHARACTERS = [
  // --- Realistic (illustrated sprite images) ---
  { id: 'pip', name: 'Pip', cost: 0, palette: { shape: 'bear', img: 'icons/characters/pip.webp' } },
  { id: 'mochi', name: 'Mochi', cost: 20, palette: { shape: 'bunny', img: 'icons/characters/mochi.webp' } },
  { id: 'sage', name: 'Sage', cost: 40, palette: { shape: 'turtle', img: 'icons/characters/sage.webp' } },
  { id: 'bubbles', name: 'Bubbles', cost: 60, palette: { shape: 'cat', img: 'icons/characters/bubbles.webp' } },
  { id: 'sunny', name: 'Sunny', cost: 80, palette: { shape: 'duck', img: 'icons/characters/sunny.webp' } },
  { id: 'plum', name: 'Plum', cost: 100, palette: { shape: 'owl', img: 'icons/characters/plum.webp' } },
  { id: 'coral', name: 'Coral', cost: 130, palette: { shape: 'fox', img: 'icons/characters/coral.webp' } },
  { id: 'luna', name: 'Luna', cost: 160, palette: { shape: 'koala', img: 'icons/characters/luna.webp' } },
  { id: 'waddles', name: 'Waddles', cost: 200, palette: { shape: 'penguin', img: 'icons/characters/waddles.webp' } },
  { id: 'ming', name: 'Ming', cost: 240, palette: { shape: 'bear', img: 'icons/characters/ming.webp' } },
  { id: 'otto', name: 'Otto', cost: 280, palette: { shape: 'otter', img: 'icons/characters/otto.webp' } },
  { id: 'blaze', name: 'Blaze', cost: 320, palette: { shape: 'dragon', img: 'icons/characters/blaze.webp' } },

  // --- Classic (original hand-drawn cartoon look) ---
  {
    id: 'pip-classic',
    name: 'Pip Classic',
    cost: 0,
    palette: { body: '#E8966B', bodyLight: '#F5B98F', bodyShade: '#D67D54', belly: '#FBE9DC', cheek: '#F5B9AE', foot: '#D67D54', shape: 'bear' },
  },
  {
    id: 'mochi-classic',
    name: 'Mochi Classic',
    cost: 20,
    palette: { body: '#F0A8C8', bodyLight: '#FBD0E4', bodyShade: '#D885AC', belly: '#FFF5FA', cheek: '#FFD6E8', foot: '#D885AC', shape: 'bunny', accessory: { type: 'bow', color: '#FFFFFF' } },
  },
  {
    id: 'sage-classic',
    name: 'Sage Classic',
    cost: 40,
    palette: { body: '#9ECB7C', bodyLight: '#C5E8AC', bodyShade: '#7CA85C', belly: '#F0FBE0', cheek: '#D6F0B8', foot: '#7CA85C', shape: 'turtle', accessory: { type: 'flower', color: '#F0A8C0' } },
  },
  {
    id: 'bubbles-classic',
    name: 'Bubbles Classic',
    cost: 60,
    palette: { body: '#7CB8E8', bodyLight: '#ACD8FB', bodyShade: '#5C92C9', belly: '#EAF6FF', cheek: '#C0E0FF', foot: '#5C92C9', shape: 'cat', accessory: { type: 'bandana', color: '#E85C5C' } },
  },
  {
    id: 'sunny-classic',
    name: 'Sunny Classic',
    cost: 80,
    palette: { body: '#F0D060', bodyLight: '#FBE89A', bodyShade: '#D9AE40', belly: '#FFFBE6', cheek: '#FBE0A0', foot: '#D9AE40', shape: 'duck', accessory: { type: 'bow', color: '#F4A93B' } },
  },
  {
    id: 'plum-classic',
    name: 'Plum Classic',
    cost: 100,
    palette: { body: '#B89BD9', bodyLight: '#D6C2F0', bodyShade: '#9678B8', belly: '#F5EEFC', cheek: '#E0CCF5', foot: '#9678B8', shape: 'owl', accessory: { type: 'bandana', color: '#5C4E96' } },
  },
  {
    id: 'coral-classic',
    name: 'Coral Classic',
    cost: 130,
    palette: { body: '#E87D6E', bodyLight: '#F5A89A', bodyShade: '#C75D4E', belly: '#FFEDE8', cheek: '#FBC0B5', foot: '#C75D4E', shape: 'fox', accessory: { type: 'bandana', color: '#5C9CD9' } },
  },
  {
    id: 'luna-classic',
    name: 'Luna Classic',
    cost: 160,
    palette: { body: '#7A6CB0', bodyLight: '#A89AD9', bodyShade: '#5C4E96', belly: '#E8E0FB', cheek: '#C9B8F5', foot: '#5C4E96', shape: 'koala', accessory: { type: 'bow', color: '#F0D955' } },
  },
  {
    id: 'waddles-classic',
    name: 'Waddles Classic',
    cost: 200,
    palette: { body: '#3C4A5C', bodyLight: '#5C6E86', bodyShade: '#242E3A', belly: '#FFFFFF', cheek: '#FBD0D6', foot: '#F0A030', shape: 'penguin', accessory: { type: 'bandana', color: '#E85C5C' } },
  },
  {
    id: 'ming-classic',
    name: 'Ming Classic',
    cost: 240,
    palette: { body: '#FFFFFF', bodyLight: '#FFFFFF', bodyShade: '#2A2A2A', belly: '#FFFFFF', cheek: '#F5B9AE', foot: '#2A2A2A', shape: 'bear', accessory: { type: 'bandana', color: '#E85C5C' } },
  },
  {
    id: 'otto-classic',
    name: 'Otto Classic',
    cost: 280,
    palette: { body: '#A8785C', bodyLight: '#D0A684', bodyShade: '#7C543C', belly: '#F0DCC4', cheek: '#E8B8A0', foot: '#7C543C', shape: 'otter', accessory: { type: 'bandana', color: '#5CC9C2' } },
  },
  {
    id: 'blaze-classic',
    name: 'Blaze Classic',
    cost: 320,
    palette: { body: '#6EB85C', bodyLight: '#9CD98A', bodyShade: '#4A8C3C', belly: '#E8FBD0', cheek: '#C0E8A8', foot: '#4A8C3C', shape: 'dragon' },
  },
];
