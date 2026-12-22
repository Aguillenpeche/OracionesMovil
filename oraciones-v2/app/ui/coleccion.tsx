import { useState,useContext } from 'react';
import { newId } from '../datos';
import { byHref } from '../modelo';
import { propia,nombre,useLibro,accesosBase,type Propia } from '../vida';
import { Stars,Estrella } from './paginas';
import { Icon } from './elementos';
import { Confirmar, Elegir } from './hoy';

function Formulario({inicial,hecho,cancelar,carpeta}:{inicial:Propia;hecho:()=>void;cancelar:()=>void;carpeta?:string}){
  const {data,guardar}=useLibro(),v=data.vida;
  const [titulo,titular]=useState(inicial.titulo);
  const [texto,escribir]=useState(inicial.texto);
  const [confirmar,preguntar]=useState(false);
  const existe=v.propias.some(p=>p.id===inicial.id);
  function enviar(){
    const item={id:inicial.id,titulo:titulo.trim(),texto:texto.trim()};
    if(!item.titulo||!item.texto)return;
    const propias=existe?v.propias.map(o=>o.id===item.id?item:o):[item,...v.propias];
    const carpetas=v.carpetas.map(c=>c.id===carpeta?{...c,refs:[propia(item.id),...c.refs]}:c);
    if(guardar({...v,propias,carpetas}))hecho();
  }
  function borrar(){
    const r=propia(inicial.id);
    const propias=v.propias.filter(p=>p.id!==inicial.id);
    const carpetas=v.carpetas.map(c=>({...c,refs:c.refs.filter(x=>x!==r)}));
    const accesos=v.accesos.map((a,i)=>{const rest=a.filter(x=>x!==r);return rest.length?rest:accesosBase[i]});
    const plan=v.plan.map(p=>p.ref===r?{...p,nombre:p.nombre||inicial.titulo,ref:''}:p);
    if(guardar({...v,propias,carpetas,accesos,plan}))hecho();
  }
  return <form className="diario" onSubmit={e=>{e.preventDefault();enviar()}}>
    <h1>{existe?'Editar oración':'Nueva oración'}</h1>
    <label>Título<input required maxLength={120} value={titulo} onChange={e=>titular(e.target.value)} placeholder="Título de la oración"/></label>
    <label>Oración<textarea required maxLength={30000} rows={9} value={texto} onChange={e=>escribir(e.target.value)} placeholder="Escribe o pega el texto aquí"/></label>
    <div className="par"><button className="suave" type="button" onClick={cancelar}>Cancelar</button>
    <button className="dorado" type="submit" disabled={!texto.trim()||!titulo.trim()}>Guardar</button></div>
    {existe&&(confirmar?<Confirmar mensaje="¿Borrar la oración y sus accesos? Las prácticas del plan conservarán su nombre." accion="Borrar" aceptar={borrar} cancelar={()=>preguntar(false)}/>
      :<button className="texto-btn rojo" type="button" onClick={()=>preguntar(true)}>Borrar oración</button>)}
  </form>;
}
export function TextoPropio({id}:{id:string}){
  const {data,ir}=useLibro();
  const actual=data.vida.propias.find(p=>p.id===id);
  if(!actual)return <div className="diario"><p>Esta oración ya no está disponible.</p><a className="texto-btn" href="#favoritas">Volver a Favoritas</a></div>;
  return <article className="diario mioracion">
    <h1>{actual.titulo}</h1><p>{actual.texto}</p>
    <button className="suave ancho" onClick={()=>ir('editar/'+id)}>Editar oración</button>
  </article>
}
export function EditarPropia({id}:{id:string}){
  const {data,ir}=useLibro();
  const actual=data.vida.propias.find(p=>p.id===id);
  if(!actual)return <a className="texto-btn" href="#favoritas">Volver a Favoritas</a>;
  return <Formulario inicial={actual} hecho={()=>ir('favoritas')} cancelar={()=>history.state?.from==='propia'?history.back():ir('propia/'+id)}/>;
}

export function Coleccion({copy}:{copy?:()=>void}){
  const {data,guardar}=useLibro(),v=data.vida;
  const {items}=useContext(Stars);
  const [vista,ver]=useState<string>(history.state?.carpeta||'');
  const [nueva,crear]=useState<Propia|null>(null);
  const [edit,editar]=useState<{id:string;nombre:string;refs:string[]}|null>(null);
  const [confirmar,preguntar]=useState(false);
  const [agregar,agregando]=useState(false);
  const [error,fallo]=useState('');
  const carpeta=v.carpetas.find(c=>c.id===vista);
  const personales=v.propias.map(o=>propia(o.id));
  const refs=carpeta?carpeta.refs:vista==='propias'?personales:[...new Set([...personales,...items,...v.carpetas.flatMap(c=>c.refs)])];
  function mostrar(id:string){
    history.replaceState({...history.state,carpeta:id},'');ver(id);crear(null);editar(null);
    fallo('');preguntar(false);agregando(false);window.scrollTo(0,0);
  }
  if(nueva)return <Formulario inicial={nueva} carpeta={carpeta?.id} hecho={()=>mostrar(vista)} cancelar={()=>mostrar(vista)}/>;
  if(edit){
    const c=edit;
    const existe=v.carpetas.some(f=>f.id===c.id);
    function guardarCarpeta(){
      const nombre=c.nombre.trim();
      if(!nombre)return;
      if(v.carpetas.some(f=>f.id!==c.id&&f.nombre.toLocaleLowerCase()===nombre.toLocaleLowerCase())){
        fallo('Ya tienes una carpeta con ese nombre.');return;
      }
      const lista=existe?v.carpetas.map(f=>f.id===c.id?{...c,nombre}:f):[...v.carpetas,{...c,nombre}];
      if(guardar({...v,carpetas:lista}))mostrar(c.id);
    }
    function quitar(){
      if(guardar({...v,carpetas:v.carpetas.filter(f=>f.id!==c.id)}))mostrar('');
    }
    return <div className="diario">
      <h1>{existe?'Editar carpeta':'Nueva carpeta'}</h1>
      <label>Nombre de la carpeta<input value={c.nombre} maxLength={80} onChange={e=>{editar({...c,nombre:e.target.value});fallo('')}} placeholder="Por ejemplo, Después de comulgar"/></label>
      {error&&<p role="alert">{error}</p>}
      {c.refs.length>0&&<div className="caja">{c.refs.map(r=><div key={r} className="linea"><b>{nombre(r,data)}</b><button type="button" aria-label={'Quitar '+nombre(r,data)} className="icon-btn" onClick={()=>editar({...c,refs:c.refs.filter(x=>x!==r)})}><Icon name="x"/></button></div>)}</div>}
      <button className="texto-btn" aria-expanded={agregar} onClick={()=>agregando(!agregar)}>{agregar?'Cerrar selección':'+ Añadir oración'}</button>
      {agregar&&<Elegir omitir={c.refs} soloLibro alElegir={r=>{editar({...c,refs:[...c.refs,r]});agregando(false)}}/>}
      <div className="par"><button className="suave" onClick={()=>mostrar(vista)}>Cancelar</button>
      <button className="dorado" disabled={!c.nombre.trim()} onClick={guardarCarpeta}>Guardar carpeta</button></div>
      {existe&&(confirmar?<Confirmar mensaje="¿Borrar la carpeta? Las oraciones seguirán en el libro." accion="Borrar" aceptar={quitar} cancelar={()=>preguntar(false)}/>:<button className="texto-btn rojo" onClick={()=>preguntar(true)}>Borrar carpeta</button>)}
    </div>;
  }
  const gestionar=()=>{editar(carpeta||{id:newId(),nombre:'',refs:[]});window.scrollTo(0,0)};
  return <div className="diario">
    <div className="tit-vida"><h1>{carpeta?.nombre||(vista==='propias'?'Mis oraciones':'Guardadas')}</h1>
      <button onClick={gestionar}>{carpeta?'Editar carpeta':'+ Carpeta'}</button></div>
    <div className="filtros" role="group" aria-label="Carpetas">
      {[{id:'',nombre:'Todas'},{id:'propias',nombre:'Propias'}, ...v.carpetas].map(c=><button key={c.id}
        aria-pressed={c.id===(carpeta?.id||(vista==='propias'?'propias':''))} onClick={()=>mostrar(c.id)}>{c.nombre}</button>)}
    </div>
    {refs.length>0?<div className="caja">{refs.map(h=><div key={h} className="linea">
      <a className="vinculo" href={'#'+h}><span>{nombre(h,data)}<small>{byHref.get(h)?.chapter||'Oración propia'}</small></span>{!byHref.has(h)&&<Icon name="chevron-right"/>}</a>
      {byHref.has(h)&&<Estrella href={h} title={nombre(h,data)}/>}
    </div>)}</div>:
      <div className="vacia"><Icon name="book-marked"/><h2>{carpeta?'Carpeta vacía':vista==='propias'?'Tus propias oraciones':'Tus oraciones, a mano'}</h2>
      <p>{carpeta?'Elige oraciones del libro o escribe una propia.':vista==='propias'?'Aquí puedes guardar tus oraciones personales.':'Pulsa la estrella junto a una oración del libro o crea una carpeta para reunir varias.'}</p>
      {carpeta&&<button className="texto-btn" onClick={()=>{gestionar();agregando(true)}}>Añadir del libro</button>}</div>}
    {copy&&<button className="suave ancho" onClick={copy}>Copiar favoritas e intenciones</button>}
    <button className="dorado ancho" onClick={()=>{crear({id:newId(),titulo:'',texto:''});window.scrollTo(0,0)}}>+ Nueva oración</button>
  </div>;
}
