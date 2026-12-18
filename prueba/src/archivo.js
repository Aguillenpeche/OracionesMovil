// El fichero que sale del dispositivo no contiene intenciones, nombres ni metadatos de lectura en claro.
const encoder = new TextEncoder();
const cabecera = 'libro-oraciones-prueba:1:AES-GCM:PBKDF2-SHA256:600000';
const maxBytes = 12000000;
function codificar(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function decodificar(s) {
  if (typeof s !== 'string' || s.length > maxBytes || !/^[a-zA-Z0-9+/]+={0,2}$/.test(s))
    throw Error();
  const raw = atob(s);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
async function clave(frase, salt) {
  if (typeof frase !== 'string' || frase.trim().length < 10 || frase.length > 256) throw Error();
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(frase.normalize('NFC')),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, hash: 'SHA-256', iterations: 600000 },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
export async function cifrar(datos, frase, fecha = Date.now()) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plano = encoder.encode(JSON.stringify({ datos, fecha }));
  if (plano.length > 8900000) throw Error();
  const salida = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(cabecera) },
    await clave(frase, sal),
    plano,
  );
  return {
    app: 'libro-oraciones-prueba',
    version: 1,
    sal: codificar(sal),
    iv: codificar(iv),
    contenido: codificar(new Uint8Array(salida)),
  };
}
export function comprobarArchivo(d) {
  if (
    !d ||
    d.app !== 'libro-oraciones-prueba' ||
    d.version !== 1 ||
    typeof d.contenido !== 'string' ||
    d.contenido.length > maxBytes ||
    d.contenido.length < 24 ||
    typeof d.sal !== 'string' ||
    d.sal.length !== 24 ||
    typeof d.iv !== 'string' ||
    d.iv.length !== 16
  )
    throw Error();
  return d;
}
export async function abrir(file) {
  if (!file.size || file.size > maxBytes) throw Error();
  return comprobarArchivo(JSON.parse(await file.text()));
}
export async function descifrar(archivo, frase) {
  const sobre = comprobarArchivo(archivo);
  const sal = decodificar(sobre.sal);
  const iv = decodificar(sobre.iv);
  if (sal.length !== 16 || iv.length !== 12) throw Error();
  const plano = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(cabecera) },
    await clave(frase, sal),
    decodificar(sobre.contenido),
  );
  const { datos, fecha } = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plano));
  if (!Number.isSafeInteger(fecha) || fecha < 1 || fecha > 8640000000000000) throw Error();
  return { datos, fecha };
}
