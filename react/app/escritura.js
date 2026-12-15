// Si una escritura falla por falta de espacio, deshacer solo las que se completaron.
export function escribirConjunto(almacen, valores) {
  const cambios = Object.entries(valores).map(([k, v]) => [
    k,
    JSON.stringify(v),
    almacen.getItem(k),
  ]);
  // Liberar espacio antes de escribir los valores que crecen.
  const aumento = ([, nuevo, anterior]) => nuevo.length - (anterior?.length || 0);
  cambios.sort((a, b) => aumento(a) - aumento(b));
  const hechas = [];
  try {
    for (const [k, v, previo] of cambios) {
      almacen.setItem(k, v);
      hechas.push([k, previo]);
    }
  } catch (e) {
    for (const [k, previo] of hechas.reverse()) {
      if (previo === null) almacen.removeItem(k);
      else almacen.setItem(k, previo);
    }
    throw e;
  }
}
