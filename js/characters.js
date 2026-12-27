// Unlockable character skins, illustrated as realistic-style sprite images
// (icons/characters/<id>.webp). Stars collected in bonus rounds turn into
// coins, which buy new ones here - no real-world purchases. `shape` is kept
// only to pick the right voice blip in audio.js.
export const CHARACTERS = [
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
];
