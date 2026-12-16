// Geometry helpers. Every helper takes its parent first and adds to it. 1 unit = 1 metre, +y up, characters face +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
export const ENV = { map:null };
const reg=[];
export function finishMaterials(){ for(const m of reg){ m.envMap=ENV.map; m.needsUpdate=true; } }
export function M(color,{rough=.6,metal=0,map=null,normal=null,ns=1,env,rep=null,emissive=null,ei=0,eMap=null,roughMap=null,side,transparent,opacity,cls=THREE.MeshStandardMaterial,...more}={}){ if(rep){ if(map){map=map.clone();map.repeat.set(...rep);map.needsUpdate=true;} if(normal){normal=normal.clone();normal.repeat.set(...rep);normal.needsUpdate=true;} }
  const m=new cls({color,roughness:rough,metalness:metal,map,normalMap:normal,roughnessMap:roughMap,...more}); if(normal)m.normalScale.set(ns,ns); if(emissive){m.emissive=new THREE.Color(emissive);m.emissiveIntensity=ei;if(eMap)m.emissiveMap=eMap;} if(side!==undefined)m.side=side; if(transparent){m.transparent=true;m.opacity=opacity??1;} m.envMapIntensity=env??(metal>.5?1.0:.32); reg.push(m); return m; }
export const mats={};
export function initMats(){ const sc=T.scuff(); const mt=(c,r,o={})=>M(c,{rough:r,metal:1,roughMap:sc,...o});
  Object.assign(mats,{ steel:mt('#b9bdc0',.55), dark:mt('#4a4d52',.6), black:M('#1b1a18',{rough:.5}), brass:mt('#d9a441',.45), gold:mt('#ffc02a',.42), copper:mt('#c8733f',.45),
    cream:M('#efe4c9',{rough:.45}), goldPaint:M('#ffbe1c',{rough:.32,env:.5}), ink:M('#24221d',{rough:.42,env:.5}), teal:M('#1c7c86',{rough:.38,env:.5}), tealD:M('#12525a',{rough:.45,env:.4}), red:M('#c23a24',{rough:.35,env:.5}), blue:M('#2c5fb8',{rough:.36,env:.5}), green:M('#2e9e5b',{rough:.4}), white:M('#f7f4ec',{rough:.4,env:.4}), rubber:M('#26241f',{rough:.85}), conc:M('#9a9384',{rough:.9}), paper:M('#f7f1e2',{rough:.85}),
    glass:M('#e6f4f2',{rough:.08,specularIntensity:.5,cls:THREE.MeshPhysicalMaterial,transparent:true,opacity:.085,env:1.0,depthWrite:false,side:THREE.DoubleSide}) }); }
export function add(p,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){ const o=new THREE.Mesh(g,m); o.position.set(x,y,z); o.rotation.set(rx,ry,rz); o.castShadow=o.receiveShadow=true; if(m.transparent){o.castShadow=false;} p.add(o); return o; }
const cache=new Map(); const memo=(k,f)=>{ if(!cache.has(k))cache.set(k,f()); return cache.get(k); };
export const box=(p,w,h,d,m,x,y,z,r=.03,rx,ry,rz)=>add(p,memo(`b${w},${h},${d},${r}`,()=>r>0?new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)):new THREE.BoxGeometry(w,h,d)),m,x,y,z,rx,ry,rz);
export const cyl=(p,r1,r2,h,m,x,y,z,rx,ry,rz,seg=40)=>add(p,memo(`c${r1},${r2},${h},${seg}`,()=>new THREE.CylinderGeometry(r1,r2,h,seg)),m,x,y,z,rx,ry,rz);
export const sph=(p,r,m,x,y,z)=>add(p,memo(`s${r}`,()=>new THREE.SphereGeometry(r,40,28)),m,x,y,z);
export const tor=(p,R,r,m,x,y,z,rx,ry,rz)=>add(p,memo(`t${R},${r}`,()=>new THREE.TorusGeometry(R,r,16,56)),m,x,y,z,rx,ry,rz);
export const plane=(p,w,h,m,x,y,z,rx,ry,rz)=>add(p,memo(`p${w},${h}`,()=>new THREE.PlaneGeometry(w,h)),m,x,y,z,rx,ry,rz);
export const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group(); g.position.set(x,y,z); p.add(g); return g;};
export function tube(p,pts,r,m,seg=80,rad=20,tension=.0){ const c=Array.isArray(pts)?new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(...q)),false,'catmullrom',tension||.2):pts; return add(p,new THREE.TubeGeometry(c,seg,r,rad),m); }
export function gear(p,R,teeth,th,m,x,y,z,hub=mats.dark){ const g=memo(`g${R},${teeth},${th}`,()=>{ const s=new THREE.Shape(),n=teeth; const tooth=R*2*Math.PI/n; for(let i=0;i<n;i++){const a=i/n*2*Math.PI,k=2*Math.PI/n; const pts=[[a,R*.87],[a+k*.18,R],[a+k*.45,R],[a+k*.63,R*.87]]; pts.forEach(([A,q],j)=>{const X=Math.cos(A)*q,Y=Math.sin(A)*q; (i||j)?s.lineTo(X,Y):s.moveTo(X,Y);});} s.closePath(); const nh=R>.5?5:0; for(let i=0;i<nh;i++){const a=(i+.5)/nh*2*Math.PI,h=new THREE.Path(); h.absarc(Math.cos(a)*R*.54,Math.sin(a)*R*.54,R*.17,0,7,true); s.holes.push(h);} const e=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:18}); e.translate(0,0,-th/2); return e; }); const G=group(p,x,y,z); add(G,g,m); cyl(G,R*.22,R*.22,th+.12,hub,0,0,0,Math.PI/2); cyl(G,R*.1,R*.1,th+.2,mats.steel,0,0,0,Math.PI/2,0,0,6); return G; }
export const glow=(color,k=3)=>{ const m=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k)}); m.toneMapped=false; return m; };
export function beamMat(color,k=1){ return new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color)},k:{value:k}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float k;void main(){float e=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);gl_FragColor=vec4(c*k*pow(u.y,1.6)*e,1.);}' }); }
export function softDisc(color='0,0,0',a=.5){ const c=T.canvas(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,`rgba(${color},${a})`); g.addColorStop(1,`rgba(${color},0)`); x.fillStyle=g; x.fillRect(0,0,128,128); return T.tex(c); }
// easing
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,k)=>a+(b-a)*k, smooth=x=>{x=clamp(x);return x*x*(3-2*x);}, smoother=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10);}, seg=(t,a,b)=>clamp((t-a)/(b-a)), easeOut=x=>1-Math.pow(1-clamp(x),3), easeIn=x=>Math.pow(clamp(x),3), back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);}, mod=(a,n)=>((a%n)+n)%n;
