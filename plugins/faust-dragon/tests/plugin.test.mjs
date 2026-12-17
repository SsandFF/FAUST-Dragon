import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preset} from '../tools/show.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));

test('portable and compatibility manifests match',()=>{
 const p=read('plugin.json'),q=read('.codex-plugin/plugin.json');
 assert.equal(p.$schema,'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
 assert.equal(p.name,'faust-dragon');
 assert.equal(q.name,p.name);
 assert.equal(q.version,p.version);
 assert.equal(p.version,read('src/package.json').version);
 assert.deepEqual(q.interface,p.extensions['com.openai'].interface);
 assert.ok(q.interface.shortDescription.length<=30);
 const skill=readFileSync(new URL('../skills/faust-dragon/SKILL.md',import.meta.url),'utf8');
 assert.match(skill.replaceAll('\r',''),/^---\nname: faust-dragon\ndescription: "[^\n]+"\n---\n/);
 assert.equal(Object.keys(read('tools/windows-2.1.json')).length,146)
});
test('presets use only display options',()=>{
 assert.equal(preset(['machina','tour']),'hero=machina&tour=on');
 assert.equal(preset(['astra','max','rest','off']),'hero=astra&tier=max&mode=rest&fast=off');
 for(const args of [['x'],['astra','../../'],['machina','tour','x'],['astra','ultra','on'],['astra','max','work','x'],['astra','max','work','off','x']]){
   assert.throws(()=>preset(args))
 }
});
