// Las copias anteriores usaban índices 0, 1 y 2 para raíces de 16, 18 y 20 px.
// La escala de lectura común toma 20 como tamaño base.
const anteriores = [16, 18, 20]
export function tamanoLectura(prefs) {
  return prefs.tamano ?? Math.round((anteriores[prefs.letra] ?? 16) * 1.25)
}
export function raizLectura(prefs) {
  if (prefs.tamano == null) return anteriores[prefs.letra] ?? 16
  return prefs.tamano / 1.25
}
export function aplicarLectura(prefs, tamano, tema, justificado) {
  const siguiente = { ...prefs, tema, justificado }
  if (tamano !== tamanoLectura(prefs)) {
    siguiente.tamano = tamano
    // Los lectores antiguos pueden seguir usando la aproximación más cercana.
    siguiente.letra = tamano < 22 ? 0 : tamano < 24 ? 1 : 2
  }
  return siguiente
}
