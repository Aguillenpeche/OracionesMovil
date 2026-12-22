import { useEffect, useState, type ReactNode } from 'react';
import { book, paths } from '../app/modelo';
import { Icon, Dibujo } from '../app/ui/elementos';
import { momentos, nombre, destino } from '../app/vida';
import type { Personal } from '../app/datos';
import { formatDate } from '../../utilidades.js';
import { daily } from '../../oraciones.js';

const titulos=['Por la mañana','Al mediodía','Por la tarde','Por la noche'];
const signos=[
  'M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M3 10l1.5 1.5M21 10l-1.5 1.5M12 8V2m-3 3 3-3 3 3',
  'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8',
  'M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M3 10l1.5 1.5M21 10l-1.5 1.5M12 2v6m-3-3 3 3 3-3',
  'M20.7 14.2A9 9 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9ZM17.5 2.5v5M15 5h5',
];
const flecha='M3 12h17M13 5l7 7-7 7';
const capitulos=book.home.filter(c=>c.href!=='buscar');
function franja(){
  const h=new Date().getHours();
  return h<5||h>=21 ? 3 : h<12 ? 0 : h<16 ? 1 : 2;
}
// Mantener la elección manual al volver de una oración. Caduca con la franja.
let elegido:{dia:string;actual:number;valor:number}|undefined;
function useMomento(dia:string) {
  const actual=franja();
  const [valor,ver]=useState(()=>elegido?.dia===dia && elegido.actual===actual ? elegido.valor : actual);
  useEffect(()=>{
    function comprobar(){
      const ahora=franja();
      if(elegido?.dia!==dia||elegido.actual!==ahora){
        elegido={dia,actual:ahora,valor:ahora};ver(ahora);
      }
    }
    comprobar();
    const id=window.setInterval(comprobar,30000);
    document.addEventListener('visibilitychange',comprobar);
    return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',comprobar)};
  },[dia]);
  return [valor,(n:number)=>{elegido={dia,actual:franja(),valor:n};ver(n)}] as const;
}

function Fila({href,icono,titulo,detalle,extra}:{
  href:string;icono:ReactNode;titulo:string;detalle?:string;extra?:ReactNode;
}){
  return <a className="entrada" href={'#'+href} aria-haspopup={href==='lectura'?'dialog':undefined}>
    <span className="simbolo" aria-hidden="true">{icono}</span>
    <span>{titulo}{detalle && <small>{detalle}</small>}</span>
    {extra}
    <Icon name="chevron-right"/>
  </a>;
}

function Acceso({id,data,principal=false}:{id:string;data:Personal;principal?:boolean}){
  const g=data.vida.guia;
  const sigue=id==='rosario'&&g&&!g.final;
  const href=sigue?'guia':destino(id,data.day);
  const titulo=sigue?'Continuar el Rosario':nombre(id,data);
  const detalle=id==='rosario'?(sigue?'Misterio '+(g.misterio+1)+' · '+g.cuenta+' de 10':daily(data.day).mystery):'';
  const d=id==='rosario'? book.icons.rosary :id==='angelus'?book.icons.angelus :paths.get(id);
  const icono=d ? <Dibujo ico d={d}/> : <Icon name={id==='c12/c12-h1' ? 'list' : id==='lectura'||principal?'book-open':'cross'}/>;
  if(!principal)return <Fila href={href} titulo={titulo} icono={icono} detalle={detalle}/>;
  return <a className="principal-rezo" href={'#'+href} aria-haspopup={href==='lectura'?'dialog':undefined}>
    {icono}<span>{titulo}{detalle&&<small>{detalle}</small>}</span><Dibujo ico d={flecha}/>
  </a>;
}

function Progreso({hechas,total}:{hechas:number;total:number}){
  return <svg className="progreso-dia" aria-hidden="true" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="13" stroke="var(--line)" strokeWidth="3"/>
    {hechas>0&&<circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="3"
        strokeLinecap="round" pathLength="100" strokeDasharray={100*hechas/total+' 100'} transform="rotate(-90 16 16)"/>}
    {hechas<total&&<text x="16" y="16" dy=".36em" textAnchor="middle" fill="currentColor"
      fontSize="12" fontWeight="760">{hechas}</text>}
    {hechas===total&&<path d="m10.5 16 3.8 3.8 7.6-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>;
}

type Props={data:Personal; resume?:{mark:string;title:string}|null;install?:()=>void};
export function Portada({data,resume,install}:Props){
  const [momento,elegir]=useMomento(data.day);
  const {accesos,plan,guia}=data.vida;
  const lista=accesos[momento];
  const hechas=plan.filter(p=>p.hecha).length;
  const intenciones=data.intentions.length;
  return <div className="hoy-libro" data-turno={momento}>
    <time dateTime={data.day}>{formatDate(data.day)}</time>
    <h1 className="titular" aria-live="polite">{titulos[momento]}</h1>
    <div className="franjas" role="group" aria-label="Momento del día">
      <span className="raya" aria-hidden="true" style={{transform:'translateX('+momento*25+'%)'}}/>
      {momentos.map((m,i)=><button type="button" key={m} aria-pressed={momento===i} onClick={()=>elegir(i)}>
        <Dibujo ico d={signos[i]}/>{m}
      </button>)}
    </div>
    <div className="oraciones-franja" key={momento}>
      <div className="destacada">
        <Acceso data={data} id={lista[0]} principal/>
        <a className="personalizar" href={'#personalizar/'+momento} aria-label="Personalizar accesos" title="Personalizar accesos"><Icon name="settings-2"/></a>
      </div>
      <div className="filas">{lista.slice(1).map(id=><Acceso key={id} id={id} data={data}/>)}</div>
    </div>
    <div className="grupo-dia">
      <div className="rotulo"><h2>Mi día</h2>
        <button onClick={()=>{
          const indice=document.getElementById('capitulos');
          indice?.focus({preventScroll:true});
          indice?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }}>Ver capítulos<Icon name="chevron-down"/></button>
      </div>
      <div className="filas">
        {guia&&!guia.final&&!lista.includes('rosario')&&<Acceso id="rosario" data={data}/>}
        {resume&&<Fila href={resume.mark} icono={<Icon name="bookmark"/>} titulo="Continuar leyendo" detalle={resume.title}/>}
        <Fila href="plan" icono={<Icon name="calendar-check"/>} titulo="Mi plan de vida"
          detalle={!plan.length?'Añadir prácticas':hechas===plan.length?'Completado por hoy':hechas+' de '+plan.length+(plan.length===1?' práctica':' prácticas')}
          extra={plan.length>0?<Progreso hechas={hechas} total={plan.length}/>:null}/>
        {!lista.includes('intenciones')&&<Fila href="intenciones" icono={<Dibujo ico d={paths.get('intenciones')!}/>}
          titulo="Mis intenciones" detalle={!intenciones?'Personas por las que rezar':data.done.length===intenciones?'Has rezado por todas':data.done.length+' de '+intenciones+' hoy'}/>}
      </div>
    </div>
    <div className="rotulo" id="capitulos" tabIndex={-1}>
      <h2>Por capítulos</h2><a href="#buscar">Índice A–Z</a>
    </div>
    <div className="filas capitulos">
      {capitulos.map(c=><Fila key={c.href} href={c.href} icono={c.number} titulo={c.title}/>)}
    </div>
    {install&&<button className="abrir-instalar" onClick={install}><Icon name="download"/>Instalación y uso sin conexión</button>}
  </div>;
}
