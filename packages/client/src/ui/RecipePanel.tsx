import type {
  CraftingComponent,
  CraftingJob,
  EntityState,
  InventoryComponent,
  RecipeDef,
  RecipeInput,
} from '@game/shared';
import type { Game } from '../game.ts';
import { emojiForItem } from '../emoji-atlas.ts';
import { getItemDef } from '../items.ts';
import { allRecipes } from '../recipes.ts';
import { entityName } from '../interactions.ts';
import { useSnapshots, type HudRuntime } from './runtime.ts';

/**
 * Crafting window content: the recipes of the station the player stands next
 * to (Chebyshev distance 1), each with a craft button, and progress/cancel
 * controls for the jobs at that station. Recipe definitions come from the
 * registry the server pushes on connect; job state comes from the station's
 * `crafting` component. The server re-validates inputs, adjacency and
 * ownership.
 */
export function RecipePanel({ rt }: { rt: HudRuntime }) {
  useSnapshots(rt);
  const { station, recipes, crafting, player, inventory } = collect(rt.game);
  const sendIntent = rt.sendIntent;
  const jobs = crafting ? [...crafting.activeJobs, ...crafting.queue] : [];

  if (!station) {
    const kinds = new Set(allRecipes().map((recipe) => recipe.station));
    const nearby = player
      ? rt.game
          .latestSnapshot()
          ?.entities.filter((e) => kinds.has(e.kind))
          .sort((a, b) => distance(player, a) - distance(player, b))
          .slice(0, 5)
      : [];
    return (
      <>
        <div className="muted">
          Stand beside a station to work. Press P for a guide to the village workshops.
        </div>
        {player &&
          nearby?.map((e) => (
            <div key={e.id} className="recipe">
              {entityName(e)} · {distance(player, e)} tiles{' '}
              {e.y < player.y ? 'N' : e.y > player.y ? 'S' : ''}
              {e.x < player.x ? 'W' : e.x > player.x ? 'E' : ''} ({e.x}, {e.y})
            </div>
          ))}
      </>
    );
  }
  return (
    <>
      <div className="section-title">{entityName(station)}</div>
      {recipes.length === 0 && <div className="muted">This station has no recipes.</div>}
      {recipes.map((recipe) => {
        const missing = shortages(inventory, recipe.inputs);
        const affordable = !missing.some(Boolean);
        const batch =
          affordable &&
          !shortages(inventory, [...recipe.inputs, ...recipe.inputs, ...recipe.inputs]).some(
            Boolean,
          );
        const craft = () =>
          sendIntent({
            t: 'intent',
            kind: 'craft',
            recipeId: recipe.id,
            stationEntityId: station.id,
          });
        return (
          <div key={recipe.id} className="recipe">
            <div className="recipe-head">
              <span className="recipe-name">{recipeName(recipe)}</span>
              {batch && (
                <button
                  type="button"
                  className="btn small"
                  title="Queue three crafts"
                  onClick={(event) => {
                    for (let i = 0; i < 3; i++) craft();
                    event.currentTarget.blur();
                  }}
                >
                  ×3
                </button>
              )}
              <button
                type="button"
                className="btn small"
                disabled={!affordable}
                title={affordable ? undefined : 'missing ingredients'}
                onClick={(event) => {
                  craft();
                  event.currentTarget.blur();
                }}
              >
                Craft
              </button>
            </div>
            <div className={`recipe-io${affordable ? '' : ' missing'}`}>
              {recipe.inputs.length === 0
                ? 'No ingredients'
                : recipe.inputs
                    .map((input, i) => {
                      const { emoji, text } = inputSummary(input);
                      return `${emoji} ${text} ${input.count - missing[i]}/${input.count}${missing[i] ? ` (need ${missing[i]})` : ''}`;
                    })
                    .join(', ')}{' '}
              · {(recipe.ticks / 10).toFixed(1)}s
            </div>
          </div>
        );
      })}

      {jobs.length > 0 && (
        <>
          <div className="section-title">In progress</div>
          <div className="muted">Stay online with pack space. Overflow drops on the ground.</div>
          {jobs.map((job, index) => {
            const recipe = allRecipes().find((r) => r.id === job.recipeId);
            const owned = player !== null && job.crafterEntityId === player.id;
            const queued = crafting !== null && !crafting.activeJobs.includes(job);
            const jobIndex = crafting && player ? jobIndexOf(crafting, player.id, job) : -1;
            const rawPct = ~~((job.progress / job.totalTicks) * 100 + 0.5);
            const pct = rawPct > 100 ? 100 : rawPct;
            return (
              <div key={`${index}-${job.crafterEntityId}`} className="recipe">
                <div className="recipe-head">
                  <span className="recipe-io">
                    {queued ? 'Queued: ' : ''}
                    {recipe ? recipeName(recipe) : job.recipeId}
                    {owned ? ' (yours)' : ''}
                  </span>
                  {owned && (
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={(event) => {
                        sendIntent({
                          t: 'intent',
                          kind: 'cancelCraft',
                          jobIndex,
                          stationEntityId: station.id,
                        });
                        event.currentTarget.blur();
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div className="craft-track">
                  <div className="craft-fill" style={{ width: `${queued ? 0 : pct}%` }} />
                </div>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}

interface PanelData {
  /** The station entity the player stands next to, or null. */
  station: EntityState | null;
  /** Recipes craftable at that station. */
  recipes: RecipeDef[];
  /** The station's crafting component (job state), or null. */
  crafting: CraftingComponent | null;
  /** The local player's entity, or null while disconnected. */
  player: EntityState | null;
  /** The local player's inventory (affordability checks), or null. */
  inventory: InventoryComponent | null;
}

function isCrafting(value: unknown): value is CraftingComponent {
  if (typeof value !== 'object' || value === null) return false;
  const crafting = value as Record<string, unknown>;
  return Array.isArray(crafting.activeJobs) && Array.isArray(crafting.queue);
}

function isInventory(value: unknown): value is InventoryComponent {
  if (typeof value !== 'object' || value === null) return false;
  const inv = value as Record<string, unknown>;
  return Array.isArray(inv.slots) && typeof inv.capacity === 'number';
}

/** Chebyshev distance — stations are used from an adjacent tile. */
function distance(a: EntityState, b: EntityState): number {
  const dx = a.x > b.x ? a.x - b.x : b.x - a.x;
  const dy = a.y > b.y ? a.y - b.y : b.y - a.y;
  return dx > dy ? dx : dy;
}

/** Snapshot-derived panel state: nearest station, its recipes, its jobs. */
function collect(game: Game): PanelData {
  const player = game.localPlayer();
  const inventory = isInventory(player?.components.inventory) ? player.components.inventory : null;
  const snapshot = game.latestSnapshot();
  if (!snapshot || !player) {
    return { station: null, recipes: [], crafting: null, player: player ?? null, inventory };
  }

  // Any entity whose kind is declared as some recipe's station is a station.
  const stationKinds = new Set(allRecipes().map((recipe) => recipe.station));
  let station: EntityState | null = null;
  let best = Infinity;
  for (const entity of snapshot.entities) {
    if (!stationKinds.has(entity.kind)) continue;
    const d = distance(player, entity);
    if (d <= 1 && (d < best || (d === best && (station === null || entity.id < station.id)))) {
      station = entity;
      best = d;
    }
  }
  if (!station) return { station: null, recipes: [], crafting: null, player, inventory };

  return {
    station,
    recipes: allRecipes().filter((recipe) => recipe.station === station.kind),
    crafting: isCrafting(station.components.crafting) ? station.components.crafting : null,
    player,
    inventory,
  };
}

/**
 * Missing quantities in input order, including repeated jobs.
 * Mirrors the server's matching: exact id, or any item carrying the tag.
 * Reserved slots prevent one stack from satisfying two inputs.
 */
function shortages(inventory: InventoryComponent | null, inputs: RecipeInput[]): number[] {
  if (!inventory) return inputs.map((input) => input.count);
  const reserved = new Map<number, number>(); // slot index -> count already committed
  return inputs.map((input) => {
    let need = input.count;
    for (let i = 0; i < inventory.slots.length && need > 0; i++) {
      const slot = inventory.slots[i];
      if (slot.count <= 0) continue;
      const available = slot.count - (reserved.get(i) ?? 0);
      if (available <= 0) continue;
      const matches =
        input.id !== undefined
          ? slot.itemId === input.id
          : (getItemDef(slot.itemId)?.tags.includes(input.tag ?? '') ?? false);
      if (!matches) continue;
      const take = need < available ? need : available;
      need -= take;
      reserved.set(i, (reserved.get(i) ?? 0) + take);
    }
    return need;
  });
}

/** Human-readable name of a recipe: what it produces. */
function recipeName(recipe: RecipeDef): string {
  return recipe.outputs
    .map((output) => {
      const def = getItemDef(output.id);
      return `${output.count}× ${def?.name ?? output.id}`;
    })
    .join(' + ');
}

function inputSummary(input: RecipeInput): { emoji: string; text: string } {
  if (input.id !== undefined) {
    const def = getItemDef(input.id);
    return { emoji: emojiForItem(input.id, def?.tags), text: def?.name ?? input.id };
  }
  if (input.tag !== undefined) {
    return { emoji: '', text: `any ${input.tag}` };
  }
  return { emoji: '❔', text: '???' };
}

/**
 * Index of a job among the player's OWN jobs at the station, in
 * (activeJobs, queue) order — the same rule the server uses to resolve
 * cancelCraft's jobIndex.
 */
function jobIndexOf(crafting: CraftingComponent, playerId: number, job: CraftingJob): number {
  let index = 0;
  for (const candidate of [...crafting.activeJobs, ...crafting.queue]) {
    if (candidate === job) return index;
    if (candidate.crafterEntityId === playerId) index++;
  }
  return -1;
}
