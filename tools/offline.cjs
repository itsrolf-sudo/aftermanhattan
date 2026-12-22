// Run with Node and esbuild to make a single-file, network-free game.
const esbuild=require('esbuild'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../dist')
const file=(name,encoding='utf8')=>fs.readFileSync(path.join(root,name),encoding)
const data=(name,type)=>'data:'+type+';base64,'+file(name,'base64')
const assets=Object.fromEntries(fs.readdirSync(path.join(root,'assets')).map(name=>{
  const url='assets/'+name
  return [url,data(url,'image/webp')]
}))
const tracks=fs.readdirSync(path.join(root,'audio')).filter(s=>s.endsWith('.mp3'))
for(const name of tracks)assets['audio/'+name]=data('audio/'+name,'audio/mpeg')
const css=['interface.css','title.css'].map(s=>file(s)).join('\n').replace(/url\('(fonts\/[^']+\.woff2)'\)/g,(_,name)=>"url('"+data(name,'font/woff2')+"')")
const licenseFiles=fs.readdirSync(path.join(root,'fonts')).filter(s=>s.endsWith('.txt')).map(s=>'fonts/'+s)
const licenses=[...fs.readdirSync(root).filter(s=>s.endsWith('.txt')),...licenseFiles].map(name=>file(name)).join('\n')
// A separate, opt-in hardware test uses the same bundle and surface
// queue. The normal game includes neither the benchmark nor its UI.
const check=process.argv[3]==='--device'
const entry=check?'../tests/device-route.js':'./boot.js'
const inline=esbuild.buildSync({
  bundle:true,write:false,format:'iife',minify:true,legalComments:'inline',target:'es2020',platform:'browser',
  alias:{three:path.join(root,'three.module.min.js')},
  stdin:{
    contents:"import * as T from 'three';T.DefaultLoadingManager.setURLModifier(u=>assetData[u]||u);import('"+entry+"')",
    resolveDir:root
  }
}).outputFiles[0].text
const code='<script>/*\n'+licenses+'\n*/\nconst assetData='+JSON.stringify(assets)+';\n'+inline.replace(/<\/script/gi,'<\\/script')+'\n</script>'
const html=file(check?'../tests/device-route.html':'index.html').replace(/<script type="importmap">.+?<\/script>/,'')
  .replace(/<link rel="preload" [^>]+>/g,'').replace('<link rel="stylesheet" href="title.css">','')
  .replace('<link rel="stylesheet" href="interface.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="boot.js"></script>',()=>code)
if(html.includes('src="boot.js"')||html.includes('type="module"')||
   (html.match(/data:image\/webp/g)||[]).length<Object.keys(assets).length-tracks.length||
   (html.match(/data:audio\/mpeg/g)||[]).length!==tracks.length||
   (html.match(/data:font\/woff2/g)||[]).length!==4)throw Error('Missing inline assets')
const target=process.argv[2]||'After-Manhattan.html'
fs.writeFileSync(target,html)
console.log('Saved',target,Buffer.byteLength(html),'bytes')
