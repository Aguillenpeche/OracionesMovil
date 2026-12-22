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
