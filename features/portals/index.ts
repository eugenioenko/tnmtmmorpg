import {
  definePlugin,
  OVERWORLD,
  THEMED_WORLD_IDS,
  WORLD_CENTER_X,
  WORLD_CENTER_Y,
  resolveWorld,
  type WorldAPI,
} from '@game/shared';

/**
 * Portals: four pads at the exact centre of the overworld, one per themed
 * world, and a return pad at the centre of each of those.
 *
 * The whole feature is two ideas. `world.travel()` moves an entity between
 * worlds — core owns that, because worlds are physics. Everything here is
 * content: where the pads are, what they look like, and which way they point.
 *
 * Pads are spawned once and then persist like any other entity, so the
 * bootstrap is claimed with getSet rather than re-run every boot.
 */

/** Component carried by every pad: where it sends you. */
interface PortalComponent {
  toWorld: string;
  toX: number;
  toY: number;
}

function isPortal(value: unknown): value is PortalComponent {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Record<string, unknown>;
  return typeof p.toWorld === 'string' && typeof p.toX === 'number' && typeof p.toY === 'number';
}

/**
 * Pads sit in a ring one tile out from the centre, so the centre tile itself
 * stays walkable and you can stand between them without being teleported.
 */
const PAD_OFFSETS: readonly { x: number; y: number }[] = [
  { x: -3, y: 0 },
  { x: 3, y: 0 },
  { x: 0, y: -3 },
  { x: 0, y: 3 },
];
const PAD_COLORS = [0xffa15b, 0x68bfff, 0xd8ecff, 0x8edb71] as const;

/** Where you land in a themed world: its own centre, beside the return pad. */
const ARRIVAL_X = WORLD_CENTER_X;
const ARRIVAL_Y = WORLD_CENTER_Y + 1;

function placePads(world: WorldAPI): void {
  THEMED_WORLD_IDS.forEach((target, index) => {
    const spec = resolveWorld(target);
    if (!spec) return;
    const offset = PAD_OFFSETS[index];

    // Outbound pad, in the overworld.
    world.spawn(
      'portals:pad',
      { x: WORLD_CENTER_X + offset.x, y: WORLD_CENTER_Y + offset.y },
      {
        portal: { toWorld: target, toX: ARRIVAL_X, toY: ARRIVAL_Y },
        appearance: { frame: 'objects/portal-base', scale: 2, marker: PAD_COLORS[index] },
        label: spec.name.replace(/^The /, ''),
      },
      OVERWORLD,
    );

    // Return pad, at the centre of the themed world. Without this you can get
    // there and not back, which is a trap rather than a destination.
    world.spawn(
      'portals:return',
      { x: WORLD_CENTER_X, y: WORLD_CENTER_Y },
      {
        portal: { toWorld: OVERWORLD, toX: WORLD_CENTER_X, toY: WORLD_CENTER_Y },
        label: 'Home',
        appearance: { frame: 'objects/portal-base', scale: 2, marker: 0xffdd8b },
      },
      target,
    );
  });
  world.log(`placed ${THEMED_WORLD_IDS.length} portal pads at the centre of the overworld`);
}

// The server reuses one API per feature. Skip SQLite entirely on subsequent ticks.
const checked = new WeakSet<WorldAPI>();

export default definePlugin({
  id: 'portals',
  entityKinds: ['portals:pad', 'portals:return'],
  items: [],
  recipes: [],

  systems: [
    {
      name: 'portals:bootstrap',
      fn: (world) => {
        if (checked.has(world)) return;
        if (world.getSet('portals:visible-v2') !== undefined) {
          checked.add(world);
          return;
        }
        // Upgrade existing worlds as well: remove only pads owned by this feature.
        for (const pad of world.query('portal')) {
          if (pad.kind === 'portals:pad' || pad.kind === 'portals:return') world.despawn(pad.id);
        }
        placePads(world);
        world.getSet('portals:visible-v2', '1');
        checked.add(world);
      },
    },
  ],

  events: {},

  commands: [
    {
      /**
       * Step onto a pad and send this to use it. A command rather than a
       * system: teleporting someone because they walked past would make the
       * centre of the map impossible to cross.
       */
      name: 'portals:use',
      fn: (world, _args, entityId) => {
        const self = world.get(entityId);
        if (!self) return;

        // The pad has to be the tile you are standing on, or adjacent.
        const pads = world
          .queryNear(self.x, self.y, 1, self.world)
          .filter((e) => e.kind === 'portals:pad' || e.kind === 'portals:return');
        const pad = pads[0];
        // Silent: Space is bound by several features at once, so "nothing
        // of mine here" is the normal case, not a problem worth logging.
        if (!pad) return;
        const portal = pad.components.portal;
        if (!isPortal(portal)) return;

        world.tile(portal.toX, portal.toY, portal.toWorld);
        if (world.travel(entityId, portal.toWorld, portal.toX, portal.toY)) {
          world.log(`entity ${entityId} travelled to ${portal.toWorld}`);
        }
      },
    },
  ],
});
