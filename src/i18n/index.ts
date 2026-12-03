import es from './es.json';

const diccionarios = { es } as const;
export type Locale = keyof typeof diccionarios;

function leer(clave: string, locale: Locale): string | undefined {
  const partes = clave.split('.');
  let nodo: unknown = diccionarios[locale];
  for (const parte of partes) {
    if (!nodo || typeof nodo !== 'object' || !(parte in nodo)) return undefined;
    nodo = (nodo as Record<string, unknown>)[parte];
  }
  return typeof nodo === 'string' ? nodo : undefined;
}

/** Traduce una clave. Hoy solo hay castellano; si falta el idioma, vuelve a `es`. */
export function t(
  clave: string,
  variables: Record<string, string | number> = {},
  locale: Locale = 'es',
): string {
  const texto = leer(clave, locale) ?? leer(clave, 'es') ?? clave;
  return texto.replace(/\{(\w+)\}/g, (_coincidencia, nombre: string) => {
    const valor = variables[nombre];
    return valor === undefined ? '' : String(valor);
  });
}
