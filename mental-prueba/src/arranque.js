// La misma composición de la imagen de lanzamiento permanece a la vista
// hasta que existe una interfaz. No se espera al catálogo ni a los audios.
export function presentar() {
  const portada = document.getElementById('inicio')
  if (!portada) return
  const reducir = matchMedia('(prefers-reduced-motion: reduce)')
  let limite, liberar, cuadro
  function terminar() {
    cancelAnimationFrame(cuadro)
    clearTimeout(liberar)
    clearTimeout(limite)
    portada.removeEventListener('animationend', finDeFondo)
    portada.removeEventListener('animationcancel', finDeFondo)
    reducir.removeEventListener('change', terminar)
    window.removeEventListener('keydown', terminar, true)
    window.removeEventListener('pagehide', terminar)
    document.removeEventListener('visibilitychange', terminar)
    portada.remove()
  }
  function finDeFondo(e) {
    if (e.target === portada && e.animationName === 'revelar-app') terminar()
  }
  if (reducir.matches || document.hidden) return terminar()
  function revelar() {
    const comienzo = performance.getEntriesByName('oracion-inicio')[0]?.startTime ?? performance.now()
    const anticipo = Math.min(115, Math.max(0, performance.now() - comienzo))
    portada.style.setProperty('--anticipo', -anticipo + 'ms')
    portada.classList.add('listo')
    // Los botones se habilitan cuando empiezan a ser visibles. Tocar
    // el fondo antes de ese momento no inicia el audio ni corta el fundido.
    liberar = setTimeout(() => {
      portada.style.pointerEvents = 'none'
    }, 305 - anticipo)
  }
  portada.addEventListener('animationend', finDeFondo)
  portada.addEventListener('animationcancel', finDeFondo)
  reducir.addEventListener('change', terminar)
  window.addEventListener('keydown', terminar, true)
  window.addEventListener('pagehide', terminar)
  document.addEventListener('visibilitychange', terminar)
  // Dar al navegador una oportunidad de pintar la interfaz completa antes
  // de bajar la opacidad. No se espera al catálogo ni a las fuentes remotas.
  cuadro = requestAnimationFrame(() => {
    cuadro = requestAnimationFrame(revelar)
  })
  // Si el sistema suspende los fotogramas o se cancela la animación,
  // la portada nunca se queda encima del menú.
  limite = setTimeout(terminar, 1100)
  return terminar
}

// Cada instalación solo necesita los dos tamaños de su dispositivo.
export function prepararPantallas() {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller || !navigator.onLine)
    return
  if (
    !/iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return
  const enlaces = document.querySelectorAll('link[rel="apple-touch-startup-image"]')
  const actual = [...enlaces].find((enlace) => matchMedia(enlace.media).matches)
  if (!actual) return
  const perfil = actual.media.split(' and (orientation:')[0]
  for (const enlace of enlaces) {
    if (enlace.media.split(' and (orientation:')[0] !== perfil) continue
    fetch(enlace.href, { credentials: 'omit' }).catch(() => {})
  }
}
