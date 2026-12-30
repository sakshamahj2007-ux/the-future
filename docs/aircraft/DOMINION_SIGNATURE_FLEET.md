# Dominion Signature Aircraft Registry

These are the signature craft assigned to the Dominion's senior command, elite aces and specialist antagonists. A signature craft is a character asset: it should be recognisable by silhouette, sound, movement, paint and tactical behaviour, not merely a colour swap.

| Character | Callsign | Signature craft | Operational identity |
|---|---|---|---|
| Admiral Kael Draven | THE ARCHON | DREAD SOVEREIGN | Command strikecraft and airborne command node |
| Seren Valk | WIDOW | VEIL EMPRESS | Stealth command interceptor and electronic deception |
| Torvan Kreel | WARLORD | IRON TYRANT | Siege gunship and area denial |
| Silas Veyr | REAPER | REAPER-IX | High-mobility ace interceptor |
| Vexa Rhyne | NIGHTJAR | NIGHTJAR | Low-observable infiltration fighter |
| Helena Frost | ICEVEIL | FROST LANCE | All-weather defensive interceptor |
| Lucan Threx | CROW | CROW VECTOR | Formation-control fighter |
| Ilyra Kade | VESPER | VESPER WING | Squadron command interceptor |
| Cira Dorne | REDSHIFT | REDLINE PROTOTYPE | Unstable experimental strike fighter |
| Varek Sile | MONOLITH | MONOLITH CARRIER | Mobile fleet command ship; not a dogfighter |
| Oryn Vale | ASHEN | ASHEN GHOST | AEGIS-derived counter-doctrine interceptor |
| Soren Black | BLACKGLASS | BLACKGLASS EYE | Stealth reconnaissance and signal aircraft |
| Dax Corvin | IRONSAINT | IRONSAINT TESTBED | Modular experimental weapons demonstrator |

## Gameplay implementation status

- The roster and craft specifications are now data-driven in src/systems/enemy_leader_aircraft.js.
- Character dossiers in src/systems/characters.js now reference their signature craft.
- Silas Veyr's REAPER-IX is connected to the live named-ace encounter and its palette, health, speed and firing cadence are read from the registry.
- Kael Draven's DREAD SOVEREIGN spawns during Mission 2 with its own command-strikecraft silhouette and heavy movement profile. Its command shield protects the capital airship's weakpoints until the player destroys the DREAD SOVEREIGN.
- Seren Valk's VEIL EMPRESS now spawns during Mission 3 with a distinct stealth-interceptor silhouette. Its timed electronic-warfare pulses break missile lock and project two short-lived holographic false contacts. Those decoys can be locked and consume guided missiles, but they do not count as campaign kills; destroying Seren removes the disruption threat.
- Torvan Kreel's IRON TYRANT now joins the Mission 2 capital-airship engagement as a broad, armoured siege gunship with underslung cannon pods. It launches a three-shot heavy area-denial volley at staggered lateral offsets on a cooldown; breaking laterally is the intended counterplay. Destroying the gunship silences its siege batteries.
- Vexa Rhyne's NIGHTJAR now appears in Mission 3 after VEIL EMPRESS is defeated. Its low-observable flying-wing silhouette uses timed optical cloaking to break target locks, repositions across the player's flank, then launches a three-shot ambush burst. The craft cannot be missile-locked while cloaked; the visible recovery window is the counterattack opportunity.
- Lucan Threx's CROW VECTOR now appears in Mission 1 after REAPER-IX is defeated. Its split-tail formation fighter tracks the player's lateral movement and launches a three-lane pincer volley aimed at the player's recent movement trend. Reversing direction during its telegraph breaks the lead solution. Mission 1 now requires six hostile takedowns to accommodate this extra ace encounter.
- Helena Frost's FROST LANCE now appears in Mission 3 after NIGHTJAR is defeated. Its angular high-wing interceptor deploys a rotating three-plate AEGIS screen on a repeating cycle. The active screen absorbs cannon hits and deflects guided missiles; wait for the screen to fade before committing weapons. The screen's downtime is the counterattack window.
- Ilyra Kade's VESPER WING now joins the Mission 2 carrier battle after IRON TYRANT is destroyed. Its twin-tail command interceptor periodically activates a formation link that shields nearby Dominion craft from cannon and missile hits. Destroy Ilyra or wait for the link pulse to expire to expose those escorts; the shield state clears cleanly when the pulse ends.
- Cira Dorne's REDLINE PROTOTYPE now appears in Mission 2 after VESPER WING is defeated. Its exposed modular engine spine, asymmetric cooling fins and hot engine nacelles signal its experimental power system. Cira enters a short overdrive, accelerates sharply and fires rapid three-lane bursts. The overdrive is followed by a visible thermal-recovery window; cannon damage is amplified while the prototype cools. Evade the burst, then punish the heat-stressed aircraft.
- The other signature craft are assigned and specified, but are not yet individually spawned as fully modelled encounters. Their unique systems remain future implementation work; descriptions above are design targets, not claims of completed gameplay.

## Visual production rules

1. Keep a distinct silhouette at long range before the player can read paint or insignia.
2. Give each craft a unique engine note, contrail, weapon signature and defeat effect when audio/FX production begins.
3. Make tactical behaviour match the leader's personality and role.
4. Build readable weaknesses and counterplay; signature craft must not simply have inflated health.
5. Carrier and command ships remain capital assets, not implausibly agile fighter aircraft.
