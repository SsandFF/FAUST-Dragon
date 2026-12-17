import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
const scope={window:{},Path2D:class{}};
for(const name of ['engrave','tea-arm','animation']){
 runInNewContext(fs.readFileSync('src/ui/'+name+'.js','utf8'),scope);scope.Cel=scope.window.Cel
}
const {kinematics,L,F}=scope.window.TeaArm;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('Elbow lift: constant bone lengths and exact contact with wrist',()=>{
 for(const drop of [0,1]){
   let prev,outer=1000;
   for(let i=0;i<=600;i++){
    const v=kinematics(i/600,0,drop);outer=Math.min(outer,v.E[0]);
    assert.ok(Math.abs(dist(v.S,v.E)-L)<1e-8);assert.ok(Math.abs(dist(v.E,v.W)-F)<1e-8);
    assert.ok(Math.abs(Math.hypot(v.W[0]-v.rim[0],v.W[1]-v.rim[1])-Math.hypot(109,57))<1e-8);
    if(prev){assert.ok(v.E[1]<prev.E[1]);assert.ok(dist(prev.E,v.E)<1.1)}
    prev=v
   }
   assert.ok(kinematics(0).E[1]-prev.E[1]>110);
   assert.ok(outer<280);assert.ok(prev.E[0]>290)
 }
});
test('The rear rim stays at the lips while the foot rotates up towards the camera',()=>{
 const d=scope.window.Dragon;
 const director=new d.Director();director.target(d.scene('persistent'),0);director.target(d.scene('persistent'),0,false,true);
 let prev=0,contacts=0;
 for(let j=0;j<570;j++){
  director.tick(1/60);
  const k=kinematics(director.lift,director.tip);
  if(director.tip>.001){
    assert.ok(director.lift>.999);
    assert.ok(Math.abs(k.rim[1]-32*Math.sin(.244-k.angle)-275)<.25);
    if(k.angle>.57)contacts++
  }
  assert.ok(Math.abs(director.tip-prev)<.05);prev=director.tip
 }
 assert.ok(contacts>12)
});
