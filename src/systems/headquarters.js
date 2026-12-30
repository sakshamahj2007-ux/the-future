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
  return {
    group:root,
    update(dt){ root.rotation.y += dt*.025; root.position.y = Math.sin(performance.now()*.00035)*.65; }
  };
}
