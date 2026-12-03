import { normalizar } from './texto';

export interface Criterios {
  tipo: string[];
  publico: string[];
  edad: string[];
  tema: string[];
  idioma: string[];
  evidencia: string[];
  q: string;
}

export interface FichaFiltro {
  tipo: string;
  publico: string[];
  edad: string[];
  temas: string[];
  idioma: string;
  evidencia: string;
  texto: string;
}

export const criteriosVacios: Criterios = {
  tipo: [],
  publico: [],
  edad: [],
  tema: [],
  idioma: [],
  evidencia: [],
  q: '',
};

function faceta(valores: readonly string[], seleccion: readonly string[]): boolean {
  if (seleccion.length === 0) return true;
  return seleccion.some((item) => valores.includes(item));
}

/** OR dentro de cada faceta y AND entre facetas. La evidencia solo cuenta si el tipo incluye estudio o informe. */
export function coincide(ficha: FichaFiltro, criterios: Criterios): boolean {
  if (!faceta([ficha.tipo], criterios.tipo)) return false;
  if (!faceta(ficha.publico, criterios.publico)) return false;
  if (!faceta(ficha.edad, criterios.edad)) return false;
  if (!faceta(ficha.temas, criterios.tema)) return false;
  if (!faceta([ficha.idioma], criterios.idioma)) return false;
  const evidenciaVisible = criterios.tipo.some((tipo) => tipo === 'estudio' || tipo === 'informe');
  if (evidenciaVisible && criterios.evidencia.length > 0) {
    if (!criterios.evidencia.includes(ficha.evidencia)) return false;
  }
  const consulta = normalizar(criterios.q).trim();
  if (consulta) {
    const palabras = consulta.split(/\s+/);
    if (!palabras.every((palabra) => ficha.texto.includes(palabra))) return false;
  }
  return true;
}
