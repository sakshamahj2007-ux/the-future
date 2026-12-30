import * as THREE from 'three';

export function buildHeadquarters(scene) {
  const root = new THREE.Group();
  root.name = 'AEGIS-PRIME // MOBILE COMMAND FORTRESS';
  const hull = new THREE.MeshStandardMaterial({ color: 0x263d4b, metalness: .82, roughness: .3 });
  const armour = new THREE.MeshStandardMaterial({ color: 0x526c7a, metalness: .72, roughness: .34 });
  const deck = new THREE.MeshStandardMaterial({ color: 0x172b38, metalness: .55, roughness: .42 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x55e9df, emissive: 0x159b9b, emissiveIntensity: 2.1, metalness: .45 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffbd77, emissive: 0x8a4219, emissiveIntensity: 1.1 });
  function box(w,h,d,mat,x,y,z, bevel=0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; root.add(mesh); return mesh;
  }
  function cylinder(rt,rb,h,mat,x,y,z,rot=0) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),mat);
    mesh.rotation.z=rot; mesh.position.set(x,y,z); mesh.castShadow=true; root.add(mesh); return mesh;
  }
  // Broad, layered flight-deck hull: deliberately much larger than the escort fighters.
  box(34,3.2,104,hull,0,0,0);
  box(28,1.2,88,deck,0,2.15,-1);
  box(21,.7,72,armour,0,2.9,-2);
  box(12,1.1,42,deck,0,3.55,1);
  // Forward command island and bridge.
  box(15,7,18,armour,0,7,-27);
  box(12,3,12,deck,0,11,-29);
  box(10,1.1,8,cyan,0,12.9,-30);
  for (const s of [-1,1]) {
    box(2,2,22,armour,s*13,2,-3);
    box(1.1,.5,64,cyan,s*10,3.45,-1);
    box(2.5,3.2,17,hull,s*7,5,14);
    cylinder(2.1,2.8,4,armour,s*8,4,31,Math.PI/2);
    cylinder(1.3,1.7,1.1,cyan,s*8,4,33,Math.PI/2);
  }
  // Rear propulsion bank with six luminous engine throats.
  for(let i=-2;i<=2;i++){
    const x=i*4;
    cylinder(1.55,2.15,5,armour,x,0,54,Math.PI/2);
    cylinder(1.12,1.12,.45,cyan,x,0,56.7,Math.PI/2);
    const glow=new THREE.PointLight(0x39dcd8,2.4,24); glow.position.set(x,0,59); root.add(glow);
  }
  // Flight deck markings and launch lanes.
  for(let i=-1;i<=1;i++){
    box(.18,.06,57,cyan,i*5,3.43,-1);
  }
  for(let z=-29;z<29;z+=9) box(8,.05,.22,amber,0,3.46,z);
  // Sensor masts, defensive batteries and antenna arrays.
  for(const x of [-5,5]){
    box(1.1,8,1.1,armour,x,14,-27);
    box(3,.45,3,cyan,x,18,-27);
  }
  for(const x of [-14,14]){
    const turret=box(3,1.2,4,armour,x,4,-18);
    const barrel=box(.7,.7,7,cyan,x,4.2,-23);
    barrel.rotation.x=.08;
  }
  // Small escort craft provide a readable sense of enormous scale.
  const escortMat=new THREE.MeshStandardMaterial({color:0x8da7b4,metalness:.7,roughness:.3});
  for(const [x,y,z] of [[-29,-5,-8],[29,-5,-8],[-25,-4,25],[25,-4,25]]){
    const escort=new THREE.Group();
    const body=new THREE.Mesh(new THREE.ConeGeometry(1.4,10,6),escortMat);
    body.rotation.x=-Math.PI/2; escort.add(body);
    const wing=new THREE.Mesh(new THREE.BoxGeometry(9,.25,2.5,1),cyan); wing.position.y=-.2; escort.add(wing);
    escort.position.set(x,y,z); root.add(escort);
  }
  const underGlow=new THREE.PointLight(0x2a9da9,4,100); underGlow.position.set(0,-10,0); root.add(underGlow);
  root.position.set(0,0,-8);
  scene.add(root);

  // Five first-pass interior spaces, presented as dedicated camera-accessible 3D rooms.
  const interiors = new THREE.Group();
  interiors.name = 'AEGIS-PRIME // INTERIOR DECKS';
  scene.add(interiors);
  const rooms = {};
  const wallMat = new THREE.MeshStandardMaterial({color:0x203541,metalness:.55,roughness:.48});
  const floorMat = new THREE.MeshStandardMaterial({color:0x0c1b25,metalness:.48,roughness:.5});
  const glassMat = new THREE.MeshStandardMaterial({color:0x28606b,emissive:0x123c48,emissiveIntensity:1.25,transparent:true,opacity:.82});
  const screenMat = new THREE.MeshStandardMaterial({color:0x46dcd2,emissive:0x168d8b,emissiveIntensity:1.8});
  const goldMat = new THREE.MeshStandardMaterial({color:0xc38b50,metalness:.65,roughness:.36});
  function makeRoom(id, title, kind) {
    const room = new THREE.Group(); room.name = title; room.visible = false; interiors.add(room); rooms[id] = room;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(42,1,32),floorMat); floor.position.y=-.5; floor.receiveShadow=true; room.add(floor);
    for (const x of [-21,21]) { const wall=new THREE.Mesh(new THREE.BoxGeometry(1,20,32),wallMat); wall.position.set(x,9,0); room.add(wall); }
    const back=new THREE.Mesh(new THREE.BoxGeometry(42,20,1),wallMat); back.position.set(0,9,-16); room.add(back);
    const trim=new THREE.Mesh(new THREE.BoxGeometry(42,.35,.5),screenMat); trim.position.set(0,18,-15.35); room.add(trim);
    for (const x of [-14,-7,0,7,14]) { const light=new THREE.PointLight(0x6ce8df,kind==='engineering'?2.2:1.4,25); light.position.set(x,14,5); room.add(light); }
    // Panoramic forward windows make every deck read as part of the airborne flagship.
    for (const x of [-13,-6.5,0,6.5,13]) { const pane=new THREE.Mesh(new THREE.BoxGeometry(5.8,8,.35),glassMat); pane.position.set(x,10,-15.25); room.add(pane); }
    if (kind==='bridge') {
      const table=new THREE.Mesh(new THREE.CylinderGeometry(5.5,5.5,.7,48),wallMat); table.position.set(0,2,0); room.add(table);
      const holo=new THREE.Mesh(new THREE.CylinderGeometry(4.6,4.6,.12,48),screenMat); holo.position.set(0,2.45,0); room.add(holo);
      for(let i=0;i<8;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(2.8,2.2,1.8),wallMat);const a=i*Math.PI/4;c.position.set(Math.cos(a)*10,1.1,Math.sin(a)*7);room.add(c);}
      const arch=new THREE.Mesh(new THREE.TorusGeometry(7,.12,8,64),screenMat);arch.rotation.x=Math.PI/2;arch.position.y=5;room.add(arch);
    } else if (kind==='hangar') {
      for(let i=-1;i<=1;i++){
        const lane=new THREE.Mesh(new THREE.BoxGeometry(8,.08,29),screenMat);lane.position.set(i*13,.08,0);room.add(lane);
        const craft=new THREE.Group();
        const fus=new THREE.Mesh(new THREE.ConeGeometry(1.25,10,7),goldMat);fus.rotation.x=-Math.PI/2;craft.add(fus);
        const wings=new THREE.Mesh(new THREE.BoxGeometry(10,.3,3),wallMat);wings.position.y=-.1;craft.add(wings);
        craft.position.set(i*13,1.2,1);room.add(craft);
        const gantry=new THREE.Mesh(new THREE.BoxGeometry(7,1,2),wallMat);gantry.position.set(i*13,8,-3);room.add(gantry);
      }
    } else if (kind==='engineering') {
      for(let i=-1;i<=1;i++){const core=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.8,12,24),goldMat);core.position.set(i*11,5,0);room.add(core);const ring=new THREE.Mesh(new THREE.TorusGeometry(3,.22,10,40),screenMat);ring.rotation.x=Math.PI/2;ring.position.set(i*11,5,0);room.add(ring);}
      for(let z=-10;z<=10;z+=5){const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,38,10),wallMat);pipe.rotation.z=Math.PI/2;pipe.position.set(0,15,z);room.add(pipe);}
    } else if (kind==='quarters') {
      for(const x of [-13,13]) for(const z of [-8,2,11]) {const bunk=new THREE.Mesh(new THREE.BoxGeometry(7,1.2,3),wallMat);bunk.position.set(x,1,z);room.add(bunk);const pillow=new THREE.Mesh(new THREE.BoxGeometry(1.4,.5,2.5),goldMat);pillow.position.set(x-2.2,1.8,z);room.add(pillow);}
      const table=new THREE.Mesh(new THREE.BoxGeometry(8,1,4),wallMat);table.position.set(0,1.4,2);room.add(table);
      const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(2),screenMat);emblem.position.set(0,5,-3);room.add(emblem);
    } else if (kind==='ops') {
      for(let i=-1;i<=1;i++){const desk=new THREE.Mesh(new THREE.BoxGeometry(8,1.2,3),wallMat);desk.position.set(i*12,1,3);room.add(desk);const monitor=new THREE.Mesh(new THREE.BoxGeometry(6,4,.35),screenMat);monitor.position.set(i*12,4,-1);room.add(monitor);}
      const map=new THREE.Mesh(new THREE.BoxGeometry(22,9,.4,1,1),screenMat);map.position.set(0,9,-14.7);room.add(map);
      for(let i=0;i<7;i++){const line=new THREE.Mesh(new THREE.BoxGeometry(16-i*1.5,.08,.08),goldMat);line.position.set(0,6+i*.8,-14.35);room.add(line);}
    }
    return room;
  }
  makeRoom('bridge','COMMAND BRIDGE','bridge');
  makeRoom('hangar','MAIN FLEET HANGAR','hangar');
  makeRoom('engineering','ENGINEERING CORE','engineering');
  makeRoom('quarters','PILOT QUARTERS','quarters');
  makeRoom('operations','OPERATIONS / INTELLIGENCE','ops');

  // Named crew members give each deck a living, recognisable staff presence.
  const crew = [];
  const crewLooks = {
    commander: { suit:0x243b54, trim:0xd2b7a0 },
    pilot: { suit:0x344d63, trim:0x6be5db },
    engineer: { suit:0x5a4938, trim:0xffbd77 },
    intelligence: { suit:0x27344b, trim:0x9b9bff },
    medic: { suit:0x34483f, trim:0x9be2b8 }
  };
  function addCrew(roomId, name, role, look, x, z, patrol=0) {
    const room=rooms[roomId], palette=crewLooks[look];
    const person=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.48,.62,1.8,8),new THREE.MeshStandardMaterial({color:palette.suit,metalness:.25,roughness:.65}));
    body.position.y=1.25; person.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.43,12,10),new THREE.MeshStandardMaterial({color:0xc58f70,roughness:.8}));
    head.position.y=2.45; person.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.44,12,8,0,Math.PI*2,0,Math.PI*.55),new THREE.MeshStandardMaterial({color:0x202630,roughness:.9}));
    hair.position.y=2.62; person.add(hair);
    const badge=new THREE.Mesh(new THREE.BoxGeometry(.28,.38,.06),new THREE.MeshStandardMaterial({color:palette.trim,emissive:palette.trim,emissiveIntensity:.45}));
    badge.position.set(0,1.55,-.34); person.add(badge);
    for(const side of [-1,1]){
      const arm=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,1.15,7),new THREE.MeshStandardMaterial({color:palette.suit}));
      arm.position.set(side*.58,1.35,0); arm.rotation.z=side*.12; person.add(arm);
      const boot=new THREE.Mesh(new THREE.BoxGeometry(.38,.55,.65),new THREE.MeshStandardMaterial({color:0x101b24}));
      boot.position.set(side*.25,.28,0); person.add(boot);
    }
    const skinTones=[0xc58f70,0x9f6d52,0xe0b08a,0x76513f,0xd49b78,0xb77d60];
    const hairTones=[0x202630,0x3b2b25,0x77716a,0x17191e,0x5a4033];
    const identity=crew.length;
    head.material.color.setHex(skinTones[identity%skinTones.length]);
    hair.material.color.setHex(hairTones[(identity*3)%hairTones.length]);
    person.position.set(x,0,z);
    const dialogue = {
      'Commander Darius Kane':'Keep the fleet ready. The Dominion is probing every corridor we hold.',
      'Elara Quinn':'Our intelligence picture is incomplete. I am tracking a signal moving between regional command sites.',
      'Finn Calder':'Your airframe is holding together. Bring it back in one piece and I can keep it flying.',
      'Jace Rowan':'I have studied your flight recordings, ROOK. I am trying to learn how you stay calm under fire.',
      'Dr Adrian Sol':'ECLIPSE is more than an experimental fighter. Its adaptive core is still revealing what it can do.',
      'Mara Ellison':'Remember, pilot: a successful sortie means bringing the squadron home, not just winning the engagement.',
      'Nyra Voss':'You take the dangerous route every time, ROOK. Just make sure I am there to cover you.',
      'Riven Cross':'The Frontier is bigger than one pilot. We need every region standing together.',
      'Lyra Senn':'I am hearing a pattern beneath the Dominion transmissions. It is almost as if something is answering them.',
      'Petra Solenne':'Navigation has plotted three safe corridors. The fourth is faster, but I would not send a trainee through it.',
      'Ivo Renn':'Comms are clean on the internal net. If you hear a second voice under the carrier signal, report it to intelligence.',
      'Sable Marr':'Security checks every access point. A warship this large is a city, and cities need watchkeepers.',
      'Tomas Reed':'I tune the cannon assemblies by hand. Bring me a clean weapons report and I can improve your next sortie.',
      'Nera Quill':'Deck crews are turning aircraft around as fast as safety allows. Do not cross a launch lane without clearance.',
      'Pavel Orin':'Ordnance is accounted for. Missiles, flares and service equipment are logged before every launch.',
      'Amari Venn':'Reactor output is stable, but the port-side regulator keeps drifting. I am watching it.',
      'Edda Marr':'Damage control teams are staged near the lift shafts. We can seal a breach quickly if we know where it is.',
      'Suri Ansel':'Quartermaster stores are open. Every squadron gets what it needs, but nothing leaves without a record.',
      'Callum Vey':'I carry dispatches between decks. The fastest route is not always the one with the fewest locked doors.',
      'Ren Ito':'Flight training is not about looking fearless. It is about making the right correction before fear gets a vote.',
      'Rylan Knox':'I am cross-checking Dominion patrol reports against civilian traffic. Their gaps are starting to look deliberate.',
      'Juno Ardent':'There is a repeating pulse in the noise floor. It is too regular to be weather interference.',
      'Olek Varga':'Recon crews have marked a new approach through the canyon. I would keep it off the public flight charts.',
    };
    person.userData={name,role,patrol,originX:x,originZ:z,phase:crew.length*1.7,schedule:'ON DUTY',dialogue:dialogue[name]||'The crew is holding steady. We are ready for the next operation.'};
    room.add(person); crew.push(person);
  }
  addCrew('bridge','Commander Darius Kane','AEGIS COMMANDER','commander',-9,-5,2.5);
  addCrew('bridge','Elara Quinn','INTELLIGENCE OFFICER','intelligence',9,-5,1.8);
  addCrew('hangar','Finn Calder','CHIEF AIRFRAME MECHANIC','engineer',-15,9,3.5);
  addCrew('hangar','Jace Rowan','ROOKIE FIGHTER PILOT','pilot',14,-8,2.8);
  addCrew('engineering','Dr Adrian Sol','ECLIPSE SYSTEMS ENGINEER','engineer',-10,8,1.6);
  addCrew('engineering','Mara Ellison','FLIGHT MEDIC','medic',10,-7,2.2);
  addCrew('quarters','Nyra Voss','ELITE WINGMATE // NOVA','pilot',-10,-3,2.8);
  addCrew('quarters','Riven Cross','AEGIS ACE // ROOK','pilot',10,8,2.4);
  addCrew('operations','Lyra Senn','ELECTRONIC WARFARE','intelligence',-12,8,2.2);
  addCrew('operations','Elara Quinn','STRATEGIC INTELLIGENCE','intelligence',12,7,1.7);
  addCrew('bridge','Petra Solenne','NAVIGATION / FLIGHT ROUTING','commander',-15,9,2.2);
  addCrew('bridge','Ivo Renn','COMMUNICATIONS CONTROLLER','intelligence',15,9,2.4);
  addCrew('bridge','Sable Marr','FLAGSHIP SECURITY CHIEF','commander',0,-10,1.8);
  addCrew('hangar','Tomas Reed','WEAPONS SYSTEMS TECHNICIAN','engineer',-5,7,2.7);
  addCrew('hangar','Nera Quill','FLIGHT DECK CONTROLLER','pilot',5,-9,3.1);
  addCrew('hangar','Pavel Orin','ORDNANCE QUARTERMASTER','engineer',17,5,1.9);
  addCrew('engineering','Amari Venn','REACTOR MAINTENANCE LEAD','engineer',0,9,2.5);
  addCrew('engineering','Edda Marr','DAMAGE CONTROL OFFICER','commander',15,8,1.8);
  addCrew('engineering','Bram Holt','PROPULSION SPECIALIST','engineer',-16,-8,2.3);
  addCrew('quarters','Suri Ansel','SQUADRON QUARTERMASTER','medic',0,10,2.1);
  addCrew('quarters','Callum Vey','DECK DISPATCH RUNNER','pilot',-16,7,3.2);
  addCrew('quarters','Ren Ito','FLIGHT INSTRUCTOR','commander',15,-8,2.4);
  addCrew('operations','Rylan Knox','DOMINION ORDER-OF-BATTLE ANALYST','intelligence',0,9,2.6);
  addCrew('operations','Juno Ardent','SIGNALS ANALYST','intelligence',15,-8,2.1);
  addCrew('operations','Olek Varga','FRONTIER RECON COORDINATOR','pilot',-16,-8,2.8);

  const consoles=[];
  function addConsole(roomId,label,kind,x,z){
    const room=rooms[roomId], station=new THREE.Group();
    const base=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.5,1.5),wallMat);base.position.y=.8;station.add(base);
    const screen=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.25,.12),screenMat);screen.position.set(0,2,-.48);screen.rotation.x=-.22;station.add(screen);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(3,.18,2),goldMat);foot.position.y=.08;station.add(foot);
    station.position.set(x,0,z);station.userData={label,kind};room.add(station);consoles.push(station);
  }
  addConsole('bridge','STRATEGIC COMMAND TABLE','command',0,9);
  addConsole('hangar','FLEET SERVICE TERMINAL','hangar',0,11);
  addConsole('engineering','REACTOR DIAGNOSTICS','engineering',0,-10);
  addConsole('operations','FRONTIER INTELLIGENCE ARCHIVE','intel',0,10);
  addConsole('quarters','PERSONAL CREW TERMINAL','quarters',0,-10);

  return {
    group:root,
    interiors,
    showRoom(id){ root.visible=false; Object.values(rooms).forEach(room=>room.visible=false); if(rooms[id]) rooms[id].visible=true; },
    showExterior(){ Object.values(rooms).forEach(room=>room.visible=false); root.visible=true; },
    findNearbyCrew(position, maxDistance=4){ let nearest=null, distance=maxDistance; for(const person of crew){ if(!person.parent?.visible) continue; const d=person.position.distanceTo(position); if(d<distance){nearest=person;distance=d;} } return nearest; },
    findNearbyConsole(position, maxDistance=4.5){ let nearest=null, distance=maxDistance; for(const station of consoles){ if(!station.parent?.visible) continue; const d=station.position.distanceTo(position); if(d<distance){nearest=station;distance=d;} } return nearest; },
    update(dt){ root.rotation.y += dt*.025; root.position.y = Math.sin(performance.now()*.00035)*.65; const now=performance.now()*.001; for(const person of crew){ const p=person.userData; const cycle=(now+p.phase*2)%90; const transit=cycle>=55&&cycle<72; const resting=cycle>=72; p.schedule=resting?'STAND-BY':transit?'IN TRANSIT':'ON DUTY'; const pace=resting?.12:transit?.48:.3; person.position.x=p.originX+Math.sin(now*pace+p.phase)*p.patrol*(resting?.12:1); person.position.z=p.originZ+(transit?Math.sin(now*.38+p.phase)*Math.min(1.4,p.patrol*.4):Math.sin(now*.2+p.phase)*.18); person.position.y=resting?Math.sin(now*1.4+p.phase)*.035:Math.abs(Math.sin(now*2.2+p.phase))*.025; person.rotation.y=Math.cos(now*pace+p.phase)>.0?0:Math.PI; } },
    getCrewRoster(){ return crew.map(person=>({name:person.userData.name,role:person.userData.role,room:person.parent?.name||'UNKNOWN'})); }
  };
}
