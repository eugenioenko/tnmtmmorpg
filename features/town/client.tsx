import { useEffect, useReducer, useRef } from 'react';
import { defineClient, type ClientAPI, type EntityState } from '@game/shared';
import './town.css';
import type { QuestEntry, QuestLog } from './index.ts';

function usePlayer(client: ClientAPI): EntityState | undefined {
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => client.subscribe(force), [client]);
  return client.localPlayer();
}

function quests(e: EntityState | undefined): QuestLog {
  const q = e?.components.quests as Partial<QuestLog> | undefined;
  return { active: Array.isArray(q?.active) ? q.active : [], done: Array.isArray(q?.done) ? q.done : [] };
}

/** Bring-quests count what is in the pack right now, not a stored number. */
function progress(e: EntityState | undefined, entry: QuestEntry): number {
  const item = entry.item;
  if (!item) return entry.progress;
  const inv = e?.components.inventory as { slots?: { itemId: string; count: number }[] } | undefined;
  const have = (inv?.slots ?? []).reduce((n, s) => (s.itemId === item ? n + s.count : n), 0);
  return have > entry.goal ? entry.goal : have;
}

function directions(client: ClientAPI, me: EntityState | undefined, name: string): string {
  if (!me || (me.world ?? 'overworld') !== 'overworld') return me?.world?.startsWith('dungeon:') ? 'Take the ladder back to the overworld.' : 'Return to the village.';
  const npc = Array.from(client.entities()).find((e) => e.components.resident && e.components.name === name);
  if (!npc) return 'Ask a villager in the square for directions.';
  const dx = npc.x - me.x, dy = npc.y - me.y;
  const ns = dy < -1 ? 'north' : dy > 1 ? 'south' : '';
  const ew = dx < -1 ? 'west' : dx > 1 ? 'east' : '';
  const where = npc.components['town:place'];
  return [ns || ew ? ns + ew : 'within reach', typeof where === 'string' ? where : ''].filter(Boolean).join(' · ');
}

function hint(client: ClientAPI, me: EntityState | undefined, q: QuestEntry): string {
  if (progress(me, q) >= q.goal || q.talk) return directions(client, me, q.turnIn);
  if (q.clue) return q.clue;
  if (q.id === 'hens') return 'Follow the south road past the crops into open country.';
  if (q.id === 'wolves') return 'Look farther from the square, beyond the first fields.';
  return '';
}

function Tracker({ client }: { client: ClientAPI }) {
  const me = usePlayer(client);
  const log = quests(me);
  const q = log.active[0];
  const first = !q && !log.done.length && me;
  if (!q && !first) return null;
  const p = q ? progress(me, q) : 0;
  const done = !!q && p >= q.goal;
  const talking = done && (me?.components.dialog as { name?: string } | undefined)?.name === q.turnIn;
  const clue = first ? directions(client, me, 'Elder Aldous') : hint(client, me, q);
  return (
    <div className="tracker interactive" onClick={() => client.toggleWindow('town:journal', true)}>
      <div className="t-head">Journal · J {log.active.length > 1 && ` · +${log.active.length - 1} more`}</div>
      <div className="t-quest">
        <div className={`t-title${done ? ' done' : ''}`}>{first ? 'Meet Elder Aldous' : q.title}</div>
        {!first && <div className="t-obj">
          {talking ? 'Choose Complete' : done ? `Report to ${q.turnIn}` : `${q.objective}${q.goal > 1 ? ` · ${p}/${q.goal}` : ''}`}
        </div>}
        {clue && !talking && <div className="town-clue">{clue}</div>}
      </div>
    </div>
  );
}

function Journal({ client }: { client: ClientAPI }) {
  const me = usePlayer(client);
  const log = quests(me);
  return (
    <div style={{ width: 320 }}>
      <div className="section-title">Active</div>
      {log.active.length === 0 && (
        <div className="muted">No quests. Speak with the villagers — look for golden dots on the map.</div>
      )}
      {log.active.map((q) => {
        const p = progress(me, q);
        const done = p >= q.goal;
        return (
          <div key={q.id} className={`quest${done ? ' done' : ''}`}>
            <div className="q-title">{q.title}</div>
            {q !== log.active[0] && <button className="town-track" onClick={() => client.sendIntent({ t: 'intent', kind: 'town:pin', quest: q.id })}>Track this quest</button>}
            <div className="q-progress">
              {q.objective}
              {q.goal > 1 ? ` — ${p}/${q.goal}` : done ? ' — done' : ''}
            </div>
            <div className="q-desc">{done ? `Report to ${q.turnIn}.` : q.talk ? '' : `Report to ${q.turnIn} when finished.`} {hint(client, me, q)}</div>
          </div>
        );
      })}
      <div className="section-title">Completed · {log.done.length}</div>
      <div className="hint">{log.done.includes('shelves') ? 'The Salt Ledger · Grain stores secured.'
        : log.done.includes('tide') ? 'The Salt Ledger · Speak to Aldous about the shelves.'
        : log.done.includes('brine') ? 'The Salt Ledger · Check with Morwen about the crossing.'
        : log.done.includes('welcome') ? 'Ask Odo about his spoiled grain or see Brannoc for work.'
        : 'Speak to Aldous in the village.'}</div>
    </div>
  );
}

/** Says so once when a bring-quest's items are all in the pack. */
function QuestWatcher({ client }: { client: ClientAPI }) {
  useEffect(() => {
    const ready = new Set<string>();
    return client.subscribe(() => {
      const me = client.localPlayer();
      for (const q of quests(me).active) {
        if (!q.item) continue;
        const done = progress(me, q) >= q.goal;
        if (done && !ready.has(q.id)) {
          ready.add(q.id);
          client.notify(`${q.title}: you have everything. Return to ${q.turnIn}.`, 'quest');
        } else if (!done) ready.delete(q.id);
      }
    });
  }, [client]);
  return null;
}

/** A drowsy zZ over residents who have gone to bed. */
function Snores({ client }: { client: ClientAPI }) {
  usePlayer(client);
  const nodes = useRef(new Map<number, HTMLDivElement>());
  useEffect(() => {
    let frame = 0;
    const place = (): void => {
      for (const [id, el] of nodes.current) {
        const p = client.screenOf(id);
        el.style.visibility = p ? 'visible' : 'hidden';
        if (p) el.style.transform = `translate(${(p.x | 0) + 8}px, ${(p.y | 0) - 50}px)`;
      }
      frame = requestAnimationFrame(place);
    };
    frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [client]);
  const sleepers: number[] = [];
  for (const e of client.entities()) if (e.components['town:asleep'] === true) sleepers.push(e.id);
  return (
    <div className="town-snores">
      {sleepers.map((id) => (
        <div
          key={id}
          className="town-snore"
          ref={(el) => {
            if (el) nodes.current.set(id, el);
            else nodes.current.delete(id);
          }}
        >
          z<span>Z</span>
        </div>
      ))}
    </div>
  );
}

export default defineClient({
  overlay: { 'town:snores': Snores },
  interactions: {
    npc: { intent: 'town:chat', label: 'Talk to' },
  },
  hud: { 'town:tracker': Tracker, 'town:watcher': QuestWatcher },
  windows: {
    'town:journal': { title: 'Journal', icon: '📜', hotkey: 'KeyJ', order: 20, component: Journal },
  },
});
