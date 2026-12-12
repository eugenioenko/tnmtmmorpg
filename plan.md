# Whole-game polish roadmap

**Goal** — Make a short visit, a long expedition and a return after a week away rewarding. Players should recognize danger by sight, understand the consequences of their decisions, and have several worthwhile things to do at every level. A farmer, a solo explorer and a guild should each have good reasons to come back.

## Working agreement

- Use **one branch, `polish/whole-game`, in the current checkout** for the entire roadmap. No additional worktrees or branch per phase.
- Make **one focused commit per phase or named step**. For large phases use the lettered steps below. Include the tests, relevant notes and checked box in the same commit. Keep unrelated changes and local saves out of commits.
- Work in order. Record a baseline, implement, repeat the listed playtest and fix regressions before moving on. Run `pnpm typecheck`, `pnpm lint` and `pnpm --filter @game/server test`, plus `pnpm test:village` for layout changes. Use headed `playwright-cli` for visual checks. Use a separate disposable SQLite world for fixtures and destructive tests.
- Prefer features and existing events. Explain shared client changes before editing them. Keep old saves playable. Use original or royalty-free art for new assets, and record the source, license and any attribution for third-party assets.
- Each phase ends with a playable result. Record what was actually tested, what remains uncertain and what players found frustrating. Automated runs can check behavior. Get human feedback on fun and pacing when available.

## 1. Everyday controls and readability

- [x] **1A · Baseline.** Capture the village, a profession, a hostile encounter and a returning character. Compare a small laptop viewport with a large desktop. Note the controls, overlapping labels, repeated clicks and confusing rewards.
- [x] **1B · HUD and input.** Keep quick slots and common windows close. Group secondary windows under More, preserve hotkeys, improve chat contrast and prioritize selected or nearby labels. Clarify click destinations, canceled actions and unreachable targets.

**Playtest** — Navigate by mouse and keyboard, open every window, use chat and interact in a crowd. Check 1280×720 and 1920×1080. No inaccessible actions or labels hiding the current target.

## 2. Graphics and world identity

- [x] **2A · Creature art.** Replace repeated recolors with larger original silhouettes, readable movement, contact shadows and distinct elite and guardian treatments. Preserve tile collision, feet alignment, selection and health bars. Give each portal world a recognizable local creature.
- [x] **2B · Places.** Give the inn, well, fields and workstations recognizable details. Differentiate portal destinations with terrain accents and environmental effects. Keep paths visible by day, at night and in bad weather. Establish reusable art conventions for subsequent replacements.

**Playtest** — Compare screenshots of a group encounter, a guardian and each portal world at game scale. Identify threats without names. Check clicking, overlapping sprites and occlusion near trees and doors.

## 3. Smarter inhabitants and varied encounters

- [x] **3A · Villagers.** Extend [routines](features/town/routines.ts) with purposeful multi-stop work and reactions to weather or nearby danger. Let conversations interrupt work safely, then resume. Give useful clues to residents who are away from their usual posts.
- [x] **3B · Enemies.** Expand the [bestiary](features/bestiary/index.ts) with new species and roles. Vary patrols, pursuit, warnings and retreat. Give powerful actions a visible tell and a way to avoid them. Respect village safety, terrain, leashes and simulation cost.

**Playtest** — Watch a resident change tasks, interrupt and resume. Compare different species against solo and grouped players, escape around obstacles, then return. Check that distant creatures sleep and no system is disabled.

## 4. Quests and discovery

- [x] **4A · Clarity.** Fix the repeated Brannoc directions and the three draughts shown twice in [town](features/town/index.ts). Handle full packs. Keep the tracker and journal useful when residents move or the player takes a detour. Check *Fowl Play* as one example.
- [x] **4B · Longer assignments.** Add connected, multi-stage tasks combining investigation, travel, gathering and encounters. Include a noncombat option, meaningful choices, intermediate progress and persistent checkpoints. Use existing professions and worlds. Avoid stretching timers or inflating kill counts.

**Playtest** — Follow both paths, stop midway, reconnect and finish. Verify rewards once, no lost items, no dead ends after nightfall or if someone else gets to a resource first.

## 5. Combat, advancement and late-game challenges

- [x] **5A · Combat feel.** Synchronize reactions with damage, sound and health changes. Make ability readiness, targeting, interruptions and equipment upgrades clear. Check all three paths at unlocks 5, 6, 8 and 11. Preserve visual cues with sound muted and reduced motion.
- [x] **5B · Levels 12–30.** Give later [caves](features/dungeons/index.ts) and guardians distinct decisions as difficulty rises. Vary encounter patterns and give players a reason to revisit at the cap. Compare danger, time, useful loot and duplicate drops across levels.

**Playtest** — Compare early, middle and capped characters. Clear and repeat a cave, test a failed run and join an omen. Record choices and rewards. Check that a veteran has a goal beyond earning XP.

## 6. Professions and a player economy

- [x] **6A · Making things.** Show what materials are missing, where to work, the next skill milestone and why work stopped. Connect mining and woodcutting to crafting, herbs to brewing, and fishing and farming to cooking. Make repeated batches convenient.
- [x] **6B · Earning and spending.** Clarify quantities, total prices, proceeds and inventory limits across trade, stalls and bounties. Give specialists useful ways to spend or sell surplus after skill progression slows.

**Playtest** — Gather, process and sell a batch. Have a second player buy while the seller is offline. Check both inventories and gold after reconnecting, including canceled or failed transactions.

## 7. Multiplayer, recovery and reasons to return

- [x] **7A · Shared adventures.** Clarify party objectives, shared credit, group location and guild activity. Make recovery from outdoor death and a failed cave understandable. Show what was kept, what can be reclaimed and relevant deadlines.
- [x] **7B · Repeat sessions.** Help returning players resume a chosen project, check existing collections and titles, or organize a new group outing. Surface changes since logout without forcing a daily schedule. Repeat the baseline and review all phases together.
- [x] **7C · Final performance check.** Spread village path searches across updates, remove repeated portal writes, supply the missing tab icon, then repeat the baseline and compare rain with clear weather.

**Playtest** — Use solo and party characters. Split up, reunite, reclaim a grave, reconnect and return to a saved project. At level 30 try two different activities across sessions. Check what remains engaging after the first reward.

## Playtest record

The initial local walkthrough reached Brannoc and completed *A Word with the Captain*. It exposed overlapping village labels and misleading gift text. The notes below distinguish browser play from simulations and list outstanding checks.

**1A** — In a disposable seed 42 world, created Hazel, opened Professions, reloaded, selected Hazel again and targeted a level 3 Wild Ram south of town. At 1280×720 the bar covered part of chat and the sawbench and farmhouse names ran together. The latter also occurred on desktop. The Professions window showed a lookup message on a new character. Baseline screenshots are in the local test folder `/tmp/tnmt-polish`. Typecheck, lint, server and village checks passed.

**1B** — Replayed in both viewport sizes. Opened all ten secondary windows, four primary windows, F3 and chat. The 720p chat now clears the bar. Typecheck, lint, server and village checks passed. Vite hot reload produced transient duplicate-root errors during editing, so visual checks used a fresh page load.

**2A** — Verified all 20 skins in a disposable encounter, including six reserved for 3B. Checked target rings, bars and click selection on a flying creature. The automated suite passed.

**2B** — Visited the four destinations and returned through each pad in Playwright. Reviewed the village by daylight and the themed landings under ash and snow. Automated checks passed. See 7C for the controlled rain comparison.

**3A** — Spoke to Odo on his sawbench round in Playwright. Added pnpm test:polish with a deterministic walk across the storehouse, conversation pause, forge, storm shelter and sawbench. All checks passed.

**3B** — Dodged a Briar Boar lane in Playwright during drizzle and kept full health. Tested cross-world sleep, move delays, sanctuary, retreat and an undodged strike in the simulation. All checks passed.

**4A** — Reconnected after accepting the quest, followed Brannoc’s updated directions and turned in for exactly 25 XP and 10 gold. Regression tests cover partial stacks and duplicate requests. All checks passed.

**4B** — Chose the gathering route after reconnecting mid-investigation in Playwright. Simulation covered both routes, their mutual exclusion, portal progress on re-entry, missing materials and final hand-in. Automated checks passed.

**5A** — Exercised all 12 unlock gates in the server simulation. On a level 11 Ranger, interrupted Aimed Shot and verified full Focus. Checked the gear preview against a +4 ATK change after equipping. All checks passed.

**5B** — Entered a level 30 cave with a Mystic in Playwright. Stationary simulations took 13 basic hits at level 3, 21 at 12 and 26 and 19 at 30. Verified hoard locks, repeated clears, and an omen at cap. These are mechanical checks, not human pacing data. All checks passed.

**6A** — Opened fresh trades, cut down a tree, checked the XP milestone, and queued three jobs for six planks in Playwright. A farmhouse roof captured sawbench clicks. Limited door clicks to the doorway and retested. Simultaneous miners now split a finite supply correctly. All checks passed.

**6B** — Piper bought two pine planks from offline Hazel at 4g each. After both reconnected Piper had 7g and two planks. Hazel collected 8g for 508g total, with one listed and six in her pack. Checked a Carrot Stew order. Full packs, repricing, escrow refunds and all automated checks passed.

**7A** — Hazel invited Piper, shared the pinned investigation and regrouped after Piper reconnected. Reclaimed three planks from a seeded grave in Playwright. Simulations verified 30 vs 31 tiles, cross-world isolation, full-pack retries, expiry and cave re-entry under a new entity ID. All checks passed.

**7B** — At level 30, pinned Merchant, restarted, collected offline earnings and saw progress rise from 8 to 12. H opened the fishing journal. In rain a boar defeat added the first field record. Fixed cap XP display and checked the project switch. Old saves retain existing counts. Species and deep hoards count new events only. Checks and client build passed. Vite flagged the 1.14 MB main bundle. One town update took 6 ms against the 5 ms budget, prompting 7C.

### Release review

New creatures, landmarks, portal accents and the tab icon are original artwork under the repository license. The existing [temporary atlas](packages/client/src/art/harvest-moon/README.md) remains a separate rights issue before distribution.

The browser runs used headed playwright-cli and disposable characters at selected levels. Automated encounters exercised the rest of the mechanics. A human playthrough from a fresh character through level 30, long-term pacing feedback, large guild load and dedicated muted or reduced-motion accessibility testing are still open. The roadmap checkboxes describe implementation.

**7C** — Replayed the village and professions at 720p, checked 1080p, and compared clear skies with rain. The portal test covers 200 updates across two boots with a single write. No town or portal budget warnings recurred on the final rain run. Typecheck, lint, focused ESLint, polish, server, village and production build all passed. Backed up the original database, restarted the normal server and reopened Rowan through playwright-cli. The original world ran at 10 ticks per second. One lighting update took 9.4 ms. No system was disabled and the browser reported zero errors or warnings.
