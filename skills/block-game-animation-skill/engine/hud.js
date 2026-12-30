// The game's own screen over the picture, for shots through somebody's own eyes: hearts, food, hotbar, crosshair. In a shot: S.hud = screen({ hearts: 7.5 }).
import { mcImage, clamp } from './core.js';
const { floor, round } = Math, H = 'gui/sprites/hud/', art = {};
/** Put these into the story's textures, and the items in the slots as well. */
export const SCREEN = ['hotbar', 'hotbar_selection', 'experience_bar_background', 'experience_bar_progress', 'food_empty', 'food_half', 'food_full', 'crosshair', 'heart/container', 'heart/container_blinking', 'heart/full', 'heart/half', 'heart/full_blinking', 'heart/half_blinking'].map(n => H + n);
const pic = n => art[n] ??= (() => { const d = mcImage(n), c = document.createElement('canvas'), g = c.getContext('2d'), i = g.createImageData(c.width = d.width, c.height = d.height); i.data.set(d.data); g.putImageData(i, 0, 0); return c; })();
/** hearts, food: 0..10, halves too; room: how many hearts there is space for; slots: up to nine pictures such as 'item/diamond_sword'; pick: the chosen slot; xp: 0..1; hurt: seconds since a blow, the hearts blink for half a second. */
export const screen = ({ hearts = 10, room = 10, food = 10, slots = [], pick = 0, xp = 0, hurt = -1 } = {}) => (g, w, h) => {
  const k = floor(w / 200), X = round(w / 2 - 91 * k), Y = h - 30 * k, put = (n, x, y, cut = 1) => { const c = pic(n), m = round(c.width * cut); if (m) g.drawImage(c, 0, 0, m, c.height, X + x * k, Y + y * k, m * k, c.height * k); };
  const blink = hurt >= 0 && hurt < .5 && floor(hurt / .125) % 2 === 0 ? '_blinking' : '';
  g.save(); g.imageSmoothingEnabled = false; put(H + 'hotbar', 0, -22); slots.forEach((n, i) => { if (!n) return; g.drawImage(pic(n), 0, 0, 16, 16, X + (3 + i * 20) * k, Y - 19 * k, 16 * k, 16 * k); }); put(H + 'hotbar_selection', pick * 20 - 1, -23);
  put(H + 'experience_bar_background', 0, -29); put(H + 'experience_bar_progress', 0, -29, clamp(xp));
  for (let i = 0; i < room; i++) { put(H + 'heart/container' + blink, i * 8, -39); if (hearts > i) put(H + (hearts - i >= .75 ? 'heart/full' : 'heart/half') + blink, i * 8, -39); }
  for (let i = 0; i < 10; i++) { put(H + 'food_empty', 173 - i * 8, -39); if (food > i) put(H + (food - i >= .75 ? 'food_full' : 'food_half'), 173 - i * 8, -39); }
  const c = pic(H + 'crosshair'); g.globalCompositeOperation = 'difference'; g.globalAlpha = .85; g.drawImage(c, round((w - c.width * k) / 2), round((h - c.height * k) / 2), c.width * k, c.height * k); g.restore();
};
