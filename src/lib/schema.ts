import type { CollectionEntry } from 'astro:content';

export type Recurso = CollectionEntry<'recursos'>;

export function jsonSeguro(dato: unknown): string {
  return JSON.stringify(dato).replace(/</g, '\\u003c');
}

export function datosEstructurados(
  recurso: Recurso,
  enlaceFicha: string,
  imagen?: string | null,
): Record<string, unknown> {
  const { data } = recurso;
  const tipoSchema =
    data.tipo === 'libro'
      ? 'Book'
      : data.tipo === 'estudio' || data.tipo === 'informe'
        ? 'ScholarlyArticle'
        : data.tipo === 'organizacion'
          ? 'Organization'
          : 'CreativeWork';

  const mismos: string[] = [];
  if (data.doi) mismos.push(`https://doi.org/${data.doi}`);
  if (data.enlace) mismos.push(data.enlace);

  const nodo: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': tipoSchema,
    name: data.titulo,
    description: data.resumen,
    inLanguage: data.idioma === 'bilingue' ? ['es', 'eu'] : data.idioma,
    url: enlaceFicha,
  };

  if (data.autoria.length > 0) {
    nodo.author = data.autoria.map((nombre) => ({ '@type': 'Person', name: nombre }));
  }
  if (data.anio !== null) nodo.datePublished = String(data.anio);
  if (data.isbn) nodo.isbn = data.isbn;
  if (imagen) nodo.image = imagen;
  if (data.editorial) {
    nodo.publisher = { '@type': 'Organization', name: data.editorial };
  }
  const primero = mismos[0];
  if (mismos.length === 1 && primero) nodo.sameAs = primero;
  if (mismos.length > 1) nodo.sameAs = mismos;
  return nodo;
}
