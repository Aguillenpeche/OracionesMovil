export const accesosBase=[
  ['c02/c02-h1','c02/c02-h2'], ['angelus','c02/c02-h3'],
  ['rosario','lectura'], ['c12/c12-h1','c02/c02-h9'],
];
export type Propia={ id:string; titulo:string; texto:string };
type Carpeta={ id:string; nombre:string; refs:string[] };
export type Practica={ id:string; nombre:string; ref:string; hecha:boolean };
export type Guia={grupo:number; misterio:number; cuenta:number; dia:string; intenciones:string[]; final:boolean};
export type Vida={ accesos:string[][]; plan:Practica[]; propias:Propia[]; carpetas:Carpeta[]; guia:Guia|null };
export function inicioVida():Vida{
  return {accesos:accesosBase.map(a=>[...a]),plan:['c02/c02-h1','angelus','rosario','c12/c12-h1']
    .map((ref,i)=>({ref,id:'p'+i,nombre:'',hecha:false})),propias:[],carpetas:[],guia:null};
}
export function nuevoDia(v:Vida):Vida{
  return {...v,plan:v.plan.map(p=>({...p,hecha:false}))};
}
export const propia=(id:string)=>'propia/'+id;
export const especiales=['angelus','rosario','lectura','intenciones'];

// Reconstruye únicamente las propiedades admitidas. Las copias anteriores no tenían plan de vida.
export function validarVida(x:any,valid:ReadonlySet<string>):Vida {
  if(x==null)return inicioVida();
  function exigir(b:unknown){if(!b)throw Error('Datos personales incompletos')}
  function cadena(s:any,max:number,vacia=false):string{
    exigir(typeof s==='string' && (vacia||s.trim()) && s.length<=max); return s;
  }
  function lista<T>(a:any,leer:(x:any)=>T):T[]{
    exigir(Array.isArray(a));return a.map(leer);
  }
  function registros<T extends {id:string}>(a:any,leer:(x:any)=>T):T[]{
    const l=lista(a,leer);
    exigir(l.every(o=>typeof o.id==='string' && /^[a-z0-9-]{1,80}$/i.test(o.id)) && new Set(l.map(o=>o.id)).size===l.length);return l;
  }
  const propias=registros(x.propias,p=>({id:p.id as string,titulo:cadena(p.titulo,120),texto:cadena(p.texto,30000)}));
  const refs=new Set([...valid,...propias.map(p=>propia(p.id))]);
  const opciones=new Set([...refs,...especiales]);
  function enlaces(a:any,set:Set<string>):string[]{
    exigir(Array.isArray(a)&&a.every(s=>set.has(s))&&new Set(a).size===a.length);return [...a];
  }
  const carpetas=registros(x.carpetas,c=>({id:c.id as string,nombre:cadena(c.nombre,80),refs:enlaces(c.refs,refs)}));
  const accesos=lista(x.accesos,a=>enlaces(a,opciones));
  exigir(accesos.length===4 && accesos.every(a=>a.length>0&&a.length<=6));
  const plan=registros(x.plan,p=>{
    exigir((opciones.has(p.ref)||p.ref==='')&&typeof p.hecha==='boolean');
    return {id:p.id as string,ref:p.ref as string,nombre:cadena(p.nombre,120,!!p.ref),hecha:p.hecha as boolean};
  });
  let guia:Guia|null=null;
  if(x.guia!=null){
    const {grupo,misterio,cuenta,dia,final,intenciones}=x.guia;
    exigir([grupo,misterio,cuenta].every(n=>Number.isInteger(n)&&n>=0) && grupo<4 && misterio<5 && cuenta<=10 &&
      typeof dia==='string' && /^\d{4}-\d{2}-\d{2}$/.test(dia) && typeof final==='boolean' && (!final||misterio===4&&cuenta===10));
    const ids=lista(intenciones,v=>cadena(v,256,true));exigir(ids.length===5);
    guia={grupo,misterio,cuenta,dia,final,intenciones:ids};
  }
  return {plan,accesos,carpetas,propias,guia};
}

// Los datos propios de la versión 0.3 se guardan aparte. La edición 0.2.7
// puede seguir escribiendo sus claves sin eliminar carpetas ni oraciones.
export function recuperarVida(raw: any, contador: any, hoy: string, valid: ReadonlySet<string>): Vida {
  const v = validarVida(raw, valid);
  if (contador?.day === hoy &&
      [contador.group, contador.decade, contador.count].every(n => Number.isInteger(n) && n >= 0) &&
      contador.group < 4 && contador.decade < 5 && contador.count <= 10) {
    const {group, decade, count} = contador;
    const g = v.guia;
    if (!g || g.grupo !== group || g.misterio !== decade || g.cuenta !== count) {
      v.guia = {
        dia: hoy, grupo: group, misterio: decade, cuenta: count, final: false,
        intenciones: g && g.grupo === group ? g.intenciones : ['', '', '', '', ''],
      };
    }
  }
  return raw?.day === hoy ? v : nuevoDia(v);
}

export function contadorClasico(g: Guia | null) {
  return g && !g.final ? { day: g.dia, group: g.grupo, decade: g.misterio, count: g.cuenta } : null;
}
