// El historial guarda segundos reales ordenados por último uso. Las
// sugerencias no se presentan como reanudaciones si la lista está vacía.
export function pendientes(biblioteca, p) {
  const indice = new Map(biblioteca.map(e => [e.id, e]))
  return Object.keys(p.progreso).reverse().map(id => indice.get(id)).filter(e =>
    e && e.id !== p.episodio?.id && p.progreso[e.id] >= 3 &&
    (!e.duracion || p.progreso[e.id] < e.duracion - 2))
}

export function siguienteEn(lista, e) {
  const i = lista.findIndex(x => x.id === e.id)
  if (i < 0) return {}
  return { anterior: lista[i-1], siguiente: lista[i+1] }
}

export function seleccion(lista, biblioteca, p) {
  const e = p.episodio || lista[0]
  const incompletos = pendientes(biblioteca, p).filter(x => x.id !== e?.id)
  const resto = lista.filter(x => x.id !== e?.id)
  const otro = resto.find(x => x.canal !== e?.canal)
  const sugeridos = otro ? [otro, ...resto.filter(x => x.id !== otro.id)] : resto
  return { e, incompletos, sugeridos }
}
