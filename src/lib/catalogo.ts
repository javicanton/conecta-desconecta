import fs from 'node:fs';
import path from 'node:path';
import { getCollection } from 'astro:content';
import { load } from 'js-yaml';
import { franjasDe } from './edad';
import { prepararImagenes } from './imagen';
import { coincide, type Criterios, type FichaFiltro } from './filtros';
import type { Recurso } from './schema';
import { normalizar } from './texto';

export interface RecursoOrdenado {
  recurso: Recurso;
  orden: number;
}

function leerYaml<T>(archivo: string): T {
  const datos: unknown = load(
    fs.readFileSync(path.join(process.cwd(), 'src/data', archivo), 'utf8'),
  );
  return datos as T;
}

let temasCache: Record<string, string> | undefined;
let tiposCache: Record<string, string> | undefined;
let ordenCache: string[] | undefined;

export function mapaTemas(): Record<string, string> {
  temasCache ??= leerYaml<Record<string, string>>('temas.yaml');
  return temasCache;
}

export function mapaTipos(): Record<string, string> {
  tiposCache ??= leerYaml<Record<string, string>>('tipos.yaml');
  return tiposCache;
}

export function ordenSemilla(): string[] {
  if (!ordenCache) {
    const datos = leerYaml<unknown>('orden.yaml');
    if (!Array.isArray(datos)) throw new Error('src/data/orden.yaml no es una lista.');
    ordenCache = datos.filter((id): id is string => typeof id === 'string');
  }
  return ordenCache;
}

export async function getRecursos(): Promise<RecursoOrdenado[]> {
  const recursos = await getCollection('recursos');
  for (const recurso of recursos) {
    if (recurso.id !== recurso.data.id) {
      throw new Error(`El id «${recurso.data.id}» no coincide con el nombre del archivo.`);
    }
  }
  await prepararImagenes(
    recursos.map((recurso) => ({
      id: recurso.id,
      imagen: recurso.data.imagen,
      isbn: recurso.data.isbn,
      enlace: recurso.data.enlace,
    })),
  );
  const orden = ordenSemilla();
  const indice = new Map(orden.map((id, posicion) => [id, posicion]));
  return recursos
    .map((recurso) => ({
      recurso,
      orden: indice.get(recurso.id) ?? orden.length,
    }))
    .sort(
      (a, b) =>
        a.orden - b.orden || a.recurso.data.titulo.localeCompare(b.recurso.data.titulo, 'es'),
    );
}

export function fichaFiltro(entrada: RecursoOrdenado): FichaFiltro {
  const { data } = entrada.recurso;
  const temas = mapaTemas();
  const etiquetas = data.temas.map((tema) => temas[tema] ?? tema);
  return {
    tipo: data.tipo,
    publico: data.publico,
    edad: franjasDe(data.edad_min),
    temas: data.temas,
    idioma: data.idioma,
    evidencia: data.nivel_evidencia ?? '',
    texto: normalizar(
      [data.titulo, data.autoria.join(' '), data.resumen, etiquetas.join(' ')].join(' '),
    ),
  };
}

export function contar(lista: readonly RecursoOrdenado[], criterios: Criterios): number {
  return lista.filter((entrada) => coincide(fichaFiltro(entrada), criterios)).length;
}

export function ultimos(lista: readonly RecursoOrdenado[], cantidad = 6): RecursoOrdenado[] {
  return [...lista]
    .sort((a, b) => {
      const porFecha = b.recurso.data.fecha_alta.localeCompare(a.recurso.data.fecha_alta);
      if (porFecha !== 0) return porFecha;
      return b.orden - a.orden;
    })
    .slice(0, cantidad);
}

export const NIVELES = [
  'revision-sistematica',
  'experimental',
  'longitudinal',
  'transversal',
  'consenso-expertos',
  'opinion',
] as const;

export function esEvidencia(tipo: string): boolean {
  return tipo === 'estudio' || tipo === 'informe';
}
