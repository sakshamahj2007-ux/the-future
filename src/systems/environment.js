import * as THREE from 'three';
export function buildCanyon(scene){
 const group=new THREE.Group();scene.add(group);
 const rock=new THREE.MeshStandardMaterial({color:0x695d52,roughness:.92}),rockLight=new THREE.MeshStandardMaterial({color:0x927e6b,roughness:1}),water=new THREE.MeshStandardMaterial({color:0x1d8390,metalness:.35,roughness:.22,transparent:true,opacity:.9});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(46,1200),water);floor.rotation.x=-Math.PI/2;floor.position.set(0,-8,-480);group.add(floor);
 for(let z=20;z>-1050;z-=38){for(const side of [-1,1]){const h=THREE.MathUtils.randFloat(24,58),w=THREE.MathUtils.randFloat(12,24);const geo=new THREE.ConeGeometry(w,h,5);const m=new THREE.Mesh(geo,Math.random()>.5?rock:rockLight);m.position.set(side*(25+Math.random()*9),h/2-7,z-THREE.MathUtils.randFloat(0,20));m.rotation.z=side*THREE.MathUtils.randFloat(.05,.3);m.castShadow=true;group.add(m);const ledge=new THREE.Mesh(new THREE.BoxGeometry(5,1.2,THREE.MathUtils.randFloat(12,28)),rock);ledge.position.set(side*19,THREE.MathUtils.randFloat(1,13),z);group.add(ledge);}}
 const sun=new THREE.Mesh(new THREE.SphereGeometry(9,24,16),new THREE.MeshBasicMaterial({color:0xffd4a1}));sun.position.set(45,42,-280);scene.add(sun);
 const stars=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xd4f7ff,size:.7}));const p=[];for(let i=0;i<700;i++)p.push((Math.random()-.5)*500,Math.random()*180-20,-Math.random()*1100);stars.geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(stars);
 return {group};
}