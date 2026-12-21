// Por orden de escucha, sin duplicar la pista ya visible en la barra inferior.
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

// El catálogo llega en orden cronológico inverso. La fecha decide la
// portada, incluso si hay un audio activo de otro día o una serie especial.
export function diaEnPortada(lista, fecha) {
  const diarias = []
  const dias = new Map()
  for (const e of lista) {
    if (!e.fecha || e.fecha > fecha) continue
    if (e.fecha === fecha) diarias.push(e)
    else if (dias.size < 5 || dias.has(e.fecha))
      dias.set(e.fecha, (dias.get(e.fecha) || 0) + 1)
  }
  return { diarias, anteriores: [...dias] }
}
