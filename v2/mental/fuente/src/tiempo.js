export function restante(t, ahora = Date.now()) {
  if (!t) return 0
  return t.fin ? Math.max(0, Math.ceil((t.fin - ahora) / 1000)) : t.segundos
}
export function iniciar(minutos, ahora = Date.now()) {
  return { minutos, fin: ahora + minutos * 60000 }
}
export function pausa(t, ahora = Date.now()) {
  return t.fin
    ? { minutos: t.minutos, segundos: restante(t, ahora) }
    : { minutos: t.minutos, fin: ahora + t.segundos * 1000 }
}
