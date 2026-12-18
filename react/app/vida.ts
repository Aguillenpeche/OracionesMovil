import { createContext, useContext } from 'react';
import { daily } from '../../oraciones.js';
import { byHref, book } from './modelo';
import type { Personal } from './datos';

export const momentos=['Mañana','Mediodía','Tarde','Noche'];
import { propia } from './vidaDatos';
export { accesosBase, propia, especiales, type Guia, type Propia, type Practica, type Vida } from './vidaDatos';
import type { Vida } from './vidaDatos';

export function destino(ref:string,dia:string) {
  return ref==='angelus'?'c09/c09-h'+(daily(dia).paschal?2:1):ref;
}
export function nombre(ref:string,d:Personal){
  if(ref==='rosario')return 'Santo Rosario';
  if(ref==='lectura')return 'Lectura espiritual';
  if(ref==='intenciones')return 'Mis intenciones';
  if(ref==='c12/c12-h1')return 'Examen de conciencia';
  if(ref.startsWith('propia/'))return d.vida.propias.find(p=>propia(p.id)===ref)?.titulo||'Oración personal';
  return byHref.get(destino(ref,d.day))?.title||'';
}
export const catalogo=book.catalogue.map(x=>x.href);
export function mover<T>(items:T[],i:number,delta:number) {
  const copia=[...items]; copia.splice(i+delta,0,...copia.splice(i,1));return copia;
}
export const Contexto=createContext<{data:Personal;guardar:(v:Vida)=>boolean;ir:(path:string)=>void;aviso:(s:string)=>void} | null>(null);
export const useLibro=()=>useContext(Contexto)!;

