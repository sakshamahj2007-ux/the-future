// Data-driven narrative roster. Entries are story-planning data, not yet rendered character models.
export const FACTIONS = {
  AEGIS: 'AEGIS COMMAND',
  DOMINION: 'THE DOMINION',
  FREEWING: 'FREEWING ALLIANCE',
  HELIX: 'THE HELIX DIRECTORATE',
  NULL: 'THE NULL NETWORK'
};

export const CHARACTERS = [
  { id:'riven-cross', name:'Riven Cross', callsign:'ROOK', faction:FACTIONS.AEGIS, role:'Main protagonist / ace pilot', archetype:'determined leader', introduction:'Opening flight', arc:'Rookie ace becomes the pilot who must decide the Frontier’s future.', signatureCraft:'ECLIPSE / AEGIS-0', importance:'primary' },
  { id:'nyra-voss', name:'Nyra Voss', callsign:'NOVA', faction:FACTIONS.AEGIS, role:'Elite wingmate', archetype:'glamorous, bold, fiercely loyal', introduction:'First squad deployment', arc:'Learns to trust a squad after years of solo operations.', importance:'core' },
  { id:'kade-mercer', name:'Kade Mercer', callsign:'RAZOR', faction:FACTIONS.AEGIS, role:'Rival wingmate', archetype:'competitive hotshot', introduction:'Training sortie', arc:'Must choose between personal glory and protecting his squad.', importance:'core' },
  { id:'darius-kane', name:'Darius Kane', callsign:'COMMANDER', faction:FACTIONS.AEGIS, role:'Flight division commander', archetype:'mentor with secrets', introduction:'Hangar briefing', arc:'Confronts the cost of keeping the ECLIPSE programme classified.', importance:'core' },
  { id:'elara-quinn', name:'Elara Quinn', callsign:'GHOSTLINE', faction:FACTIONS.AEGIS, role:'Intelligence officer', archetype:'charming strategist', introduction:'First intercepted signal', arc:'Tracks a hidden chain of intelligence leaks.', importance:'core' },
  { id:'adrian-sol', name:'Dr. Adrian Sol', callsign:'ARCHITECT', faction:FACTIONS.AEGIS, role:'ECLIPSE programme engineer', archetype:'brilliant idealist', introduction:'Prototype reveal', arc:'Attempts to stop his research being turned into a weapon of control.', importance:'core' },
  { id:'mara-ellison', name:'Mara Ellison', callsign:'PATCH', faction:FACTIONS.AEGIS, role:'Flight medic', archetype:'compassionate realist', introduction:'First damaged-aircraft return', arc:'Challenges command decisions that treat pilots as expendable.', importance:'supporting' },
  { id:'jace-rowan', name:'Jace Rowan', callsign:'SPARK', faction:FACTIONS.AEGIS, role:'Rookie pilot', archetype:'eager optimist', introduction:'New-pilot assignment', arc:'Grows from nervous recruit into a dependable wing pilot.', importance:'supporting' },
  { id:'talia-wren', name:'Talia Wren', callsign:'KESTREL', faction:FACTIONS.AEGIS, role:'Recon pilot', archetype:'quiet observer', introduction:'Canyon reconnaissance', arc:'Finds a route to an abandoned research installation.', importance:'supporting' },
  { id:'orion-vale', name:'Orion Vale', callsign:'OLD GHOST', faction:FACTIONS.AEGIS, role:'Veteran instructor', archetype:'weathered mentor', introduction:'Flight-school flashback', arc:'Faces the truth about a mission he once abandoned.', importance:'supporting' },
  { id:'cassian-holt', name:'Cassian Holt', callsign:'ANVIL', faction:FACTIONS.AEGIS, role:'Heavy-aircraft pilot', archetype:'steady protector', introduction:'Armoured convoy mission', arc:'Becomes the squad’s dependable shield during large battles.', importance:'supporting' },
  { id:'lyra-senn', name:'Lyra Senn', callsign:'STATIC', faction:FACTIONS.AEGIS, role:'Electronic warfare specialist', archetype:'sharp technical thinker', introduction:'Radar blackout mission', arc:'Discovers a signal pattern that should not exist.', importance:'supporting' },
  { id:'elias-thorne', name:'Elias Thorne', callsign:'ARCHIVE', faction:FACTIONS.AEGIS, role:'Historian / analyst', archetype:'curious scholar', introduction:'Meridian investigation', arc:'Reconstructs the erased history of the energy lattice.', importance:'supporting' },
  { id:'finn-calder', name:'Finn Calder', callsign:'SPANNER', faction:FACTIONS.AEGIS, role:'Aircraft mechanic', archetype:'witty fixer', introduction:'Hangar hub', arc:'Keeps the squadron flying and uncovers a tampered component.', importance:'supporting' },
  { id:'asha-vey', name:'Asha Vey', callsign:'LUMEN', faction:FACTIONS.AEGIS, role:'Medical researcher', archetype:'empathetic scientist', introduction:'Recovery facility', arc:'Studies dangerous effects of Meridian exposure.', importance:'supporting' },
  { id:'gideon-rusk', name:'Gideon Rusk', callsign:'VETERAN', faction:FACTIONS.AEGIS, role:'Retired ace', archetype:'disciplined legend', introduction:'Optional veteran side mission', arc:'Returns to teach a manoeuvre that once saved his wing.', importance:'supporting' },
  { id:'mira-solace', name:'Mira Solace', callsign:'ENVOY', faction:FACTIONS.AEGIS, role:'Diplomatic negotiator', archetype:'composed mediator', introduction:'Peace summit', arc:'Tries to hold a fragile coalition together.', importance:'supporting' },
  { id:'niko-ardent', name:'Niko Ardent', callsign:'TESTER', faction:FACTIONS.AEGIS, role:'Experimental test pilot', archetype:'ambitious perfectionist', introduction:'Flight-test chapter', arc:'Competes for prototype access before learning what the programme costs.', importance:'supporting' },

  { id:'kael-draven', name:'Admiral Kael Draven', callsign:'THE ARCHON', faction:FACTIONS.DOMINION, role:'Supreme Dominion commander', archetype:'charismatic authoritarian', introduction:'Early campaign transmissions', arc:'Believes controlling the Meridian lattice is the only path to stability.', importance:'primary-antagonist' },
  { id:'silas-veyr', name:'Silas Veyr', callsign:'REAPER', faction:FACTIONS.DOMINION, role:'Legendary enemy ace', archetype:'honour-bound rival', introduction:'First ace interception', arc:'Develops a personal rivalry with Riven across repeated duels.', importance:'core-antagonist' },
  { id:'seren-valk', name:'Seren Valk', callsign:'WIDOW', faction:FACTIONS.DOMINION, role:'Strategic commander', archetype:'cold sigma commander', introduction:'Coordinated ambush', arc:'Questions Draven’s strategy while pursuing her own command agenda.', importance:'core-antagonist' },
  { id:'torvan-kreel', name:'Torvan Kreel', callsign:'WARLORD', faction:FACTIONS.DOMINION, role:'Heavy assault commander', archetype:'brutal traditionalist', introduction:'Siege operation', arc:'Uses overwhelming force to crush frontier resistance.', importance:'core-antagonist' },
  { id:'zero', name:'Unknown', callsign:'THE NULL', faction:FACTIONS.NULL, role:'Unknown architect of the Null Network', archetype:'enigmatic intelligence', introduction:'Encrypted post-mission clue', arc:'Its true identity and purpose emerge over multiple acts.', importance:'primary-mystery' },
  { id:'vexa-rhyne', name:'Vexa Rhyne', callsign:'NIGHTJAR', faction:FACTIONS.DOMINION, role:'Enemy ace', archetype:'mysterious independent', introduction:'Night operation', arc:'Her loyalties remain uncertain and may shift after a pivotal encounter.', importance:'core-antagonist' },
  { id:'soren-black', name:'Soren Black', callsign:'BLACKGLASS', faction:FACTIONS.DOMINION, role:'Intelligence chief', archetype:'manipulative tactician', introduction:'Captured data archive', arc:'Trades secrets to keep himself indispensable.', importance:'supporting-antagonist' },
  { id:'dax-corvin', name:'Dax Corvin', callsign:'IRONSAINT', faction:FACTIONS.DOMINION, role:'Weapons director', archetype:'obsessive inventor', introduction:'Weapons facility', arc:'Builds countermeasures specifically designed to defeat ECLIPSE.', importance:'supporting-antagonist' },
  { id:'helena-frost', name:'Helena Frost', callsign:'ICEVEIL', faction:FACTIONS.DOMINION, role:'Field commander', archetype:'disciplined ice queen', introduction:'Frontier fortress', arc:'Respected by her pilots but increasingly opposed to needless losses.', importance:'core-antagonist' },
  { id:'lucan-threx', name:'Lucan Threx', callsign:'CROW', faction:FACTIONS.DOMINION, role:'Tactical flight leader', archetype:'patient hunter', introduction:'Second dogfight', arc:'Studies Riven’s tactics and adapts enemy formations.', importance:'supporting-antagonist' },
  { id:'ilyra-kade', name:'Ilyra Kade', callsign:'VESPER', faction:FACTIONS.DOMINION, role:'Elite interceptor pilot', archetype:'loyal wing commander', introduction:'Rival wing encounter', arc:'Loyal to her pilots more than to Dominion politics.', importance:'supporting-antagonist' },
  { id:'malrec-voss', name:'Malrec Voss', callsign:'GRAVES', faction:FACTIONS.DOMINION, role:'Prison camp commander', archetype:'cruel enforcer', introduction:'Rescue operation', arc:'Represents the Dominion’s brutal occupation system.', importance:'supporting-antagonist' },
  { id:'cira-dorne', name:'Cira Dorne', callsign:'REDSHIFT', faction:FACTIONS.DOMINION, role:'Experimental weapons pilot', archetype:'ambitious risk-taker', introduction:'Prototype weapons trial', arc:'Seeks recognition and accepts increasingly dangerous tests.', importance:'supporting-antagonist' },
  { id:'varek-sile', name:'Varek Sile', callsign:'MONOLITH', faction:FACTIONS.DOMINION, role:'Carrier captain', archetype:'stoic fleet officer', introduction:'Carrier assault', arc:'Commands the Dominion’s airborne capital ships.', importance:'supporting-antagonist' },
  { id:'oryn-vale', name:'Oryn Vale', callsign:'ASHEN', faction:FACTIONS.DOMINION, role:'Former AEGIS officer / strategist', archetype:'disillusioned defector', introduction:'Classified dossier', arc:'Knows AEGIS doctrine and the truth behind an old betrayal.', importance:'supporting-antagonist' },

  { id:'zoya-renn', name:'Zoya Renn', callsign:'WILDFIRE', faction:FACTIONS.FREEWING, role:'Resistance leader', archetype:'rebellious protector', introduction:'Settlement defence', arc:'Protects civilians while resisting both major powers.', importance:'core' },
  { id:'rylan-knox', name:'Rylan Knox', callsign:'COINFLIP', faction:FACTIONS.FREEWING, role:'Mercenary pilot', archetype:'charming opportunist', introduction:'Optional escort contract', arc:'Moves from paid contracts toward a cause he believes in.', importance:'supporting' },
  { id:'petra-solenne', name:'Petra Solenne', callsign:'WAYFARER', faction:FACTIONS.FREEWING, role:'Caravan commander', archetype:'resourceful organiser', introduction:'Supply-line mission', arc:'Maintains civilian routes through contested airspace.', importance:'supporting' },
  { id:'amari-venn', name:'Amari Venn', callsign:'SUNDOG', faction:FACTIONS.FREEWING, role:'Freewing ace', archetype:'proud independent', introduction:'Alliance negotiation', arc:'Distrusts central command but respects capable pilots.', importance:'supporting' },
  { id:'tomas-reed', name:'Tomas Reed', callsign:'SWITCH', faction:FACTIONS.FREEWING, role:'Salvage pilot', archetype:'resourceful scavenger', introduction:'Salvage side mission', arc:'Finds wreckage containing evidence of the AEGIS project.', importance:'supporting' },
  { id:'sable-marr', name:'Sable Marr', callsign:'DUSK', faction:FACTIONS.FREEWING, role:'Smuggler / information broker', archetype:'mysterious dealmaker', introduction:'Black-market contact', arc:'Controls access to hidden routes and dangerous information.', importance:'supporting' },
  { id:'ivo-renn', name:'Ivo Renn', callsign:'ANCHOR', faction:FACTIONS.FREEWING, role:'Settlement defence chief', archetype:'protective commander', introduction:'Civilian evacuation', arc:'Coordinates evacuations when the frontline collapses.', importance:'supporting' },
  { id:'nera-quill', name:'Nera Quill', callsign:'BLUEBIRD', faction:FACTIONS.FREEWING, role:'Courier pilot', archetype:'brave optimist', introduction:'Timed courier mission', arc:'Carries evidence through heavily contested skies.', importance:'supporting' },
  { id:'juno-ardent', name:'Juno Ardent', callsign:'COMET', faction:FACTIONS.FREEWING, role:'Mechanic / drone racer', archetype:'inventive spark', introduction:'Hangar social scene', arc:'Brings humour and practical ingenuity to the resistance.', importance:'supporting' },
  { id:'halden-pryce', name:'Halden Pryce', callsign:'NORTHSTAR', faction:FACTIONS.FREEWING, role:'Frontier council representative', archetype:'principled politician', introduction:'Political summit', arc:'Fights for settlement autonomy and civilian representation.', importance:'supporting' },

  { id:'maelin-voss', name:'Director Maelin Voss', callsign:'CURATOR', faction:FACTIONS.HELIX, role:'Helix director', archetype:'polished secret-keeper', introduction:'Late-game archive', arc:'Protects the organisation’s founding secret.', importance:'core-mystery' },
  { id:'sera-ilyan', name:'Dr. Sera Ilyan', callsign:'PRISM', faction:FACTIONS.HELIX, role:'Systems scientist', archetype:'idealistic researcher', introduction:'Research station', arc:'Believes the Null Network can still be contained.', importance:'supporting' },
  { id:'enoch-vale', name:'Enoch Vale', callsign:'KEYSTONE', faction:FACTIONS.HELIX, role:'Security chief', archetype:'unyielding guardian', introduction:'Facility infiltration', arc:'Erases evidence and protects Helix facilities.', importance:'supporting' },
  { id:'echo-7', name:'Echo-7', callsign:'ECHO', faction:FACTIONS.NULL, role:'Copied pilot-memory construct', archetype:'curious artificial person', introduction:'Experimental simulation', arc:'Questions whether it is a person, a memory or a tool.', importance:'core-mystery' },
  { id:'pavel-orin', name:'Dr. Pavel Orin', callsign:'CIPHER', faction:FACTIONS.HELIX, role:'Former lattice researcher', archetype:'guilt-ridden whistleblower', introduction:'Optional investigation', arc:'Hides the earliest test results and seeks a chance to reveal them.', importance:'supporting' }
];

export function getCharacter(id) {
  return CHARACTERS.find(character => character.id === id) || null;
}

export function getCharactersByFaction(faction) {
  return CHARACTERS.filter(character => character.faction === faction);
}


export const PLAYABLE_PILOTS = [
  { id:'riven-cross', name:'Riven Cross', callsign:'ROOK', role:'Adaptive ace / balanced fighter', craft:'ECLIPSE-compatible interceptor', strengths:'Balanced handling, armour and weapon systems', weakness:'No specialist advantage', stats:{health:1,speed:1,boost:1,weapon:0,missiles:0}, quote:'The Frontier is bigger than one pilot.' },
  { id:'nyra-voss', name:'Nyra Voss', callsign:'NOVA', role:'High-speed aerial duellist', craft:'Light interceptor', strengths:'Superior speed and boost efficiency', weakness:'Lower airframe integrity', stats:{health:.9,speed:1.1,boost:1.14,weapon:0,missiles:0}, quote:'Keep up, and I might let you take the lead.' },
  { id:'kade-mercer', name:'Kade Mercer', callsign:'RAZOR', role:'Aggressive strike ace', craft:'Cannon-focused fighter', strengths:'Higher cannon damage and strong acceleration', weakness:'Reduced armour', stats:{health:.92,speed:1.04,boost:1,weapon:1,missiles:0}, quote:'You want the target? Earn the shot.' },
  { id:'talia-wren', name:'Talia Wren', callsign:'KESTREL', role:'Recon and evasive specialist', craft:'Recon interceptor', strengths:'Fast handling and extra countermeasure capacity', weakness:'Lower armour and cannon output', stats:{health:.88,speed:1.08,boost:1.08,weapon:0,missiles:0}, quote:'See the fight before it sees you.' },
  { id:'cassian-holt', name:'Cassian Holt', callsign:'ANVIL', role:'Heavy assault pilot', craft:'Armoured gunship', strengths:'Exceptional airframe integrity and heavier cannon', weakness:'Lower speed and boost', stats:{health:1.2,speed:.9,boost:.88,weapon:1,missiles:0}, quote:'If they want through, they come through me.' },
  { id:'lyra-senn', name:'Lyra Senn', callsign:'STATIC', role:'Electronic warfare specialist', craft:'Systems warfare interceptor', strengths:'Additional guided missiles and efficient boost', weakness:'Slightly reduced armour', stats:{health:.94,speed:1,boost:1.08,weapon:0,missiles:2}, quote:'I can make their entire formation disappear from the board.' }
];
