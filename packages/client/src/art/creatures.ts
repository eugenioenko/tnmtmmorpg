import { Texture, type Sprite } from 'pixi.js';
import type { EntityState } from '@game/shared';
import type { ArtState } from '../art.ts';

// Original pixel art. Each row is stamped in a 32px cell with a shared foot line.
// 1–4 are coat values, 5–6 are accents, 7 is ivory, 8 is the pupil/outline.
const bodies = {
  wolf: [
    '                         43',
    '      32   33           432',
    '      332 432    333   4332',
    '     4333232  443332  43321',
    '    4433343344333333343321',
    '   3344333333333233333211',
    '  323333443333322223321',
    '  155122333332222222332',
    '  252223323322211222332',
    ' 7433332113222111122222',
    '883774312232211 1122221',
    ' 8711111433211   11121',
    '    71  74221      121',
    '         72',
  ],
  ram: [
    '              444  44',
    '     66555  4444344434',
    '   665555514443343333344',
    '  6511444513433333433443',
    ' 551346655143443333333332',
    ' 551345115133333343333322',
    ' 651125551143323333232332',
    '  6511111333323322232222',
    '   165511223222222232222',
    '   11561112221112122221',
    '  222121112211   11121',
    '  881121 1121     121',
    '   111   112',
  ],
  hen: [
    '     55 5',
    '    565565',
    '    55555',
    '   774444         33',
    '  77444343      3443',
    '  47583343   3 3422 32',
    ' 664423333  343332232',
    '66654443434433333321',
    '  55 43344444333321',
    '  5  34333333433321',
    '     43323333223321',
    '     3433222213321',
    '      33433333321',
    '       233332221',
    '         12211',
  ],
  boar: [
    '       2  32 43  43',
    '    33 32334343343333',
    '    433334343333343333',
    '     432333333333333332 33',
    '    3333333233333332333222',
    '   332232322222223332221',
    '   156112222221222222221',
    '   222212222221112222221',
    '  322722112221111122221',
    ' 555772111122111111121',
    ' 585751  1111     111',
    '  111',
  ],
  crab: [
    '  65                    56',
    ' 6555  5            5  5556',
    ' 6555 55  4      4  55 5556',
    ' 5555555  86    68  5555555',
    '  55555  4444444444  55555',
    '    22 44333444433334 22',
    '     343343333333343343',
    '     233333233332333332',
    '   332232333333332322233',
    '  32  222221111222222  23',
    '  2  33112222222221133  2',
    '    31   111111111   13',
  ],
  bat: [
    '     4                   4',
    '    43    3         3    34',
    '   435    33       33    534',
    '  4355     32 444 23     5534',
    '  35555   43333333334   55553',
    ' 35555655333433333433355655553',
    ' 35556662231562226513226665553',
    ' 255662  3215522255123  266552',
    ' 2552    2222111112222    2552',
    ' 222      21178787112      222',
    ' 22        211111112        22',
    '            3222223',
    '             11211',
  ],
  golem: [
    '        33   44',
    '      3443  44333  4',
    '      34334433333443',
    '     343333333333232',
    '   44332211111112233444',
    '  4333211566665112233334',
    ' 433333211155111223334333',
    ' 333322222111122223333332',
    '  222  3332333233  22222',
    '  111  2233252332   111',
    '  444   12256522   3444',
    ' 43332  21115112  433332',
    ' 33332   222122   333332',
    ' 23232   122221   232322',
    '  111              1111',
  ],
  serpent: [
    '     65   56',
    '    652434256',
    '    543333335',
    '   43332332334',
    '  4333355533334',
    '  3321566512233',
    '  3233555233322        6',
    '  2233333322322       65',
    '   22221112222      3321',
    '    122772221     33321',
    '      233221     3321',
    '      223344444433321',
    '    44332233332333221',
    '   43222333222222221',
    '   223333221111111',
    '     11111',
  ],
};

type Skin = [keyof typeof bodies, string, number, string?];
const skins: Record<string, Skin> = {
  hen: ['hen', '613a31 a05b39 d5934b f9dc88 d93923 ffa33e', 1.8],
  wolf: ['wolf', '2a273c 48485e 788499 bbcbd0 f08c22 fffe82', 2],
  hound: ['wolf', '381e2c 71303a a54533 ed8253 e2571b ffe672', 2, 'spines'],
  ram: ['ram', '412537 976751 d5aa77 ffe0a5 b66b35 ffc764', 2.2],
  alpha: ['wolf', '171a31 27324c 485379 9db1d2 ff483b ffca4c', 2.65, 'crown'],
  cockatrice: ['hen', '251f39 21514e 31a06e a1df73 d73153 ffc357', 2.3, 'spines'],
  ember: ['wolf', '2a1325 4b2332 963737 f36331 ff7920 ffe357', 2.2, 'flame'],
  cinder_ram: ['ram', '271934 462c4a 814552 d77752 ef521b ffb02b', 2.35, 'flame'],
  frost_wolf: ['wolf', '183456 32769d 8dc0d8 e9fffc 2cccf9 e6fbff', 2.3, 'ice'],
  yeti_ram: ['ram', '182855 5075ab 99c2ed eefaff 599bff 89fffd', 2.8, 'ice'],
  drowned_hen: ['hen', '15233c 185468 289995 9ef5db 59c7ff f9fb96', 2, 'weed'],
  bog_hound: ['wolf', '192b40 215057 328682 71d599 b2fd67 fbffc0', 2.2, 'weed'],
  moss_hound: ['wolf', '322036 524039 7c713c a7c446 cbe24b fffcae', 2.3, 'leaves'],
  thorn_ram: ['ram', '1f2238 345343 628848 aad65b c67e44 f8d577', 2.4, 'spines'],
  boar: ['boar', '2e1a29 573035 995139 cf8d4e d88771 ffb678', 2.35],
  bat: ['bat', '211936 483566 8264ae bfa1f6 b93f6e fe916e', 2],
  crab: ['crab', '2b2341 684068 a75a84 f9b2a3 ef5549 ffc071', 2.1],
  golem: ['golem', '271f36 47344c 744d62 ab7772 f67129 ffee68', 2.55, 'flame'],
  adder: ['serpent', '122937 15725d 38ad62 b7df5d ff8733 ffeb66', 2.3],
  icebat: ['bat', '111d49 204485 448fca c8f3ff 57dbff edfffe', 2.25, 'ice'],
};

const ornaments: Record<string, string[]> = {
  flame: ['   5      6', '   65    65   5', ' 5 655  665  56', ' 55565556655665', ' 5665665665556'],
  ice: ['   7       7', '   76     76  7', '   766   76  76', ' 7 765  765 76', ' 766655765 765'],
  leaves: ['    44     4', '  4443   34444', '  33433 34333', '   22334323', '  44332323444'],
  weed: ['  4      5', ' 34  5   4', '  34 34  43', '  43 43 3434', '  344333343'],
  spines: ['     7       7', '     76     76', '  7  765   765', '  76 765  765', '  7655555555'],
  crown: ['  6    7    6', '  56  656  65', '   656555656', '   555565555', '   666656666'],
};

const cache = new Map<string, Texture>();

/** Bake only the poses actually visited. No canvas work during subsequent animation loops. */
export function creatureTexture(id: string, pose: number, boss: boolean): Texture {
  const key = id + ':' + pose + ':' + boss;
  const previous = cache.get(key);
  if (previous) return previous;
  const [shape, colors, , ornament] = skins[id];
  const palette = ['000000', ...colors.split(' '), 'fff1c9', '170f21'];
  const rows = bodies[shape];
  const pixels = new Uint8Array(32 * 32);
  const stride = [0, 0, 1, 0, -1, 0][pose];
  const airborne = shape === 'bat';
  const lift = airborne ? [3, 5, 3, 5, 4, 2][pose] : pose % 2;
  const feet = shape === 'serpent' || airborne ? 0 : shape === 'crab' ? 2 : 4;
  const y0 = 30 - rows.length - feet - lift;
  const x0 = (32 - rows.reduce((w, row) => row.length > w ? row.length : w, 0)) >> 1;
  const stamp = (rows: string[], x: number, y: number) => {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        if (row[dx] !== ' ') pixels[(y + dy) * 32 + x + dx] = Number(row[dx]);
      }
    });
  };
  const legs = shape === 'hen' ? [11, 18] : shape === 'golem' ? [10, 18] :
    shape === 'crab' ? [5, 10, 19, 24] : [9, 13, 19, 23];
  if (feet) {
    legs.forEach((x, i) => {
      const offset = i % 2 ? stride : -stride;
      const leg = shape === 'hen' ? '6' : shape === 'golem' ? '3322' : '32';
      for (let j = 0; j < feet + 3; j++) {
        const shift = j < 3 ? 0 : offset;
        stamp([j === feet + 2 ? '1' + leg : leg], x + shift, 27 - feet + j - (offset > 0 ? 1 : 0));
      }
    });
  }
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const x = x0 + dx;
      if (row[dx] === ' ') continue;
      const wing = airborne && (x < 10 || x > 20);
      const flap = wing && lift < 4 ? (x < 10 ? 10 - x : x - 20) >> 1 : 0;
      const sway = shape === 'serpent' && dy < 10 ? stride : 0;
      pixels[(y0 + dy + flap) * 32 + x + sway] = Number(row[dx]);
    }
  });
  if (ornament) stamp(ornaments[ornament], 12, y0 - 3 - (pose % 2));
  if (boss) stamp(ornaments.crown, 4, y0 - 5);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  pixels.forEach((color, i) => {
    if (!color && !pixels[i - 1] && !pixels[i + 1] && !pixels[i - 32] && !pixels[i + 32]) return;
    ctx.fillStyle = '#' + palette[color || 8];
    ctx.fillRect(i % 32, i >> 5, 1, 1);
  });
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  cache.set(key, texture);
  return texture;
}

export function paintCreature(sprite: Sprite, entity: EntityState, state: ArtState, now: number): boolean {
  const monster = entity.components.monster as { species?: string; boss?: boolean } | undefined;
  const id = monster?.species;
  if (!id || !Object.hasOwn(skins, id)) return false;
  const boss = !!monster?.boss;
  const pose = state.moving ? 2 + ((state.walkTime / 105 | 0) % 4) : ((now / 480 + entity.id * .37) | 0) % 2;
  const scale = skins[id][2] * (boss ? 1.35 : 1);
  const mirror = state.facing === 'east';
  sprite.texture = creatureTexture(id, pose, boss);
  sprite.anchor.set(0);
  sprite.scale.set(mirror ? -scale : scale, scale);
  sprite.position.set(16 + (mirror ? 16 : -16) * scale, 30 - 30 * scale);
  return true;
}
