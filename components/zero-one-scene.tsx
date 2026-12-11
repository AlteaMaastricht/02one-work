"use client";

import { useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";

const N = 72;
type Point = [number, number, number];
type Edge = [number, number];
const smooth = (a:number,b:number,v:number) => { const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };

function samplePath(vertices:Point[], count:number):Point[] {
  const lengths=vertices.slice(0,-1).map((p,i)=>new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...vertices[i+1])));
  const total=lengths.reduce((a,b)=>a+b,0);
  return Array.from({length:count},(_,i)=>{
    let remaining=i/(count-1)*total;
    for(let s=0;s<lengths.length;s++){
      if(remaining<=lengths[s]||s===lengths.length-1){
        const t=lengths[s]?remaining/lengths[s]:0;
        return [0,1,2].map(k=>THREE.MathUtils.lerp(vertices[s][k],vertices[s+1][k],t)) as Point;
      }
      remaining-=lengths[s];
    }
    return vertices[vertices.length-1];
  });
}
function makeForms(){
  const zero:Point[]=[], scatter:Point[]=[], network:Point[]=[];
  for(let i=0;i<N;i++){
    const a=i/N*Math.PI*2-Math.PI/2, r=1.85+((i*37)%17)/17*1.1;
    zero.push([Math.cos(a)*1.48,Math.sin(a)*2,Math.sin(a*3)*.12]);
    scatter.push([Math.cos(a)*r+Math.sin(i*2.17)*.38,Math.sin(a)*r*.72+Math.cos(i*1.73)*.32,Math.sin(i*1.41)*.65]);
    const c=i%9,row=Math.floor(i/9);
    network.push([(c-4)*.43+Math.sin(i*1.91)*.055,(3.5-row)*.47+Math.cos(i*1.37)*.055,Math.sin(i*.7)*.12]);
  }
  const one=samplePath([[-.42,1.45,0],[.26,2,.1],[.52,1.7,0],[.52,-1.65,0],[-.62,-1.65,0]],N);
  return {zero,scatter,network,one};
}
const FORMS=makeForms();
const RING:Edge[]=Array.from({length:N},(_,i)=>[i,(i+1)%N]);
const NETWORK:Edge[]=[];
for(let row=0;row<8;row++)for(let col=0;col<9;col++){
  const i=row*9+col;
  if(col<8)NETWORK.push([i,i+1]);
  if(row<7)NETWORK.push([i,i+9]);
  if(row<7&&col<8&&(row+col)%2===0)NETWORK.push([i,i+10]);
  if(row<7&&col>0&&(row+col)%4===0)NETWORK.push([i,i+8]);
}
const ONE:Edge[]=Array.from({length:N-1},(_,i)=>[i,i+1]);

function MorphingNetwork({progress}:{progress:MutableRefObject<number>}){
  const group=useRef<THREE.Group>(null), dots=useRef<THREE.InstancedMesh>(null);
  const ring=useRef<THREE.LineSegments>(null), net=useRef<THREE.LineSegments>(null), one=useRef<THREE.LineSegments>(null);
  const dummy=useMemo(()=>new THREE.Object3D(),[]);
  const current=useRef(FORMS.zero.map(p=>[...p] as Point));
  const geometries=useMemo(()=>{
    const make=(edges:Edge[])=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(edges.length*6),3));return g;};
    return {ring:make(RING),net:make(NETWORK),one:make(ONE)};
  },[]);
  useFrame((state,delta)=>{
    const p=progress.current;
    let from:Point[],to:Point[],t:number;
    if(p<1/3){from=FORMS.zero;to=FORMS.scatter;t=smooth(0,1,p*3);}
    else if(p<2/3){from=FORMS.scatter;to=FORMS.network;t=smooth(0,1,(p-1/3)*3);}
    else{from=FORMS.network;to=FORMS.one;t=smooth(0,1,(p-2/3)*3);}
    for(let i=0;i<N;i++){
      const target:Point=[0,1,2].map(k=>THREE.MathUtils.lerp(from[i][k],to[i][k],t)) as Point;
      for(let k=0;k<3;k++)current.current[i][k]=THREE.MathUtils.damp(current.current[i][k],target[k],7,delta);
      dummy.position.set(...current.current[i]);
      const pulse=i%9===0?1.45:.78, scale=pulse*(1+Math.sin(state.clock.elapsedTime*1.7+i)*.07);
      dummy.scale.setScalar(scale);dummy.updateMatrix();dots.current?.setMatrixAt(i,dummy.matrix);
    }
    if(dots.current)dots.current.instanceMatrix.needsUpdate=true;
    const update=(line:THREE.LineSegments|null,edges:Edge[])=>{
      if(!line)return;
      const attr=line.geometry.getAttribute("position") as THREE.BufferAttribute,arr=attr.array as Float32Array;
      edges.forEach(([a,b],i)=>{const p1=current.current[a],p2=current.current[b],o=i*6;arr[o]=p1[0];arr[o+1]=p1[1];arr[o+2]=p1[2];arr[o+3]=p2[0];arr[o+4]=p2[1];arr[o+5]=p2[2];});
      attr.needsUpdate=true;line.geometry.computeBoundingSphere();
    };
    update(ring.current,RING);update(net.current,NETWORK);update(one.current,ONE);
    if(ring.current)(ring.current.material as THREE.LineBasicMaterial).opacity=1-smooth(.06,.38,p);
    if(net.current)(net.current.material as THREE.LineBasicMaterial).opacity=smooth(.32,.57,p)*(1-smooth(.69,.86,p));
    if(one.current)(one.current.material as THREE.LineBasicMaterial).opacity=smooth(.69,.94,p);
    if(group.current){group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,state.pointer.x*.12,3,delta);group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,-state.pointer.y*.08,3,delta);group.current.rotation.z=Math.sin(state.clock.elapsedTime*.12)*.025;}
  });
  const dotGeometry=useMemo(()=>new THREE.IcosahedronGeometry(.035,1),[]);
  const dotMaterial=useMemo(()=>new THREE.MeshStandardMaterial({color:"#c8f169",emissive:"#a4d54d",emissiveIntensity:1.4,roughness:.28,metalness:.12}),[]);
  return <group ref={group}>
    <instancedMesh ref={dots} args={[dotGeometry,dotMaterial,N]} frustumCulled={false}/>
    <lineSegments ref={ring} geometry={geometries.ring}><lineBasicMaterial color="#c8f169" transparent opacity={1}/></lineSegments>
    <lineSegments ref={net} geometry={geometries.net}><lineBasicMaterial color="#c8f169" transparent opacity={0}/></lineSegments>
    <lineSegments ref={one} geometry={geometries.one}><lineBasicMaterial color="#e5ffb5" transparent opacity={0}/></lineSegments>
  </group>;
}
export default function ZeroOneScene({progress}:{progress:MutableRefObject<number>}){
  return <Canvas camera={{position:[0,0,7.6],fov:34}} dpr={[1,1.5]} gl={{alpha:true,antialias:true,powerPreference:"high-performance"}} onCreated={({gl})=>{gl.setClearColor("#0b0d0a",0);gl.toneMapping=THREE.ACESFilmicToneMapping;}}>
    <ambientLight intensity={.85}/><pointLight position={[3,4,5]} intensity={16} color="#dfffad"/><pointLight position={[-4,-2,2]} intensity={5} color="#668b3b"/>
    <MorphingNetwork progress={progress}/><Sparkles count={34} scale={[7,5,2]} size={1.2} speed={.16} opacity={.3} color="#c8f169"/>
  </Canvas>;
}
