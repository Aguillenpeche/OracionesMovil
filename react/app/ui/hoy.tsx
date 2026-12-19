import { useState, useEffect, type ReactNode } from 'react';
import { fold, formatDate } from '../../../utilidades.js';
import { daily } from '../../../oraciones.js';
import { byHref, book } from '../modelo';
import { newId } from '../datos';
import { useLibro, momentos, accesosBase, nombre, destino, catalogo, especiales, propia, mover, type Practica } from '../vida';
import { Icon, Dibujo } from './elementos';

function hora(){const h=new Date().getHours();return h<5||h>=21?3:h<12?0:h<16?1:2}
function Paisaje({turno:t}:{turno:number}){
  const [sol,cielo,colina,lejos,cerca]=[
    ['#efba62','#ffefd2','#d7ad71','#90a69a','#50736c'],
    ['#f5c46b','#e8f4fa','#9bb9c6','#789b95','#386660'],
    ['#ef9b57','#fce5cd','#dd9975','#b6796c','#744c50'],
    ['#fff0c4','#233957','#526886','#344e70','#142b48'],
  ][t];
  const noche=t===3;
  return <svg className="postal" role="presentation" aria-hidden="true" viewBox="0 0 360 128" preserveAspectRatio="xMaxYMax slice">
    <defs>
      <linearGradient id="luz" x2="0" y2="1"><stop stopColor={cielo}/><stop offset="1" stopColor={noche?'#9998b0':'#fff7e2'}/></linearGradient>
      <linearGradient id="bruma"><stop offset=".13" stopColor={cielo}/><stop offset=".64" stopColor={cielo} stopOpacity="0"/></linearGradient>
    </defs>
    <path d="M0 0H360V128H0Z" fill="url(#luz)"/>
    {noche?<g fill={sol}><path d="M227 18a15 15 0 1 0 15 19 17 17 0 0 1-15-19Z"/>
      {[[170,18],[186,48],[263,31],[279,12],[249,57],[324,25],[352,10],[340,47]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="m0-3 .7 2.4L3 0 .7.6 0 3-.7.6-3 0-.7-.6Z"/>)}</g>:
      <><circle cx={t===2?218:238} cy={[62,29,76][t]} r="22" fill={sol}/>
      <path d="M167 47h38m-19-6h10m112-15h29m-36 5h16M231 71h49" stroke="white" opacity=".8" strokeWidth="2" strokeLinecap="round"/>
      <path d="M264 28q4-1 6 3 2-4 6-4m-19-6q3 0 4 2 2-3 5-3" stroke={cerca} fill="none" strokeLinecap="round"/></>}
    <path d="M0 111Q93 41 156 76T258 70Q304 46 360 70V128H0Z" fill={colina}/>
    <path d="M0 88Q46 60 167 88T283 89L360 70V128H0Z" fill={lejos}/>
    <g fill={cerca}>{[260,268,332,340,349].map((x,i)=><path key={x} transform={'translate('+x+' '+[71,61,72,54,67][i]+')'} d="M-1 35V26Q-8 22 0 0Q8 22 1 26V35Z"/>)}</g>
    <g transform="translate(277 40)">
      <path d="M22 33h21l10 9v20H22Z" fill={noche?'#b89579':'#e0b56c'}/>
      <path d="m18 35 6-7h18l12 12H38Z" fill="#844637"/>
      <path d="M0 54V11h13v23l12-9 13 13v23H0Z" fill={noche?'#d9b786':'#fff2cd'}/>
      <path d="M-2 12 6.5 0 15 12ZM10 37l15-14 16 15-2 2-14-12-13 12Z" fill="#9d5140"/>
      <path d="M6.5 2V-8m-3 4h6" stroke={cerca} strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M4 23V18a2.5 2.5 0 0 1 5 0v5Zm16 34v-9a5 5 0 0 1 10 0v9Z" fill={noche?sol:cerca}/>
      <circle cx="25" cy="36" r="2.6" fill={noche?sol:cerca}/>
    </g>
    <path d="M0 128V96Q71 77 179 110C260 123 278 77 360 98V128Z" fill={cerca}/>
    <path d="M303 96Q279 103 306 109Q326 116 266 128H235Q307 116 293 110Q271 102 303 96" fill={noche?'#928e8b':'#f3d9a5'}/>
    <path d="M0 0H360V128H0Z" fill="url(#bruma)"/>
  </svg>
}

export function Bloque({titulo,children}:{titulo:string;children:ReactNode}){
  return <div className="tit-vida"><h2>{titulo}</h2>{children}</div>
}
export function Atajo({refe}:{refe:string}){
  const {data}=useLibro();
  const g=data.vida.guia;
  const seguir=refe==='rosario'&&g&&!g.final;
  const sub=refe==='rosario'?(seguir?'Misterio '+(g.misterio+1)+' · '+g.cuenta+' de 10':daily(data.day).mystery):'';
  return <a className="atajo" aria-haspopup={refe==='lectura'?'dialog':undefined} href={'#'+(seguir?'guia':destino(refe,data.day))}>
    <span className="medalla">{refe==='rosario'?<Dibujo ico d={book.icons.rosary}/>:refe==='angelus'?<Dibujo ico d={book.icons.angelus}/>:<Icon name={refe==='lectura'?'book-open':'cross'}/>}</span>
    <span>{seguir?'Continuar el Rosario':nombre(refe,data)}{sub&&<small>{sub}</small>}</span><Icon name="chevron-right"/>
  </a>
}

export function Hoy(){
  const {data}=useLibro();
  const [turno,cambiar]=useState(hora);
  const momento=()=>history.state?.elegidoEn===data.day+'-'+hora()?Number(history.state?.momento):NaN;
  const [visto,ver]=useState(()=>momentValid(momento())?momento():turno);
  function momentValid(n:number){return Number.isInteger(n)&&n>=0&&n<4}
  useEffect(()=>{
    function actualizar(){const h=hora();if(h!==turno){cambiar(h);ver(h);history.replaceState({...history.state,momento:h,elegidoEn:data.day+'-'+h},'')}}
    const timer=setInterval(actualizar,30000);document.addEventListener('visibilitychange',actualizar);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',actualizar)};
  },[turno,data.day]);
  function elegir(i:number){ver(i);history.replaceState({...history.state,momento:i,elegidoEn:data.day+'-'+hora()},'')}
  return <div className="portada-nueva">
    <div className={'paisaje franja'+visto}><Paisaje turno={visto}/>
      <div className="tit-hoy"><time dateTime={data.day}>{formatDate(data.day)}</time><h1>{['Por la mañana','Al mediodía','Por la tarde','Por la noche'][visto]}</h1></div>
    </div>
    <div className="momentos" role="group" aria-label="Momento del día">{momentos.map((m,i)=><button type="button" key={m} aria-pressed={i===visto} onClick={()=>elegir(i)}>{m}</button>)}</div>
    <div className="atajos">{data.vida.accesos[visto].map(r=><Atajo key={r} refe={r}/>)}</div>
    <a className="enlace-config" href={'#personalizar/'+visto}><Icon name="settings-2"/>Personalizar accesos</a>
  </div>
}

export function Ordenar({indice,total,nombre:n,onMove,onRemove}:{indice:number;total:number;nombre:string;onMove:(d:number)=>void;onRemove?:()=>void}){
  return <div className="flechas">
    <button type="button" disabled={!indice} aria-label={'Subir '+n} onClick={()=>onMove(-1)}><Icon name="chevron-down"/></button>
    <button type="button" disabled={indice===total-1} aria-label={'Bajar '+n} onClick={()=>onMove(1)}><Icon name="chevron-down"/></button>
    {onRemove&&<button type="button" aria-label={'Quitar '+n} onClick={onRemove}><Icon name="x"/></button>}
  </div>;
}

export function Elegir({omitir=[],soloLibro=false,alElegir}:{omitir?:string[];soloLibro?:boolean;alElegir:(ref:string)=>void}){
  const {data}=useLibro();
  const [q,set]=useState('');
  const opciones=[...new Set([...(soloLibro?[]:especiales),...data.vida.propias.map(o=>propia(o.id)),...data.favorites,...catalogo])]
    .filter(r=>!omitir.includes(r) && fold(nombre(r,data)+' '+(byHref.get(r)?.chapter||'')).includes(fold(q)));
  return <div className="elegir">
    <input type="search" aria-label="Filtrar oraciones" value={q} onChange={e=>set(e.target.value)} placeholder="Buscar por título o capítulo" maxLength={120}/>
    {!opciones.length&&<p>No hay más coincidencias.</p>}
    <div className="lista-opciones">{opciones.map(r=><button type="button" key={r} onClick={()=>alElegir(r)}>
      <span>{nombre(r,data)}<small>{byHref.get(r)?.chapter||(r==='angelus'?'Ángelus o Regina Caeli según el tiempo litúrgico':r.startsWith('propia/')?'Oración propia':'')}</small></span><span aria-hidden="true">+</span>
    </button>)}</div>
  </div>;
}
export function Personalizar({turno}:{turno:number}){
  const {data,guardar,ir}=useLibro();
  const [seleccion,cambiar]=useState(data.vida.accesos[turno]);
  function aplicar(){
    const accesos=data.vida.accesos.map((a,i)=>i===turno?seleccion:a);
    if(guardar({...data.vida,accesos})) {
      if(history.state?.from==='index')history.back();
      else ir('index');
    }
  }
  return <div className="diario">
    <h1>{['Por la mañana','Al mediodía','Por la tarde','Por la noche'][turno]}</h1>
    <p className="ayuda">Elige de una a seis oraciones y ordénalas como prefieras.</p>
    <div className="caja">{seleccion.map((r,i)=><div className="linea" key={r}><b>{nombre(r,data)}</b>
      <Ordenar indice={i} total={seleccion.length} nombre={nombre(r,data)} onMove={delta=>cambiar(mover(seleccion,i,delta))} onRemove={()=>cambiar(seleccion.filter(v=>v!==r))}/></div>)}</div>
    <div className="par"><button className="suave" onClick={()=>cambiar(accesosBase[turno])}>Restablecer</button>
    <button className="dorado" onClick={aplicar} disabled={!seleccion.length}>Guardar</button></div>
    {seleccion.length<6&&<><h2>Añadir acceso</h2><Elegir omitir={seleccion} alElegir={r=>{cambiar([...seleccion,r]);window.scrollTo(0,0)}}/></>}
  </div>
}

export function Plan(){
  const {data,guardar}=useLibro(), v=data.vida;
  const [orden,ordenar]=useState(false);
  const [edicion,editar]=useState<Practica|null>(null);
  const [eliminar,borrar]=useState(false);
  const [busca,buscar]=useState(false);
  const plan=v.plan;
  const guardarPlan=(plan:Practica[])=>guardar({...v,plan});
  function abrir(p:Practica|null){editar(p);borrar(false);buscar(false);window.scrollTo(0,0)}
  if(edicion){
    const p=edicion, existe=plan.some(q=>q.id===p.id);
    function enviar(){
      const nueva={...p,nombre:p.nombre.trim()};
      if(!nueva.nombre&&!p.ref)return;
      if(guardarPlan(existe?plan.map(q=>q.id===p.id?nueva:q):[...plan,nueva]))abrir(null)
    }
    return <div className="diario"><h1>{existe?'Editar práctica':'Nueva práctica'}</h1>
      <label>Nombre de la práctica<input maxLength={120} value={p.nombre} placeholder={nombre(p.ref,data)||'Por ejemplo, visita al Santísimo'} onChange={e=>editar({...p,nombre:e.target.value})}/></label>
      <button className="suave ancho" aria-expanded={busca} onClick={()=>buscar(!busca)}>{p.ref?'Oración vinculada · '+nombre(p.ref,data):'Vincular una oración (opcional)'} <Icon name="chevron-down"/></button>
      {busca&&<Elegir alElegir={ref=>{editar({...p,ref});buscar(false);window.scrollTo(0,0)}}/>}
      {p.ref&&<button className="texto-btn" onClick={()=>editar({...p,ref:''})}>Quitar enlace</button>}
      <div className="par"><button className="suave" onClick={()=>abrir(null)}>Cancelar</button><button className="dorado" disabled={!p.nombre.trim()&&!p.ref} onClick={enviar}>Guardar</button></div>
      {existe&&(eliminar?<Confirmar mensaje="¿Quitar esta práctica del plan?" cancelar={()=>borrar(false)} aceptar={()=>{if(guardarPlan(plan.filter(q=>q.id!==p.id)))abrir(null)}}/>:<button className="texto-btn rojo" onClick={()=>borrar(true)}>Quitar del plan</button>)}
    </div>;
  }
  return <div className="diario">
    <div className="tit-vida"><h1>{orden?'Editar mi plan':'Hoy'}</h1>{plan.length>0&&<button onClick={()=>ordenar(!orden)}>{orden?'Listo':'Editar plan'}</button>}</div>
    <p className="ayuda">{orden?'Toca el nombre para editarlo o usa las flechas para cambiar el orden.':formatDate(data.day,true)}</p>
    {plan.length>0?<div className="caja">{plan.map((p,i)=>{
      const n=p.nombre||nombre(p.ref,data);
      const marcar=()=>guardarPlan(plan.map(q=>q.id===p.id?{...q,hecha:!q.hecha}:q));
      return <div key={p.id} className="linea">
        {orden?<><button className="vinculo" onClick={()=>abrir(p)}>{n}</button><Ordenar nombre={n} indice={i} total={plan.length} onMove={d=>guardarPlan(mover(plan,i,d))}/></>:<>
          <button type="button" className="marcar" aria-label={n} aria-pressed={p.hecha} onClick={marcar}><span>{p.hecha&&<Icon name="check"/>}</span></button>
          {p.ref?<a className="vinculo" aria-haspopup={p.ref==='lectura'?'dialog':undefined} href={'#'+destino(p.ref,data.day)}>{n}<Icon name="chevron-right"/></a>:<button className="vinculo" onClick={marcar}>{n}</button>}
        </>}
      </div>
    })}</div>:<p>Añade tu primera práctica para empezar.</p>}
    <button className="suave ancho" onClick={()=>abrir({id:newId(),nombre:'',ref:'',hecha:false})}>+ Añadir práctica</button>
    <p className="ayuda pie">Cada mañana encontrarás tu plan en el mismo orden, con las casillas en blanco.</p>
  </div>
}
export function Confirmar({mensaje,aceptar,cancelar,accion='Quitar'}:{mensaje:string;aceptar:()=>void;cancelar:()=>void;accion?:string}){
  return <div className="confirmar" role="group" aria-label={mensaje}><p>{mensaje}</p><div className="par"><button type="button" className="suave" onClick={cancelar}>Cancelar</button><button type="button" className="suave rojo" onClick={aceptar}>{accion}</button></div></div>
}
