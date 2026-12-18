// Desde la raíz del proyecto: node prueba/compilar.mjs (dependencias de react/ instaladas).
// Combina las fuentes comunes con la vista previa en una carpeta temporal.
// No modifica los archivos publicados de ninguna de las dos ediciones estables.
import { readFileSync as read, writeFileSync as write, cpSync, mkdtempSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from '../react/node_modules/vite/dist/node/index.js';

const out = fileURLToPath(new URL('.',import.meta.url));
process.chdir(resolve(out,'../react'));
const tmp=mkdtempSync(resolve('.vista-'));
const dist=join(tmp,'dist');
const text=p=>read(p,'utf8');
try {
  const root=tmp;
  cpSync('app',root,{recursive:true,filter:f=>!/^app[\\/](public|generado)([\\/]|$)/.test(f)});
  cpSync(join(out,'src'),root,{recursive:true});
  mkdirSync(join(root,'generado'),{recursive:true});
  const html=text('index.html');
  const ruta=html.match(/\.\/assets\/oraciones-[\w-]+\.js/)?.[0];
  if(!ruta) throw Error('Falta el libro de la edición base');
  const modulo=await import(pathToFileURL(resolve(ruta)));
  const libro=Object.values(modulo).find(v=>typeof v==='string' && v.startsWith('{"chapters":'));
  if(!libro||JSON.parse(libro).mysteries.flat().length!==20)throw Error('Revisar el catálogo');
  write(join(root,'generado/libro.json'),libro);
  const pagina=html
    .replace(/<script type="module"[^>]*><\/script>|<link rel="(?:modulepreload|preload|stylesheet)"[^>]*>/g,'')
    .replace(/href="(?:\.\/)?arranque-blanco-/g,'href="../react/arranque-blanco-')
    .replace('<title>Libro de oraciones</title>','<meta name="robots" content="noindex,nofollow"><title>Libro de oraciones · Prueba</title>')
    .replace('content="Oraciones"','content="Orac. prueba"')
    .replace('</body>','<script type="module" src="./main.tsx"></script></body>');
  write(join(root,'index.html'),pagina);
  write(join(root,'tsconfig.json'),JSON.stringify({...JSON.parse(text('tsconfig.json')),include:['*.ts','*.tsx','ui/**/*']}));
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--project',root],{stdio:'inherit'});
  await build({root,configFile:false,base:'./',publicDir:false,
    build:{outDir:dist,assetsInlineLimit:0,target:['es2022','safari16'],
      rollupOptions:{output:{manualChunks(id){
        if(id.includes('/node_modules/'))return 'react';
        if(id.includes('/generado/libro.json'))return 'oraciones';
      }}}}});
  const manifest={...JSON.parse(text('manifest.webmanifest')),name:'Libro de oraciones · Prueba',short_name:'Orac. prueba',id:'./',scope:'./',start_url:'./'};
  write(join(dist,'manifest.webmanifest'),JSON.stringify(manifest,null,2)+'\n');
  for(const name of new Set(['iphone-180.png',...manifest.icons.map(i=>i.src)])) cpSync(name,join(dist,name));
  const files=readdirSync(dist,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>join(e.parentPath,e.name).slice(dist.length+1).replaceAll('\\','/')).sort();
  const sw=text('scripts/sw.js');
  const hash=createHash('sha256').update(sw);
  for(const path of files)hash.update(path).update(read(join(dist,path)));
  const urls=files.map(f=>f==='index.html'?'./':f);
  write(join(dist,'sw.js'),sw.replace('__HASH__',hash.digest('hex').slice(0,16)).replace('__FILES__',JSON.stringify(urls)));
  cpSync(dist,out,{recursive:true});
  console.log('Preparada la vista previa en prueba/');
} finally { rmSync(tmp,{recursive:true,force:true}); }
