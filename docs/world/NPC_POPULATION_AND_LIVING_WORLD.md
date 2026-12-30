# AEGIS: EDGE OF THE FRONTIER
## NPC Population and Living-World Design

Status: implementation-ready design specification. This document describes NPC content and systems to build; it does not claim that the full population, AI routines, dialogue or schedules are already implemented.

## Yes: the world needs a substantial NPC population

AEGIS should not feel as if only the named heroes exist. The named cast drives the main story, while a much larger population makes the flagship, regional bases, settlements, carriers and battlefields feel inhabited.

NPCs are divided into four layers so the game can support a large population without requiring every person to have a bespoke cinematic storyline.

### Layer 1 — Named story NPCs
These are recurring people with names, personal motives, relationships and dialogue. They can receive individual story arcs and remember major decisions.

Examples:
- AEGIS deck chief: Chief Mara Venn, coordinates launch and recovery crews.
- Hangar controller: Ishan Rell, handles aircraft readiness and damage reports.
- Flight technician: Tessa Ward, maintains the player's selected aircraft.
- Medical officer: Dr. Nalin Saye, coordinates treatment and casualty recovery.
- Intelligence archivist: Rhea Dast, manages intercepted signals and mission evidence.
- Supply officer: Bram Holt, tracks fuel, parts and ration shortages.
- Regional liaison: Suri Ansel, connects AEGIS-PRIME to local settlements.
- Civilian representative: Edda Marr, advocates for displaced families.
- Rookie pilot: Ren Ito, trains alongside the player and can become a wingmate.
- Veteran deck pilot: Callum Vey, knows the flagship's history and old accidents.

These are proposed additions, not existing implemented game characters. Names can be revised during production.

### Layer 2 — Functional hub NPCs
These NPCs give places a purpose and provide repeatable interactions.

**AEGIS-PRIME**
- Flight deck crew: marshal aircraft, inspect landing gear, signal launch clearance.
- Mechanics: repair aircraft, move tools, inspect engines and discuss upgrades.
- Fuel and ordnance crew: service aircraft and prepare loadouts.
- Medical staff: treat injured pilots and move supplies.
- Bridge officers: track regions, report threats and coordinate sorties.
- Communications staff: receive distress calls and relay messages.
- Intelligence analysts: review evidence, identify enemy patterns and update threat boards.
- Quartermasters: manage supplies, equipment and requisitions.
- Security personnel: guard restricted areas and respond to alerts.
- Cleaners and maintenance crew: keep the flagship operational and make it feel inhabited.

**Regional facilities**
- Trainers, weather observers, radar operators, rescue crews, local engineers, logistics officers, settlement guards and civilian administrators.
- Each region should have its own accents, clothing, routines, architecture and local concerns.

### Layer 3 — Ambient population
These NPCs populate the environment and make it feel alive without each needing a large story arc.

Examples:
- Pilots walking to briefings, checking helmets or talking in pairs.
- Mechanics pushing tool carts and inspecting parked aircraft.
- Crew carrying fuel hoses, crates and replacement components.
- Medical staff moving stretchers and supply cases.
- Officers reviewing maps or speaking over radios.
- Recruits exercising, studying flight plans or practising procedures.
- Civilians waiting at evacuation points, loading transports or helping neighbours.
- Traders, couriers, caravan guards and salvage workers in frontier settlements.
- Dominion patrol crews, technicians, officers and occupation personnel.
- Helix researchers, lab technicians and security staff.
- Carrier deck crews directing aircraft during launch and recovery.

Ambient NPCs should use a limited set of high-quality animation and interaction templates, with variation in body type, face, clothing, equipment and movement.

### Layer 4 — Battlefield and mission NPCs
These NPCs make missions feel like events involving people rather than isolated targets.

- Friendly wing pilots who call out threats and react to damage.
- Rescue crews who guide survivors to extraction.
- Civilian convoy drivers and passengers.
- Ground controllers who give landing and approach instructions.
- Search-and-rescue teams who mark survivors.
- Enemy pilots who communicate, retreat, panic or regroup according to their training and morale.
- Carrier crew who respond to damage and abandon unsafe deck sections.
- Settlement defenders who hold positions and request support.
- Prisoners and evacuees whose rescue changes later dialogue and settlement population.

Combat NPC behaviour must communicate danger clearly and avoid making civilians into disposable background targets.

## Example named NPC roster

The following are proposed recurring NPCs to give the hub and regions recognisable faces.

| Name | Role | Home |
|---|---|---|
| Chief Mara Venn | Flight deck chief | AEGIS-PRIME |
| Ishan Rell | Hangar controller | AEGIS-PRIME |
| Tessa Ward | Aircraft technician | AEGIS-PRIME |
| Dr. Nalin Saye | Medical officer | AEGIS-PRIME |
| Rhea Dast | Intelligence archivist | AEGIS-PRIME |
| Bram Holt | Quartermaster | AEGIS-PRIME |
| Suri Ansel | Regional liaison | AEGIS-PRIME |
| Edda Marr | Civilian advocate | AEGIS-PRIME |
| Ren Ito | Rookie pilot | AEGIS-PRIME |
| Callum Vey | Veteran deck pilot | AEGIS-PRIME |
| Yara Sen | Canyon rescue coordinator | Ashen Canyon |
| Olek Varga | Cliffside radar operator | Ashen Canyon |
| Mina Korr | Arctic survival instructor | Frostline |
| Eirik Sol | Frostline weather observer | Frostline |
| Dev Arora | Heavy-aircraft maintenance chief | Solaris Reach |
| Samira Qel | Desert convoy coordinator | Solaris Reach |
| Niko Pell | Ocean rescue diver | Tempest Ocean |
| Lio Maren | Floating-base harbour controller | Tempest Ocean |
| Dr. Hana Voss | Orbital systems researcher | Orbital Frontier |
| Keir Dalen | Orbital traffic controller | Orbital Frontier |

These names are a starting roster and should not be treated as locked canon until their scenes and relationships are written.

## NPC behaviour and simulation rules

### Daily routines
NPCs should follow authored schedules with believable transitions:
- Shift start, briefing, assigned work, meal/rest period and shift handover.
- Pilots travel between quarters, briefing rooms, hangars and flight decks.
- Mechanics remain near their assigned aircraft or workstations.
- Medical staff move between clinic, hangar and recovery areas.
- Officers travel to command spaces when alerts or mission events occur.

Schedules should be authored by location and role, not simulated as a costly full-world life simulation.

### Contextual reactions
NPCs can react to:
- Current alert level and battle damage.
- The player's selected pilot and aircraft.
- Campaign progress and unlocked story events.
- Recent mission success, failure or civilian rescue.
- Whether the flagship is under repair or preparing for deployment.
- The player's rank and known commendations.

### Interaction depth
Use three interaction tiers:
1. Ambient barks: short lines, radio chatter and overheard conversations.
2. Context interactions: one short conversation, service action or mission update.
3. Story interactions: bespoke dialogue, relationship changes, choices and consequences.

Not every NPC needs a branching dialogue tree. Reserve deeper writing and cinematic work for named recurring NPCs.

### Relationship memory
Named NPCs may track a small set of meaningful values:
- Trust: confidence in the player's judgement.
- Respect: recognition of skill and conduct.
- Concern: worry caused by reckless choices or repeated injuries.
- Loyalty: willingness to take personal risks for the player or squad.
- Fear or hostility: primarily for antagonists and occupation personnel.

Do not turn every interaction into a visible meter. Values should mainly affect dialogue, assistance, mission availability and squad reactions.

### Population persistence
- Major story NPCs persist across the campaign.
- Ambient NPCs are spawned by location, time block and alert state.
- NPCs involved in a major event should not reappear in a contradictory state.
- Evacuated or liberated settlements can gain visible residents and services over time.
- Injuries, transfers and losses must be recorded so characters do not casually reset between missions.

## Visual and animation direction

- Build a shared human character base with modular heads, hair, body proportions, uniforms, equipment and faction accessories.
- Keep silhouettes readable at gameplay camera distance.
- Use role-specific animation sets: walking, standing conversation, radio use, carrying, repair, salute, briefing, sitting, running and emergency response.
- Avoid giving every NPC the same idle pose or identical face.
- Use more detailed models and facial animation for named characters; use optimised crowd variants for distant background characters.
- Keep NPC clothing practical for their job and environment.

## Performance and production approach

1. Create a small reusable NPC rig and animation library.
2. Add role-specific modular outfit sets for AEGIS, Dominion, Freewing and Helix.
3. Populate one flagship area first and verify crowd density and frame rate.
4. Add simple schedule and navigation logic.
5. Add contextual interactions to functional NPCs.
6. Add persistent story state only to named recurring NPCs.
7. Expand to regional hubs after the flagship population works reliably.

The game should feel populated, but NPC counts must be budgeted by platform and scene. More characters on screen are not automatically better if animation, navigation and performance quality collapse.

## Scope and truthfulness note

This is a design specification. It does not mean these proposed NPCs, routines, relationship systems, animations or regional populations are already implemented in the current playable build. Existing HQ crew interactions are an early foundation, not the completed NPC simulation.
