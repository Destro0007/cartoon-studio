// Converts library.json records into AnimeParts portrait parameters and renders one portrait SVG per humanoid character.
const fs=require('fs'); require('./animeparts.js'); const AP=globalThis.AnimeParts;
const lib=JSON.parse(fs.readFileSync('library.json')); fs.mkdirSync('lib',{recursive:true});
const hs=s=>/long|braid|wavy|dread/i.test(s)?'long':/bob|side|fringe/i.test(s)?'side':/spik|messy|swept|short/i.test(s)?'spikyUp':'side';
const os=o=>/robe|cloak|cowl/i.test(o)?'robe':/jacket|coat|vest|poncho|denim/i.test(o)?'jacket':/hoodie|hooded/i.test(o)?'hoodie':/uniform|suit|tee/i.test(o)?'uniform':'jacket';
let n=0;
for(const c of lib){
  if(!c.hair||!c.skin||c.skin[0]!=='#') {continue;}
  const p={skin:c.skin,hair:c.hair.color,hairStyle:hs(c.hair.style),eye:c.eye||'#5a3a28',outfit:os(c.outfit),top:c.palette[0],trim:c.palette[c.palette.length-1],face:'neutral',faceW:c.type.includes('female')||c.type.includes('elf')?92:100,chin:c.type.includes('female')?44:52,lash:c.type.includes('female')?.9:.6};
  if(c.beard)p.beard=c.beard; if(c.scar)p.scar=true;
  c.params=p; fs.writeFileSync(`lib/${c.id}.svg`,AP.portrait(p)); n++;
}
fs.writeFileSync('library.json',JSON.stringify(lib,null,1)); console.log('portraits',n);
