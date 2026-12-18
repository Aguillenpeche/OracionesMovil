import { useMemo, type ReactNode } from 'react';
import { fold } from '../../../utilidades.js';
import { book,type NodeData } from '../modelo';
import { propia,useLibro,type Propia } from '../vida';
import { Icon } from './elementos';

type Bloque={texto:string;href:string};
type Ficha={titulo:string;href:string;capitulo:string;bloques:Bloque[]};
function texto(n:NodeData):string{
  return typeof n==='string'?n:n[0]==='br'?' ':n[2].map(texto).join('');
}
function original(s:string){return s.replace(/[\u00ad℣℟]/g,'').replace(/\s+/g,' ').trim()}
function extraer(){
  const fichas:Ficha[]=book.catalogue.map(e=>({titulo:e.title,href:e.href,capitulo:e.chapter,bloques:[]}));
  function recorrer(n:NodeData){
    if(typeof n==='string')return;
    const [,a,hijos]=n, id=Number(a['data-block']);
    if(Number.isInteger(id)&&fichas[id]){
      const linea=original(texto(n)), f=fichas[id];
      if(linea&&fold(linea)!==fold(f.titulo)){
        const href=a.id?book.catalogue[id].key+'/'+a.id:f.href;
        f.bloques.push({texto:linea,href});
      }
    }
    hijos.forEach(recorrer);
  }
  Object.values(book.chapters).forEach(c=>recorrer(c.body));
  return fichas;
}
let base:Ficha[]|undefined;
function indice(propias:Propia[]){
  base??=extraer();
  return [...base,...propias.map(p=>({titulo:p.titulo,href:propia(p.id),capitulo:'Oración propia',
    bloques:[{texto:original(p.texto),href:propia(p.id)}]}))].map(f=>({...f,n:fold(f.titulo),lineas:f.bloques.map(b=>fold(b.texto))}));
}
function resaltar(s:string,palabras:string[],recortar=false){
  const palabrasTexto=Array.from(s.matchAll(/[\p{L}\d\p{M}]+/gu));
  const indices=palabrasTexto.filter(t=>palabras.some(w=>fold(t[0]).startsWith(w)));
  const inicio=indices[0]?.index??0;
  let a=recortar?Math.max(0,inicio-38):0,b=recortar?Math.min(s.length,a+142):s.length;
  if(a>0)while(a<inicio&&s[a-1]!==' ')a++;
  if(b<s.length)while(b>a+80&&s[b]!==' ')b--;
  const partes:ReactNode[]=[a?'…':''];let pos=a;
  for(const hit of indices){
    const i=hit.index!;
    if(i<a||i>=b)continue;
    partes.push(s.slice(pos,i),<mark key={i}>{hit[0]}</mark>);
    pos=i+hit[0].length;
  }
  partes.push(s.slice(pos,b),b<s.length?'…':'');
  return partes;
}
export function Resultados({term}:{term:string}){
  const {data}=useLibro();
  const fichas=useMemo(()=>indice(data.vida.propias),[data.vida.propias]);
  const palabras=term.split(' '),frase=' '+term+' ';
  const relevantes=palabras.filter(t=>!['de','el','la','en','a','al','las','los','del','y','con','por'].includes(t));
  const claves=relevantes.length?relevantes:palabras;
  const exacta=(s:string)=>(' '+s+' ').includes(frase);
  const parcial=(s:string)=>claves.every(t=>(' '+s).includes(' '+t));
  const hits=fichas.flatMap(f=>{
    let rango=f.n===term?0:exacta(f.n)?1:f.n.startsWith(term)?2:9;
    let i=f.lineas.findIndex(exacta);
    if(i>=0)rango=Math.min(rango,3);
    if(rango===9&&parcial(f.n))rango=4;
    if(i<0)i=f.lineas.findIndex(parcial);
    if(i>=0)rango=Math.min(rango,5);
    if(rango===9)return [];
    const b=f.bloques[i]||f.bloques[0];
    return [{...f,rango,b}];
  }).sort((a,b)=>a.rango-b.rango);
  const mostrar=hits.some(h=>h.rango===0)?hits.filter(h=>h.rango<=3):hits;
  return <div id="res" aria-live="polite">
    {mostrar.length?<><h2 className="lh">{mostrar.length} {mostrar.length===1?'resultado':'resultados'}</h2>
      <div className="list resultados">{mostrar.map(({titulo,href,capitulo,b,rango})=>
        <a key={href} href={'#'+((rango===3||rango===5)&&b?b.href:href)} className="row">
          <span className="t">{resaltar(titulo,claves)}<small>{capitulo}</small>
          {b&&<span className="extracto">{resaltar(b.texto,claves,true)}</span>}</span><Icon name="chevron-right"/>
        </a>)}</div></>:<div className="vacia"><Icon name="search"/><h2>Sin resultados</h2><p>Prueba con el título o con unas palabras de la oración.</p></div>}
  </div>
}
