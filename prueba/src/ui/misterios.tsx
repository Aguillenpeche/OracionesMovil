import { useState } from 'react';
import { daily } from '../../../oraciones.js';
import { formatDate } from '../../../utilidades.js';
import { book } from '../modelo';
import { useLibro,type Guia } from '../vida';
import { meditaciones } from '../meditaciones';
import { Confirmar } from './hoy';
import { Icon,Dibujo } from './elementos';

function hoy(d:string){return book.rosary.findIndex(x=>x.href===daily(d).anchor)}
function empezar(grupo:number,dia:string):Guia{
  return {grupo,dia,misterio:0,cuenta:0,intenciones:['','','','',''],final:false};
}
export function Rosario(){
  const {data,ir,guardar}=useLibro();
  const v=data.vida,g=v.guia,dia=hoy(data.day);
  const [nuevo,pedir]=useState<number|null>(null);
  function abrir(grupo:number){
    if(guardar({...v,guia:empezar(grupo,data.day)})){pedir(null);ir('guia')}
  }
  function iniciar(grupo:number){
    if(g&&!g.final&&(g.misterio||g.cuenta||g.intenciones.some(Boolean))){pedir(grupo);window.scrollTo(0,0)}
    else abrir(grupo);
  }
  return <div className="diario portada-rosario">
    <div className="cartela">
      <Dibujo ico d={book.icons.rosary}/><time dateTime={data.day}>{formatDate(data.day)}</time>
      <h1>{daily(data.day).mystery}</h1>
      {nuevo!==null?<Confirmar mensaje={'¿Empezar los '+book.rosary[nuevo].title.toLowerCase()+' y sustituir el Rosario en curso?'} aceptar={()=>abrir(nuevo)} cancelar={()=>pedir(null)} accion="Empezar"/>:<>
        {g&&!g.final&&<><p>{book.rosary[g.grupo].title} · {g.misterio+1}.º misterio · {g.cuenta}/10</p>
        <a className="dorado ancho" href="#guia">Continuar el Rosario <Icon name="chevron-right"/></a></>}
        <button className={g&&!g.final?'texto-btn':'dorado ancho'} onClick={()=>iniciar(dia)}>{g&&!g.final?'Empezar el de hoy':'Rezar el Rosario'} <Icon name="chevron-right"/></button>
        {g?.final&&<a href={'#'+book.ending} className="texto-btn">Volver a las oraciones finales</a>}
      </>}
    </div>
    <h2>Elegir los misterios</h2>
    <div className="caja">{book.rosary.slice(0,4).map((m,i)=><div className={'linea'+(i===dia?' hoy-elegido':'')} key={i}>
      <button className="vinculo" onClick={()=>g&&!g.final&&g.grupo===i?ir('guia'):iniciar(i)}><span>{m.title}<small>{m.hint}</small></span><Icon name="chevron-right"/></button>
    </div>)}</div>
    <h2>Para rezarlo</h2>
    <div className="caja">{book.rosary.slice(4).map(m=><div className="linea" key={m.href}><a className="vinculo" href={'#'+m.href}>{m.title}<Icon name="chevron-right"/></a></div>)}</div>
  </div>
}
function Pasaje({grupo,misterio}:{grupo:number;misterio:number}){
  const [cita,pasaje,oracion]=meditaciones[grupo][misterio];
  const m=book.mysteries[grupo][misterio];
  return <article className="contemplar">
    <h1>{m.title.replace(/\.$/,'')}</h1>
    <p className="cita">{cita} <span>· Paráfrasis</span></p>
    <p>{pasaje}</p>
    <p className="plegaria">{oracion}</p>
    <p className="fruto-guia"><b>Fruto</b> {m.fruit}</p>
  </article>
}
export function Lectura(){
  const {data}=useLibro();
  const grupo=hoy(data.day),misterio=Math.floor(Date.parse(data.day)/86400000)%5;
  return <div className="diario lectura-dia"><p className="rotulo">{formatDate(data.day,true)}</p>
    <Pasaje grupo={grupo} misterio={misterio}/><a href="#rosario" className="suave ancho">Santo Rosario <Icon name="chevron-right"/></a>
  </div>
}
export function Misterio(){
  const {data,guardar,ir}=useLibro(),v=data.vida;
  const g=v.guia||empezar(hoy(data.day),data.day);
  const {grupo,misterio,cuenta}=g;
  const [ofrece,ofrecer]=useState(false);
  const intencion=data.intentions.find(x=>x.id===g.intenciones[misterio]);
  function cambiar(delta:Partial<Guia>){
    const ok=guardar({...v,guia:{...g,final:false,...delta}});
    if(ok&&delta.misterio!==undefined){ofrecer(false);window.scrollTo(0,0)}
    return ok;
  }
  function asignar(id:string){
    const intenciones=g.intenciones.map((x,i)=>misterio===i?id:x);
    if(cambiar({intenciones}))ofrecer(false);
  }
  function avanzar(){
    if(cuenta<10)cambiar({cuenta:cuenta+1});
    else if(misterio<4)cambiar({misterio:misterio+1,cuenta:0});
    else if(cambiar({final:true}))ir(book.ending);
  }
  return <div className="diario guia-rosario">
    <div className="avance"><span>{['Gozosos','Luminosos','Dolorosos','Gloriosos'][grupo]} · Misterio {misterio+1} de 5</span>
      <span className="cinco" aria-hidden="true">{Array.from({length:5},(_,i)=><i key={i} className={i<=misterio?'hecho':''}/>)}</span>
    </div>
    <Pasaje grupo={grupo} misterio={misterio}/>
    <div className="ofrecer">
      <button className="suave ancho" aria-expanded={ofrece} onClick={()=>ofrecer(!ofrece)}>
        <Dibujo ico d={book.tabs.find(t=>t.href==='intenciones')!.d}/>{intencion?'Por '+intencion.n:'Ofrecer este misterio'}<Icon name="chevron-down"/>
      </button>
      {ofrece&&<div className="lista-opciones">
        {data.intentions.map(x=><button key={x.id} onClick={()=>asignar(x.id)}><span>{x.n}{x.i&&<small>{x.i}</small>}</span>{x.id===intencion?.id&&<Icon name="check"/>}</button>)}
        {intencion&&<button onClick={()=>asignar('')}>Quitar intención de este misterio</button>}
        <a className="texto-btn" href="#intenciones">+ Añadir intención</a>
      </div>}
    </div>
    <div className="rezar">
      <div className="cuentas" aria-hidden="true">{Array.from({length:10},(_,i)=><span key={i} className={i<cuenta?'rezada':''}/>)}</div>
      <p role="status">{cuenta===10?'10 de 10 · Reza el Gloria':cuenta+' de 10 avemarías'}</p>
      <div className="control">
        <button className="paso" aria-label="Retroceder una cuenta" disabled={!misterio&&!cuenta}
          onClick={()=>cambiar(cuenta?{cuenta:cuenta-1}:{misterio:misterio-1,cuenta:10})}><Icon name="chevron-left"/></button>
        <button className="sumar" onClick={avanzar}>{cuenta<10?'Ave María':misterio===4?'Oraciones finales':'Siguiente misterio'}</button>
      </div>
      <p className="ayuda">{cuenta===10?'Al terminar el Gloria, pulsa para continuar.':cuenta?'Pulsa una vez por cada avemaría. La flecha deshace la última cuenta.':'Reza el padrenuestro y pulsa una vez por cada avemaría.'}</p>
    </div>
    <a className="texto-btn" href={'#'+book.rosary[grupo].href}>Ver los cinco misterios</a>
    <a className="texto-btn" href="#rosario">Elegir otro Rosario</a>
  </div>;
}
