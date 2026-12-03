/** Rutas internas. Respetan `base` (`/conecta-desconecta` en GitHub Pages). */
export function url(ruta = ''): string {
  const base = import.meta.env.BASE_URL;
  const limpia = ruta.replace(/^\/+/, '');
  return `${base}${limpia}`;
}

export function absoluta(ruta = ''): string {
  const sitio = import.meta.env.SITE ?? 'https://javicanton.github.io';
  return new URL(url(ruta), sitio).href;
}

export function urlCatalogo(parametros: Record<string, string | readonly string[]>): string {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    const texto = typeof valor === 'string' ? valor : valor.join(',');
    if (texto) consulta.set(clave, texto);
  }
  const qs = consulta.toString();
  return `${url('recursos/')}${qs ? `?${qs}` : ''}`;
}

export const REPOSITORIO = 'https://github.com/javicanton/conecta-desconecta';

export function urlProponer(): string {
  return `${REPOSITORIO}/issues/new?template=proponer-recurso.yml`;
}

export function urlCorregir(id: string): string {
  const parametros = new URLSearchParams({
    template: 'corregir-recurso.yml',
    title: `Corrección: ${id}`,
    recurso_id: id,
  });
  return `${REPOSITORIO}/issues/new?${parametros.toString()}`;
}

export function urlRebeca(consulta: string): string {
  const parametros = new URLSearchParams({
    ACC: '131',
    FORM: '1',
    START: '1',
    xsqf01: consulta,
  });
  return `https://catalogos.cultura.gob.es/REBECA/cgi-rebeca/abnetopac?${parametros.toString()}`;
}

export function urlWorldcat(titulo: string, isbn?: string): string {
  const q = isbn ? `bn:${isbn.replace(/[-\s]/g, '')}` : `ti:${titulo}`;
  return `https://search.worldcat.org/es/search?q=${encodeURIComponent(q)}`;
}

export function urlPortada(isbn: string): string {
  const limpio = isbn.replace(/[-\s]/g, '');
  return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(limpio)}-M.jpg?default=false`;
}
