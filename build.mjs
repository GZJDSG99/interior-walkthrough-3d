import {build} from 'esbuild';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';

// Build a self-contained, file:// compatible viewer. No runtime CDNs.
const photos=Array.from({length:7},(_,i)=>
  'data:image/webp;base64,'+readFileSync(`generated/view${i+1}.webp`).toString('base64'));
const result=await build({
  entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',target:'es2020',
  minify:true,legalComments:'inline',
  plugins:[{
    name:'private-viewpoints',
    setup(b){
      b.onResolve({filter:/^local:photos$/},()=>({path:'photos',namespace:'local'}));
      b.onLoad({filter:/.*/,namespace:'local'},()=>({contents:JSON.stringify(photos),loader:'json'}));
    }
  }]
});
const js=result.outputFiles[0].text.replaceAll('</script','<\\/script');
const css=readFileSync('style.css','utf8');
const html=readFileSync('index.html','utf8')
  .replace('<link rel="stylesheet" href="./style.css">',()=>`<style>${css}</style>`)
  .replace('<script type="module" src="./src/main.js"></script>',()=>`<script>${js}</script>`);
mkdirSync('docs',{recursive:true});
writeFileSync('docs/index.html',html);
console.log('Ready: docs/index.html', Math.round(Buffer.byteLength(html)/1024),'KiB');
