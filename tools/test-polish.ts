import assert from 'node:assert/strict';
import { World } from '../packages/server/src/world.ts';
import { EventBus } from '../packages/server/src/events.ts';
import { createWorldApi } from '../packages/server/src/world-api.ts';
import { setHour, runRoutines, whereabouts } from '../features/town/routines.ts';
import { buildVillage } from '../features/buildings/village.ts';

const world = new World(10000, 10000, 42);
const bus = new EventBus();
const api = createWorldApi({ world, bus, items: new Map(), recipes: new Map(), log: () => {} });
for (const _step of buildVillage(api)) void _step;
const player = api.spawn('player', { x: 5000, y: 5000 }, { player: true });
const odo = api.spawn('town:resident', { x: 4997, y: 5008 }, { resident: { id: 'trader' } });
function run(n: number) {
  for (let i = 0; i < n; i++) runRoutines(api, () => 'trader');
}
const position = () => [api.get(odo)!.x, api.get(odo)!.y];
setHour(10);
run(120);
assert.deepEqual(position(), [4993, 5008]);
api.update(player, { dialog: { npcId: odo } });
setHour(11);
run(90);
assert.deepEqual(position(), [4993, 5008]);
api.update(player, { dialog: null });
run(150);
assert.ok(position()[1] < 5005);
api.update(player, { 'weather:here': { sky: 'storm' } });
run(150);
assert.match(whereabouts('trader'), /sheltering/);
assert.match(whereabouts('captain'), /Wayside/);
assert.ok(position()[1] <= 4999);
setHour(12);
api.update(player, { 'weather:here': { sky: 'clear' } });
run(180);
assert.ok(position()[0] >= 5004);
const residents = ['elder', 'captain', 'alchemist'].map((id, i) =>
  api.spawn('town:resident', { x: 5000 + i, y: 5000 }, { resident: { id } }),
);
const villageStep = () => runRoutines(api, (e) => (e.components.resident as { id: string }).id);
const moved = () =>
  residents.filter((id, i) => api.get(id)!.x !== 5000 + i || api.get(id)!.y !== 5000);
setHour(10);
for (let i = 0; i < 3; i++) villageStep();
assert.ok(moved().length <= 1);
for (let i = 0; i < 12; i++) villageStep();
assert.equal(moved().length, 3);
console.log('Town errands, conversation pause, shelter, return and staggered departures passed');

import bestiary, { SPECIES, type MonsterComponent } from '../features/bestiary/index.ts';
import { createNPCSystem } from '../features/npc/index.ts';
import type { NPCComponent } from '@game/shared';
assert.equal(new Set(SPECIES.map((s) => s.id)).size, 20);
const npcs = createNPCSystem();
bus.on('npc:register-ais', (payload) => bestiary.events!['npc:register-ais'](api, payload));
let strikes = 0;
bus.on('combat:strike', () => strikes++);
function advance(n: number) {
  for (let i = 0; i < n; i++) {
    npcs(api, 0.1);
    bus.flush();
  }
}
function monster(species: string, x: number, y: number, world = 'overworld') {
  return api.spawn(
    'bestiary:monster',
    { x, y },
    {
      npc: { ai: 'bestiary:hunter', state: 'idle', lastActionTick: 0 },
      movement: { speed: 0.25, nextMoveTick: 0 },
      monster: { species, homeX: x, homeY: y },
      stats: { level: 5, hp: 80, maxHp: 80, atk: 12, def: 3 },
    },
    world,
  );
}
for (let x = 4960; x <= 5040; x++) for (let y = 4995; y <= 5005; y++) api.setTile(x, y, 'grass');
const boar = monster('boar', 5025, 5000);
const sleeper = monster('wolf', 5025, 5000, 'water');
advance(2);
assert.equal((api.get(boar)!.components.npc as NPCComponent).target, undefined);
api.move(player, 5028, 5000);
advance(1);
assert.equal((api.get(boar)!.components.monster as MonsterComponent).warning?.tiles.length, 4);
api.move(player, 5028, 5001);
advance(11);
assert.equal(strikes, 0);
assert.equal(api.get(sleeper)!.x, 5025);
assert.equal(api.get(sleeper)!.y, 5000);
api.despawn(boar);
const adder = monster('adder', 5026, 5000);
advance(12);
assert.equal(strikes, 1);
api.despawn(adder);
const bat = monster('bat', 5024, 5001);
advance(1);
const x = api.get(bat)!.x;
advance(3);
assert.equal(api.get(bat)!.x, x, 'movement speed gates consecutive steps');
api.update(bat, { stats: { level: 2, hp: 7, maxHp: 40, atk: 5, def: 1 } });
advance(1);
assert.equal((api.get(bat)!.components.npc as NPCComponent).state, 'fleeing');
api.move(player, 5023, 5001);
advance(1);
assert.notEqual((api.get(bat)!.components.npc as NPCComponent).state, 'chasing');
console.log(
  'Species, cross-world sleep, telegraphs, dodge, recovery, pacing and village safety passed',
);

import town from '../features/town/index.ts';
import { ITEMS } from '../features/character/index.ts';
const questAPI = createWorldApi({
  world,
  bus,
  items: new Map(ITEMS.map((item) => [item.id, item])),
  recipes: new Map(),
  log: () => {},
});
const quester = api.spawn(
  'player',
  { x: 5000, y: 5000 },
  {
    player: true,
    inventory: { capacity: 1, slots: [{ itemId: 'character:minor_draught', count: 9 }] },
  },
);
function resident(id: string) {
  return api.spawn('town:resident', { x: 5000, y: 5001 }, { resident: { id } });
}
const elder = resident('elder'),
  captain = resident('captain');
function townAction(action: string, npcId: number, quest: string) {
  const talk = action === 'talk';
  town
    .commands!.find((c) => c.name === (talk ? 'town:talk' : 'town:choose'))!
    .fn(questAPI, { action, npcId, quest, targetId: npcId }, quester);
}
const messages: string[] = [];
bus.on('character:grant', (p) => messages.push((p as { reason: string }).reason));
townAction('accept', elder, 'welcome');
townAction('accept', elder, 'welcome');
assert.equal(api.query('itemDrop').length, 1);
assert.equal((api.query('itemDrop')[0].components.itemDrop as { count: number }).count, 2);
assert.match((api.get(quester)!.components.dialog as { text: string }).text, /at your feet/);
townAction('talk', captain, 'welcome');
townAction('complete', captain, 'welcome');
townAction('complete', captain, 'welcome');
bus.flush();
assert.equal(messages.filter((m) => m?.includes('Quest complete')).length, 1);
assert.doesNotMatch(messages.at(-1)!, /Draught/);
console.log('One-time gift, overflow drop and accurate turn-in passed');

import type { QuestLog } from '../features/town/index.ts';
const trader = resident('trader'),
  morwen = resident('alchemist');
const questLog = () => api.get(quester)!.components.quests as QuestLog;
for (const route of ['dye', 'spoor']) {
  api.update(quester, { quests: { active: [], done: ['welcome'] } });
  townAction('accept', trader, 'brine');
  townAction('talk', morwen, 'brine');
  townAction('complete', morwen, 'brine');
  townAction('accept', morwen, route);
  townAction('accept', morwen, route === 'dye' ? 'spoor' : 'dye');
  townAction('accept', morwen, 'tide');
  assert.deepEqual(
    questLog().active.map((q) => q.id),
    [route],
  );
  if (route === 'dye') {
    api.update(quester, {
      inventory: { capacity: 1, slots: [{ itemId: 'herbalism:meadowsweet', count: 3 }] },
    });
  } else bestiaryKill();
  townAction('complete', morwen, route);
  townAction('accept', morwen, 'tide');
  api.travel(quester, 'water', 5000, 5000);
  for (let i = 0; i < 5; i++) town.systems![0].fn(questAPI, 0.1);
  api.travel(quester, 'overworld', 5000, 5000);
  town.events!['player:enter'](questAPI, { entityId: quester });
  assert.equal(questLog().active[0].progress, 1);
  townAction('complete', elder, 'tide');
  townAction('accept', elder, 'shelves');
  townAction('complete', trader, 'shelves');
  assert.ok(!questLog().done.includes('shelves'));
  api.update(quester, {
    inventory: { capacity: 1, slots: [{ itemId: 'professions:pine_plank', count: 2 }] },
  });
  townAction('complete', trader, 'shelves');
  townAction('complete', trader, 'shelves');
  assert.deepEqual(questLog().done, ['welcome', 'brine', route, 'tide', 'shelves']);
}
function bestiaryKill() {
  town.events!['bestiary:slain'](questAPI, { killerId: quester, species: 'boar' });
}
console.log('Salt Ledger choices, re-entry, delivery gates and one-time completion passed');

import classes, { CLASSES, type ClassState } from '../features/classes/index.ts';
const caster = api.spawn('player', { x: 5100, y: 5100 }, { player: true });
const enemy = api.spawn(
  'target',
  { x: 5102, y: 5100 },
  { hostile: true, stats: { level: 5, hp: 100, maxHp: 100, atk: 1, def: 0 } },
);
function classState() {
  return api.get(caster)!.components['classes:state'] as ClassState;
}
for (const [cls, def] of Object.entries(CLASSES)) {
  for (const [i, level] of [5, 6, 8, 11].entries()) {
    const ability = def.abilities[i];
    const cast = () =>
      classes
        .commands!.find((c) => c.name === 'classes:cast')!
        .fn(api, { ability: ability.id, targetId: enemy }, caster);
    const setLevel = (level: number) =>
      api.update(caster, { stats: { level, hp: 100, maxHp: 120, atk: 10, def: 10 } });
    setLevel(level - 1);
    classes.events!['player:enter'](api, {
      entityId: caster,
      created: true,
      traits: { classes: cls },
    });
    cast();
    assert.equal(classState().gcd, 0);
    setLevel(level);
    api.setTile(5101, 5100, 'grass');
    api.move(enemy, 5101, 5100);
    cast();
    assert.ok(classState().gcd > 0, ability.name);
    if (ability.cast) {
      const prior = classState().maxMana;
      api.setTile(5100, 5101, 'grass');
      api.move(caster, 5100, 5101);
      classes.systems![0].fn(api, 0.1);
      assert.equal(classState().casting, undefined);
      assert.ok(classState().mana >= prior);
      api.setTile(5100, 5100, 'grass');
      api.move(caster, 5100, 5100);
    }
  }
}
console.log('All twelve class unlocks and interruption refunds passed');

import caves, { ITEMS as caveItems } from '../features/dungeons/index.ts';
import { applyAttack } from '../features/combat/index.ts';
import omens from '../features/omens/index.ts';
const caveAPI = createWorldApi({
  world,
  bus,
  items: new Map([...ITEMS, ...caveItems].map((item) => [item.id, item])),
  recipes: new Map(),
  log: () => {},
});
bus.on('combat:killed', (p) => {
  caves.events!['combat:killed'](caveAPI, p);
  omens.events!['combat:killed'](caveAPI, p);
});
bus.on('bestiary:spawn', (p) => bestiary.events!['bestiary:spawn'](caveAPI, p));
const delver = api.spawn(
  'player',
  { x: 4900, y: 4900 },
  {
    player: true,
    character: { name: 'Della' },
    inventory: {
      capacity: 12,
      slots: Array.from({ length: 12 }, () => ({ itemId: '', count: 0 })),
    },
  },
);
const caveAction = (name: string, id: number) =>
  caves.commands!.find((c) => c.name === 'dungeons:' + name)!.fn(caveAPI, { targetId: id }, delver);
for (const level of [3, 12, 30, 30]) {
  const x = 4900 - level;
  const door = api.spawn(
    'dungeons:entrance',
    { x, y: 4900 },
    { 'dungeons:cave': { name: 'Test cave', level } },
  );
  api.travel(delver, 'overworld', x, 4900);
  caveAction('enter', door);
  const realm = api.get(delver)!.world!;
  for (let i = 0; i < 50; i++) {
    caves.systems![0].fn(caveAPI, 0.1);
    bus.flush();
  }
  const boss = api
    .query('monster')
    .find((e) => e.world === realm && (e.components.monster as MonsterComponent).boss)!;
  const chest = api.query('dungeons:hoard').find((e) => e.world === realm)!;
  assert.ok(boss && chest);
  api.travel(delver, realm, chest.x, chest.y);
  caveAction('open', chest.id);
  assert.equal(
    (api.get(delver)!.components['dungeons:status'] as { looted: boolean }).looted,
    false,
  );
  api.update(delver, {
    stats: { level, hp: 500, maxHp: 500, atk: 15 + 3 * (level - 1), def: 5 + 2 * (level - 1) },
  });
  let hits = 0;
  while (api.get(boss.id) && hits < 100) {
    applyAttack(caveAPI, delver, boss.id, { range: 3 });
    hits++;
  }
  assert.ok(!api.get(boss.id));
  bus.flush();
  console.log('Guardian at cave level', level, 'fell in', hits, 'basic hits in a stationary test');
  caveAction('open', chest.id);
  const pack = JSON.stringify(api.get(delver)!.components.inventory);
  caveAction('open', chest.id);
  assert.equal(JSON.stringify(api.get(delver)!.components.inventory), pack);
  assert.equal(pack.includes('dungeons:seal'), level >= 12);
  caveAction('leave', door);
  for (let i = 0; i < 620; i++) caves.systems![0].fn(caveAPI, 0.1);
  bus.flush();
}
console.log(
  'Cave population, sealed hoards, rewards and repeat clears at levels 3, 12 and 30 passed',
);

for (let i = 0; i < 3000; i++) omens.systems![0].fn(caveAPI, 0.1);
bus.flush();
const omen = api
  .query('monster')
  .find((e) => (e.components.monster as MonsterComponent).boss && e.world === 'overworld')!;
assert.equal((omen.components.stats as { level: number }).level, 30);
api.travel(delver, 'overworld', omen.x, omen.y);
applyAttack(caveAPI, delver, omen.id, { power: 100 });
bus.flush();
assert.equal((api.get(delver)!.components['omens:alert'] as { state: string }).state, 'slain');
console.log('Capped omen and contributor reward passed');

import trades, { ITEMS as supplies } from '../features/professions/index.ts';
const supplyAPI = createWorldApi({
  world,
  bus,
  items: new Map(supplies.map((i) => [i.id, i])),
  recipes: new Map(),
  log: () => {},
});
const vein = api.spawn(
  'professions:node',
  { x: 5001, y: 5000 },
  { 'professions:node': { resource: 'copper', charges: 1, regrowIn: 0 } },
);
const workers = [0, 1].map(() =>
  api.spawn(
    'player',
    { x: 5000, y: 5000 },
    {
      player: true,
      inventory: {
        capacity: 2,
        slots: [
          { itemId: 'professions:pickaxe', count: 1 },
          { itemId: '', count: 0 },
        ],
      },
    },
  ),
);
for (const worker of workers) trades.commands![0].fn(supplyAPI, { targetId: vein }, worker);
for (let i = 0; i < 31; i++) trades.systems![0].fn(supplyAPI, 0.1);
assert.equal(
  workers.filter((id) => JSON.stringify(api.get(id)!.components.inventory).includes('copper_ore'))
    .length,
  1,
);
for (const worker of workers) assert.ok(!api.get(worker)!.components['professions:work']);
console.log('Contested gathering awarded the final charge exactly once');

import stalls, { KIND as stallKind, type Stall } from '../features/stalls/index.ts';
import character from '../features/character/index.ts';
import bounties, { KIND as boardKind, type Board } from '../features/bounties/index.ts';
import type { CharacterComponent } from '../features/character/index.ts';
bus.flush();
for (const event of ['character:grant', 'character:charge'])
  bus.on(event, (p) => character.events![event](supplyAPI, p));
const plaza = { x: 5000, y: 5000 };
const buyer = api.spawn('player', plaza, {
  player: true,
  character: { name: 'Piper', gold: 15, xp: 0, equipment: {}, log: [] },
  stats: { hp: 100, maxHp: 100, level: 1, atk: 15, def: 5 },
  inventory: { capacity: 1, slots: [{ itemId: 'professions:pickaxe', count: 1 }] },
});
const cash = () => (api.get(buyer)!.components.character as CharacterComponent).gold;
const plank = 'professions:pine_plank';
const stallId = api.spawn(stallKind, plaza, {
  [stallKind]: {
    owner: 'Hazel',
    goods: [{ itemId: plank, price: 4, count: 3 }],
    till: 0,
    since: 0,
  },
});
const till = () => (api.get(stallId)!.components[stallKind] as Stall).till;
function purchase(price: number) {
  stalls
    .commands!.find((c) => c.name === 'stalls:buy')!
    .fn(supplyAPI, { stallId, index: 0, itemId: plank, price, count: 2 }, buyer);
}
purchase(4);
bus.flush();
assert.equal(cash(), 15);
assert.equal(till(), 0);
api.update(buyer, { inventory: { capacity: 1, slots: [{ itemId: '', count: 0 }] } });
purchase(1);
bus.flush();
assert.equal(cash(), 15);
purchase(4);
bus.flush();
assert.equal(cash(), 7);
assert.equal(till(), 8);
const boardId = api.spawn(boardKind, plaza, { [boardKind]: { seq: 0, posts: [] } });
for (let i = 0; i < 40; i++) bounties.systems![0].fn(supplyAPI, 0.1);
const board = () => api.get(boardId)!.components[boardKind] as Board;
assert.ok(
  board().posts.some((p) =>
    ['professions:ironwood_plank', 'professions:mithril_bar', 'professions:iron_bar'].includes(
      p.itemId,
    ),
  ),
);
bounties
  .commands!.find((c) => c.name === 'bounties:post')!
  .fn(supplyAPI, { itemId: plank, each: 3, want: 2 }, buyer);
bus.flush();
assert.equal(cash(), 1);
const bounty = board().posts.find((p) => p.by === 'Piper')!;
for (let i = 0; i < 2; i++)
  bounties
    .commands!.find((c) => c.name === 'bounties:withdraw')!
    .fn(supplyAPI, { id: bounty.id }, buyer);
bus.flush();
assert.equal(cash(), 7);
console.log('Full packs, price changes, sales, skilled orders and canceled escrow passed');

import party, { type Roster } from '../features/party/index.ts';
import graves, { CRUMBLE_MS, type GraveComponent } from '../features/graves/index.ts';
const leader = api.spawn('player', plaza, {
  player: true,
  character: { name: 'Hazel' },
  quests: { active: [{ title: 'Salt Ledger' }] },
});
function group(action: string, id: number, args: unknown) {
  party.commands!.find((c) => c.name === 'party:' + action)!.fn(supplyAPI, args, id);
  for (let i = 0; i < 5; i++) party.systems![0].fn(supplyAPI, 0.1);
}
group('invite', leader, { targetId: buyer });
group('respond', buyer, { accept: true });
group('rally', leader, { mode: 'quest' });
group('rally', buyer, { mode: 'clear' });
assert.equal(
  (api.get(buyer)!.components['party:roster'] as Roster).party?.rally?.objective,
  'Salt Ledger',
);
let assists = 0;
bus.on('bestiary:slain', (p) => {
  if ((p as { assist: boolean }).assist) assists++;
});
function share(dx: number, where = 'overworld') {
  api.travel(buyer, where, 5000 + dx, 5000);
  party.events!['bestiary:slain'](supplyAPI, {
    killerId: leader,
    xp: 10,
    species: 'hen',
    ...plaza,
  });
  bus.flush();
}
share(31);
share(1, 'water');
assert.equal(assists, 0);
share(30);
assert.equal(assists, 1);
assert.equal((api.get(buyer)!.components.character as CharacterComponent).xp, 6);
api.travel(buyer, 'overworld', 5000, 5000);
const burial = (realm: string) =>
  graves.events!['combat:killed'](supplyAPI, {
    victimId: buyer,
    kind: 'player',
    ...plaza,
    world: realm,
  });
const graveList = () => api.query('graves:grave');
const regain = (id: number, graveId: number) =>
  graves.commands![0].fn(supplyAPI, { targetId: graveId }, id);
const packOf = () => JSON.stringify(api.get(buyer)!.components.inventory);
const originalPack = packOf();
burial('dungeon:5000,5000/0');
assert.equal(graveList().length, 0);
assert.equal(packOf(), originalPack);
burial('overworld');
assert.equal(graveList().length, 1);
const tomb = graveList()[0];
assert.ok(!packOf().includes(plank));
supplyAPI.give(buyer, 'professions:pickaxe', 1);
regain(buyer, tomb.id);
assert.ok(api.get(tomb.id));
api.update(buyer, { inventory: { capacity: 1, slots: [{ itemId: '', count: 0 }] } });
regain(buyer, tomb.id);
regain(buyer, tomb.id);
assert.equal(packOf(), originalPack);
burial('overworld');
const old = graveList()[0];
api.update(old.id, {
  'graves:grave': {
    ...(old.components['graves:grave'] as GraveComponent),
    at: Date.now() - CRUMBLE_MS,
  },
});
regain(buyer, old.id);
assert.ok(!api.get(old.id));
assert.ok(!packOf().includes(plank));
const door = api.spawn('dungeons:entrance', plaza, {
  'dungeons:cave': { name: 'Test', level: 15 },
});
function goIn(id: number) {
  caves.commands!.find((c) => c.name === 'dungeons:enter')!.fn(caveAPI, { targetId: door }, id);
}
goIn(buyer);
const firstCopy = api.get(buyer)!.world!;
caves.events!['combat:killed'](caveAPI, { victimId: buyer, kind: 'player', world: firstCopy });
assert.ok(!api.get(buyer)!.components['dungeons:status']);
api.despawn(buyer);
for (let i = 0; i < 310; i++) caves.systems![0].fn(caveAPI, 0.1);
const back = api.spawn('player', plaza, { player: true, character: { name: 'Piper' } });
goIn(back);
assert.equal(api.get(back)!.world, firstCopy);
console.log('Party rally, XP radius, world isolation, grave limits and cave recovery passed');

import titles, { type Progress } from '../features/titles/index.ts';
api.update(back, { 'titles:progress': { earned: ['titles:seasoned'], counts: { level: 30 } } });
const track = (id: string | null) =>
  titles.commands!.find((c) => c.name === 'titles:track')!.fn(api, { id }, back);
const project = () => api.get(back)!.components['titles:progress'] as Progress;
track('titles:fieldguide');
track('bogus');
for (const sp of ['hen', 'hen', 'wolf'])
  titles.events!['bestiary:slain'](api, { killerId: back, species: sp, speciesName: sp });
titles.events!['bestiary:slain'](api, { killerId: back, species: 'ram', assist: true });
assert.equal(project().counts.species, 2);
assert.equal(project().tracked, 'titles:fieldguide');
assert.ok(project().earned.includes('titles:seasoned'));
const welcome = { entityId: back, name: 'Piper', created: false };
titles.events!['player:enter'](api, welcome);
bus.flush();
assert.ok(messages.some((m) => m?.includes('2/12 · Defeat 12')));
for (const level of [3, 12, 30, 30])
  titles.events!['dungeons:claimed'](api, { entityId: back, level });
assert.equal(project().counts.hoards, 3);
assert.equal(project().earned.filter((t) => t === 'titles:vault').length, 1);
track(null);
assert.equal(project().tracked, undefined);
stalls.events!['player:enter'](api, { ...welcome, name: 'Hazel', entityId: leader });
bus.flush();
assert.ok(messages.some((m) => m?.includes('8g to collect')));
console.log(
  'Old title data, unique species, hoard milestones, projects and return reminders passed',
);
