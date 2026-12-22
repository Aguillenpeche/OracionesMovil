import { BotonAa } from './menus/Menus';
import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { audio, book, type DialogName } from '../app/modelo';
import { Icon, Dibujo } from '../app/ui/elementos';
import { Cabecera as CabeceraLibro } from '../app/ui/barras';
import type { useVoice } from '../app/ui/voz';

export function Cabecera({title,back,panel,toggle,open}:ComponentProps<typeof CabeceraLibro>) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const actualizar = () => ref.current?.classList.toggle('con-sombra',scrollY > 8);
    actualizar();
    window.addEventListener('scroll',actualizar,{passive:true});
    return () => window.removeEventListener('scroll',actualizar);
  },[title]);
  return <header id="barra" className={'cab-libro'+(!back?' es-inicio':'')} ref={ref}>
    <div>
      {back ? <>
        <a className="back" href={'#'+back[0]} aria-label="Volver" onClick={e=>{
          if(history.state?.from && (title==='Ajustes' || history.state.from==='ajustes')){
            e.preventDefault(); history.back();
          }
        }}><Icon name="chevron-left"/></a>
        <span className="tit-centro">{title}</span>
      </> : <a className="marca-libro" href="#index" aria-label="Libro de oraciones, portada">
        <svg viewBox="10 2 80 88" aria-hidden="true" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 44C42 38 30 37 17 39v39c13-2 25-1 33 5 8-6 20-7 33-5V39c-13-2-25-1-33 5Zm0 0v39" strokeWidth="7.5"/>
          <path d="M50 8v22m-8-15h16" stroke="var(--oro-cruz)" strokeWidth="7"/>
        </svg>
        <span>Libro de oraciones</span>
      </a>}
      <BotonAa abierto={panel} abrir={toggle}/>
      <button onClick={()=>open('more')} aria-label="Más opciones" aria-haspopup="dialog"><Icon name="ellipsis"/></button>
    </div>
  </header>
}

type Props={
  page:string;
  reading:boolean;
  focus:boolean;
  toggle:()=>void;
  open:(d:DialogName)=>void;
  voice:ReturnType<typeof useVoice>;
};
const tabs=book.tabs.map(t=>t.href==='index'
  ? {href:t.href,title:'Hoy',d:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z'}
  : t);
export function Navegacion({page,reading,focus,toggle,open,voice}:Props) {
  const tab=page==='guia' || page==='c10' ? 'rosario'
    : page==='editar'||page==='propia' ? 'favoritas'
    : reading||page==='plan'||page==='personalizar'||page==='ajustes' ? 'index' : page;
  const indice=tabs.findIndex(t=>t.href===tab);
  const propia=page==='propia';
  const suena=voice.playback!=='idle';
  return <>
    <nav className="tabs es-tabs" hidden={reading} aria-label="Secciones">
      <span className="indicador" aria-hidden="true" data-tab={tab}
        style={{transform:`translateX(calc(${100*indice/tabs.length}% + var(--desfase)))`}}/>
      {tabs.map(({href,d,title})=><a key={href} href={'#'+href} aria-current={href===tab?'page':undefined}>
        <Dibujo d={d}/><span>{title}</span>
      </a>)}
    </nav>
    <div className="modo barra-rezo" role="group" aria-label="Lectura" hidden={!reading||suena}>
      {propia ? <a href="#favoritas"><Dibujo ico d={tabs.find(t=>t.href==='favoritas')!.d}/>Favoritas</a>
        : <button onClick={()=>open('jump')} aria-label="Índice del capítulo"><Icon name="list"/>Índice</button>}
      <button id="focus" hidden={!reading} onClick={toggle} aria-pressed={focus}
        aria-label={focus?'Salir del modo En oración':'En oración'}>
        <Dibujo ico d={book.icons.focus}/>En oración
      </button>
      {!propia && audio && <button onClick={()=>voice.player.play()} aria-label="Escuchar esta oración">
        <Icon name="volume-2"/>Escuchar
      </button>}
    </div>
  </>;
}

export function EnlaceMenu({to,children}:{to:string;children:React.ReactNode}) {
  const d=book.tabs.find(t=>t.href===to)?.d;
  return <a className="indice-link" href={'#'+to}>
    {d?<Dibujo ico d={d}/>:<Icon name={to==='ajustes'?'settings-2':to==='plan'?'calendar-check':to==='guia'?'list':'bookmark'}/>}
    <span>{children}</span><Icon name="chevron-right"/>
  </a>;
}
