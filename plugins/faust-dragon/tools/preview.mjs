import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const base=fileURLToPath(new URL('../', import.meta.url));
const read=(s,enc)=>fs.readFileSync(path.resolve(base,s),enc);
const get=f=>read('src/ui/'+f,'utf8');
const embed=s=>'<script>'+s+'</script>';
export function buildGallery(){
const catalogue=JSON.parse(read('tools/art.json','utf8'));
const art=Object.fromEntries(Object.entries(catalogue).map(([k,h])=>{
 if(!/^[a-z]+$/.test(k))throw Error('Invalid texture key');
 const buf=read('src/art/'+k+'.png');
 if(createHash('sha256').update(buf).digest('hex')!==h)throw Error('Asset mismatch '+k);
 return [k,'data:image/png;base64,'+buf.toString('base64')]
}));
const js=['window.DragonAssets='+JSON.stringify(art)+';',...["texture-worker","texture-loader","engrave","wings","flight","relics","cosmos","reverie","restfx","clockwork","machinery","tea-arm","ritual","animation"].map(k=>get(k+'.js')),get('preview.js')];
const hashes=js.map(s=>"'sha256-"+createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('base64')+"'").join(' ');
const out=get('preview.html').replace("script-src 'self'",'script-src '+hashes)
  .replace('<link href="preview.css" rel="stylesheet">',()=>'<style>'+get('preview.css')+'</style>')
  .replace(/<script src="texture-worker\.js">[\s\S]*?<script src="preview\.js"><\/script>/,()=>js.map(embed).join('\n'));
if(out.includes('<script src=')||out.includes('stylesheet'))throw Error('Missing embedded component');
return out;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dest=path.join(process.cwd(),'FAUST-Dragon.html');
 fs.writeFileSync(dest,buildGallery(),{flag:'wx'});
 console.log(dest);
}
