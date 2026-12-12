import { useEffect, useRef } from 'react';
import { defineClient, TILE_SIZE, type ClientAPI } from '@game/shared';
import { LOOT, type MonsterComponent } from './index.ts';

/** Draw only during a wind-up. Use tile edges and a countdown even with sound muted. */
function Warnings({ client }: { client: ClientAPI }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let frame = 0;
    let active: { id: number; warning: NonNullable<MonsterComponent['warning']> }[] = [];
    const paint = () => {
      frame = 0;
      if (canvas.width !== canvas.clientWidth) canvas.width = canvas.clientWidth;
      if (canvas.height !== canvas.clientHeight) canvas.height = canvas.clientHeight;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const { id, warning } of active) {
        const at = client.screenOf(id);
        if (!at) continue;
        ctx.fillStyle = warning.left < 5 ? '#ff53296b' : '#ff8d383f';
        ctx.strokeStyle = '#ffcf75';
        ctx.lineWidth = 2;
        for (const tile of warning.tiles) {
          const p = client.tileToScreen(tile.x, tile.y);
          ctx.fillRect(p.x, p.y, TILE_SIZE, TILE_SIZE);
          ctx.strokeRect(p.x + 2, p.y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
        ctx.fillStyle = '#27150f';
        ctx.fillRect(at.x - 37, at.y - 79, 74, 23);
        ctx.font = 'bold 13px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffdf9a';
        ctx.fillText('! ' + warning.label, at.x, at.y - 64);
        ctx.fillRect(at.x - 36, at.y - 60, 72 * warning.left / warning.duration, 3);
      }
      if (active.length) frame = requestAnimationFrame(paint);
    };
    const off = client.subscribe(() => {
      active = [];
      for (const e of client.entities()) {
        const warning = (e.components.monster as MonsterComponent | undefined)?.warning;
        if (warning) active.push({ id: e.id, warning });
      }
      if (active.length && !frame) frame = requestAnimationFrame(paint);
    });
    return () => { off(); cancelAnimationFrame(frame); };
  }, [client]);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
}

export default defineClient({
  items: LOOT,
  sprites: { 'bestiary:monster': '🐺' },
  overlay: { 'bestiary:warnings': Warnings },
});
