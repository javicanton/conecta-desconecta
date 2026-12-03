import { urlPortada } from './rutas';

export interface FuenteImagen {
  id: string;
  imagen?: string | undefined;
  isbn?: string | undefined;
  enlace: string;
}

const resueltas = new Map<string, string | null>();
const vuelos = new Map<string, Promise<string | null>>();

function esDireccion(valor: string): boolean {
  return /^https?:\/\//i.test(valor);
}

function esImagen(valor: string): boolean {
  return /\.(avif|gif|jpe?g|png|webp)(\?|#|$)/i.test(valor);
}

export function imagenDirecta(fuente: FuenteImagen): string | null {
  if (fuente.imagen && esDireccion(fuente.imagen)) return fuente.imagen;
  if (fuente.isbn) return urlPortada(fuente.isbn);
  if (fuente.enlace && esImagen(fuente.enlace)) return fuente.enlace;
  return null;
}

function extraerImagen(html: string, base: string): string | null {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const meta of metas) {
    const propiedad = meta.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (propiedad !== 'og:image' && propiedad !== 'og:image:url' && propiedad !== 'twitter:image') {
      continue;
    }
    const contenido = meta.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!contenido) continue;
    try {
      const absoluta = new URL(contenido, base).href;
      if (esDireccion(absoluta)) return absoluta;
    } catch {
      continue;
    }
  }
  return null;
}

async function buscarEnElRecurso(enlace: string): Promise<string | null> {
  if (esImagen(enlace)) return enlace;
  const controlador = new AbortController();
  const reloj = setTimeout(() => controlador.abort(), 8000);
  try {
    const respuesta = await fetch(enlace, {
      redirect: 'follow',
      signal: controlador.signal,
      headers: {
        accept: 'text/html,application/xhtml+xml',
        'user-agent': 'ConectaDesconecta/1.0',
      },
    });
    const tipo = respuesta.headers.get('content-type') ?? '';
    if (tipo.startsWith('image/')) {
      await respuesta.body?.cancel();
      return esDireccion(respuesta.url) ? respuesta.url : enlace;
    }
    if (!tipo.includes('html') && !tipo.includes('xml')) {
      await respuesta.body?.cancel();
      return null;
    }
    const html = (await respuesta.text()).slice(0, 200_000);
    return extraerImagen(html, respuesta.url || enlace);
  } catch {
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

async function enGrupo<T>(elementos: T[], tarea: (elemento: T) => Promise<void>): Promise<void> {
  let indice = 0;
  const trabajadores = Array.from({ length: Math.min(4, elementos.length) }, async () => {
    while (indice < elementos.length) {
      const actual = elementos[indice];
      indice += 1;
      if (actual !== undefined) await tarea(actual);
    }
  });
  await Promise.all(trabajadores);
}

export async function prepararImagenes(fuentes: FuenteImagen[]): Promise<void> {
  const pendientes = fuentes.filter((fuente) => !imagenDirecta(fuente) && fuente.enlace && !resueltas.has(fuente.id));
  await enGrupo(pendientes, async (fuente) => {
    let vuelo = vuelos.get(fuente.id);
    if (!vuelo) {
      vuelo = buscarEnElRecurso(fuente.enlace);
      vuelos.set(fuente.id, vuelo);
    }
    resueltas.set(fuente.id, await vuelo);
  });
}

export function imagenVisible(fuente: FuenteImagen): string | null {
  return imagenDirecta(fuente) ?? resueltas.get(fuente.id) ?? null;
}
