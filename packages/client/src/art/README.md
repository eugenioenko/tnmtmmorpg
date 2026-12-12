# Original creature artwork

`creatures.ts` is original pixel art drawn for this project, covered by the repository license. It has no runtime asset downloads. The older temporary terrain and character atlas has [separate provenance](harvest-moon/README.md).

Draw facing left in a 32 × 32 cell. Feet meet row 30, centered on column 16. Use four coat shades from dark to light, two accents, ivory and a dark contour. Keep expressions readable at 1.8× scale. Reserve the top for horns and boss crowns. The renderer mirrors eastward motion and places contact shadows separately.

Add a skin keyed by the monster's species. Check the two idle poses, four walking poses and a crowned variant. Preview at real size against grass and inside a dark cave. Gameplay stays on a one-tile footprint.

Village stamps in `landmarks.ts` and the stone inlays and terrain details in `renderer/tilemap.ts` are also original. The tab icon in `public/waystone.svg` is original pixel art. Stamps use a shared wood, iron and brass palette and the same foot line as creatures. All are presentation-only and work on existing saves.
