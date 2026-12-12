import { Texture, type Sprite } from 'pixi.js';
import type { EntityState } from '@game/shared';

// Original two-pixel stamps. The same dark iron, warm wood and brass work across town.
const colors: Record<string, string> = {
  x: '#251824', b: '#59312c', w: '#915037', o: '#cb8044', y: '#ffcb62',
  d: '#353042', s: '#605267', g: '#948691', h: '#cebbb1', p: '#ffebbd',
  r: '#c93f27', f: '#ff781f', t: '#25966c', l: '#98ed73', a: '#428baf',
};
const stone = [
  '       xxxxxxxx',
  '       xhggxggx',
  '       xsssgssx',
  '       xggxggsx',
  '      xsssggsssx',
  '     xhhgggggggsx',
  '    xgggsggggsssdx',
  '   xhggxddddddxggsx',
  '   xgsxddrrrrddxssx',
  '   xssxrrfrffrrxgsx',
  '   xggxrfyfyyfrxssx',
  '   xssxfyyppyffxggx',
  '  xhhhhggggggggggssx',
  '  xsssdsssdssssdssdx',
  '  xgggssgggssgggssdx',
  '  xddddddddddddddddx',
  '   xxxxxxxxxxxxxxxx',
];
const stamps: Record<string, string[]> = {
  'professions:forge': stone.map((row, i) => i < 10 ? row : row.slice(0, 12) + [
    'xhhhhhhhhhhhx', ' xggggggggssx', '  xxssggssxx', '    xsssdx', '   xgggsssx',
    '  xowwowwwbx', '  xwwbwbbwbx',
  ][i - 10]),
  'farming:oven': stone.map(row => row.replaceAll('s', 'b').replaceAll('g', 'w').replaceAll('h', 'o')),
  'professions:sawbench': [
    '             xxx',
    '            xhhgxx',
    '           xhhgsxbx',
    '          xhhgsx xx',
    '   xxxxxxxhhgsxxxxxxx',
    '  xyyyyyphhggyoooooox',
    ' xoooooxgggxoowwwwwwx',
    'xowwooxggsxwwwwwwoowx',
    'xwwwwwwwwwwbbbwwbbbbx',
    'xxxxxxxxxxxxxxxxxxxxx',
    '  xowx         xowx',
    '  xwbxxxxxxxxxxxwbx',
    '  xwwwwwwwwwwwwwwbx',
    '  xbbxxxxxxxxxxxbbx',
    '  xxxx         xxxx',
  ],
  'bounties:board': [
    '  xxxxxxxxxxxxxxxxxx',
    ' xoyyyyyyyyyyyyyyoowx',
    'xowwwwoowwwwooowwwwwbx',
    'xxxxxxxxxxxxxxxxxxxxxx',
    '  xwwppppppwowwwwwwx',
    '  xwbppxpppbwppyppbx',
    '  xowphhhhpwbppxppwx',
    '  xbwppppppobphhhpwx',
    '  xwwphhhppwbpppppwx',
    '  xowpppprpwbppprpwx',
    '  xbwppprrrbbbpprpwx',
    '  xwwwwbbwwwwwwwbwbx',
    '  xxxxxxxxxxxxxxxxxx',
    '   xowx        xowx',
    '   xwbx        xwbx',
    '   xbbx        xbbx',
    '   xxxx        xxxx',
  ],
  'herbalism:cauldron': [
    '          ll',
    '     l    lt',
    '       l',
    '    xxxxxxxxxxxx',
    '  xxgllllllllllgxx',
    '  xgllttlppplltlgx',
    '  xssssssssssssssx',
    'xxgxxxxxxxxxxxxxxsxx',
    'x sgghsssssssssddg x',
    'xxxghgsssssssddddxxx',
    '  xggssssssddddddx',
    '  xdssssdddddddddx',
    '   xddddddddddddx',
    '    xxxxxxxxxxxx',
    '    xsxffyyffxsx',
    '    xxxbbbbbbxxx',
  ],
  well: [
    '       xxxxxxxx',
    '     xxoooooooooxx',
    '   xxoooowwoowwoooxx',
    '  xorrwrrwwrrwwrrwrox',
    ' xwwrrwrrwwrrwwrrwrwwx',
    ' xbbbbbbbbbbbbbbbbbbbx',
    '   xowx         xowx',
    '   xowxbbbyyybbbxwwxx',
    '   xwbx    o    xwbxx',
    '   xwbx    o    xwbx',
    '   xwbx  xgggx  xwbx',
    '  xgggggaxwwbxaaggggx',
    ' xggxssggxbbbxgggssggx',
    ' xsssgghhhggghhhggsssx',
    ' xgsssxsssggxssssxssgx',
    '  xsggssggsssgggsssgx',
    '   xdddddddddddddddx',
    '  ggsxxxxxxxxxxxxxsgg',
    ' sggssgssgggssggsgsggs',
  ],
  sheaf: [
    '     y   y', '   yyyo yyy', '   oyo yyo', '    yoooy', '     oyo',
    '  yyo oyooyy', '   yyooyyo', '    owooy', '     oow', '     bww', '    woow',
  ],
  sign: [
    'xxxxxxxxxxxxxx', 'xooooowwwoowbx', 'xxbxxxxxxxxxxx', ' xw  x    x', ' xbxxxxxxxxxx',
    '  xoyyyyyyyox', '  xybpppppbyx', '  xybyyyypbyx', '  xybpypybbyx',
    '  xybpypyybyx', '  xybyyyybbyx', '  xoyyyyyyyox', '   xxxxxxxxx',
  ],
};
const cache = new Map<string, Texture>();

export function landmark(id: string): Texture | undefined {
  if (!Object.hasOwn(stamps, id)) return;
  const prev = cache.get(id);
  if (prev) return prev;
  const rows = stamps[id];
  const canvas = document.createElement('canvas');
  canvas.width = rows.reduce((w, row) => row.length > w ? row.length : w, 0);
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!colors[row[x]]) continue;
      ctx.fillStyle = colors[row[x]];
      ctx.fillRect(x, y, 1, 1);
    }
  });
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  cache.set(id, texture);
  return texture;
}

export function paintLandmark(sprite: Sprite, entity: EntityState): boolean {
  const id = entity.kind === 'buildings:prop' && entity.components.label === 'Village well' ? 'well' : entity.kind;
  const texture = landmark(id);
  if (!texture) return false;
  sprite.texture = texture;
  sprite.scale.set(2);
  sprite.anchor.set(0);
  sprite.position.set(16 - texture.width, 30 - texture.height * 2);
  return true;
}
