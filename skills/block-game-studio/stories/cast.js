// Who can play in a story. CAST.hero is whoever the user chose in the setup: the default boy or girl, or their own skin.
const own = globalThis.STUDIO?.skin, face = (x, y) => y > 10 && x > 8 && x < 15; // the eyes and mouth painted on a skin go; engine/eyes.js draws living ones
export const CAST = {
  steve: { skin: 'entity/player/wide/steve', male: 1, neat: 1, scarf: '#2f5fd0' },
  alex: { skin: 'entity/player/wide/alex', fem: .4, lash: 1, neat: 1, scarf: '#c2222c' },
  ...(own ? { custom: { skin: 'skin/' + own.name, slim: own.slim, neat: 1, ...(own.girl ? { fem: .4, lash: 1 } : { male: 1 }), eye: own.eye, face0: { skin: own.skin, hair: own.hair, brow: own.brow, wipe: face } } } : {}),
};
CAST.hero = CAST[globalThis.STUDIO?.hero] || CAST.alex;
