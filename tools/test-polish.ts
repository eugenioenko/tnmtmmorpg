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
console.log('Town errands, conversation pause, shelter and return passed');
