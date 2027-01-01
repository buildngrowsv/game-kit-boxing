import { paint, sheet, shade, noise, polygon, line, oval } from "./raster.mjs";
import { portrait } from "./faces.mjs";
import { metal, weave, leather, skin, masonry } from "./surfaces.mjs";

function swallow() {
  const chalk = 0xffe4b5, clay = 0xf85a30, dark = 0x122b3c;
  const canvas = weave(0x548597, 80);
  const deck = paint((u, v, g) => {
    const r = Math.hypot(u - .5, v - .5);
    const border = Math.min(u, 1-u, v, 1-v);
    if (Math.abs(border - .045) < .004 || Math.abs(r - .317) < .005) return chalk;
    if (Math.abs(r - .30) < .008) return clay;
    return canvas(u,v,g);
  }, 384);
  // A forked tail and two swept wings, readable from either corner.
  oval(deck, dark, .5,.394,.056,.062);
  for (const s of [-1, 1]) {
    const pairs = a => a.map(([x,y]) => [.5 + s*x,y]);
    polygon(deck, dark, pairs([[0,.388],[.113,.36],[.276,.395],[.188,.428],[.238,.446],
      [.168,.476],[.21,.497],[.105,.522],[.037,.5],[.028,.586],[.137,.738],[0,.633]]));
    polygon(deck, chalk, pairs([[0,.451],[.095,.407],[.213,.397],[.157,.435],[.096,.45],
      [.137,.457],[.051,.483],[.021,.562],[0,.594]]));
    oval(deck, chalk, .5 + s*.028,.373,.008);
    line(deck, clay, .009, pairs([[0,.452],[.043,.408]]));
  }
  polygon(deck, clay, [[.48,.351],[.5,.286],[.52,.351]]);
  for (let i = 0; i < deck.pixels.length; i++) {
    const u = (i % deck.width) / deck.width, v = Math.floor(i / deck.width) / deck.height;
    deck.pixels[i] = shade(deck.pixels[i], 22 * noise(u,v,27) + 19 * noise(u,v,73));
  }
  return deck;
}

function fighters() {
  // Match the eye and mouth anchors in the face mesh. The eyes move in 3D.
  const look = [
    [0xbe805f,324,111,202,241,394,492], [0xbf805a,314,111,203,241,394,490],
    [0x934e39,325,122,182,226,375,488], [0xd08160,314,115,184,226,382,481],
  ];
  return sheet(look.map(([base,x,span,brow,eye,nose,lip]) =>
    portrait(base, [x,span,eye,nose,lip].map(n => n / 627), {
      brow: brow / 627, expression: -.7, relief: true,
    })), 2, 192);
}

function gallery() {
  const cast = [
    0xae7a5c,0x925b49,0xd78e76,0xc38170,0xb1735d,
    0xe2aa82,0x80503a,0xc99778,0xbe8263,0x88513f,
    0x84513f,0xd4a587,0xcc906a,0xb57b5f,0xd2977a,
    0xd59386,0xc58469,0x85513d,0xbb7e58,0xa76f51,
    0xd8a57f,0xd49c7b,0xd89571,0x895540,0xb2755c,
  ];
  return sheet(cast.map((base, i) => portrait(base, [.5,.195,.333,.591,.78], {
    expression: i % 3 - .7, open: [2,9,13,16,19,23].includes(i), older: [4,7,10,12,15,20].includes(i),
  })), 5, 80);
}

export const materials = {
  swallow, gallery, portraits: fighters,
  skin: () => paint(skin(0xb26d51)),
  hide: () => paint(leather(0x9d6043)),
  quayside: () => sheet([metal(0xcac9be,0x8b583e), masonry(6,10,0xc18f70,0x68584d),
    leather(0xebe5d9), weave(0x6b7b8c)]),
};
