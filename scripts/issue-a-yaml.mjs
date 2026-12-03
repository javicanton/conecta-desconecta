import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dump, load } from 'js-yaml';

const cuerpo = process.env.ISSUE_BODY ?? '';
const numero = process.env.ISSUE_NUMBER ?? '';
if (!cuerpo.trim() || !numero) {
  throw new Error('Faltan ISSUE_BODY o ISSUE_NUMBER.');
}

const tipos = {
  Libro: 'libro',
  Estudio: 'estudio',
  Informe: 'informe',
  Guía: 'guia',
  Herramienta: 'herramienta',
  Audiovisual: 'audiovisual',
  Podcast: 'podcast',
  Organización: 'organizacion',
};
const idiomas = {
  Castellano: 'es',
  Euskera: 'eu',
  Inglés: 'en',
  Catalán: 'ca',
  Gallego: 'gl',
  Bilingüe: 'bilingue',
};
const publicos = {
  Familias: 'familias',
  Docentes: 'docentes',
  Infancia: 'infancia',
  Adolescencia: 'adolescencia',
  Profesionales: 'profesionales',
  Adultos: 'adultos',
};

const temas = load(readFileSync('src/data/temas.yaml', 'utf8'));
const temaPorEtiqueta = new Map(Object.entries(temas).map(([slug, etiqueta]) => [etiqueta, slug]));

function secciones(texto) {
  const mapa = new Map();
  for (const parte of texto.split(/^### /m).slice(1)) {
    const salto = parte.indexOf('\n');
    const titulo = (salto === -1 ? parte : parte.slice(0, salto)).trim();
    const contenido = (salto === -1 ? '' : parte.slice(salto + 1)).trim();
    mapa.set(titulo, contenido);
  }
  return mapa;
}

function marcadas(texto) {
  return texto
    .split('\n')
    .map((linea) => linea.match(/^- \[[xX]\] (.+)$/)?.[1]?.trim())
    .filter((linea) => Boolean(linea));
}

function entero(texto) {
  const limpio = texto.trim();
  if (!limpio) return null;
  if (!/^\d{1,4}$/.test(limpio)) {
    throw new Error(`No es un año o una edad válida: «${limpio}».`);
  }
  return Number(limpio);
}

function slugify(texto) {
  const base = texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
  return base || `recurso-${numero}`;
}

const campos = secciones(cuerpo);
const pedir = (nombre) => campos.get(nombre) ?? '';

const tipo = tipos[pedir('Tipo')];
if (!tipo) throw new Error(`Tipo no reconocido: «${pedir('Tipo')}».`);

const titulo = pedir('Título');
if (!titulo) throw new Error('Falta el título.');

const resumen = pedir('Por qué lo recomiendas');
if (!resumen) throw new Error('Falta el texto de por qué lo recomiendas.');

const idioma = idiomas[pedir('Idioma')] ?? 'es';
const publico = marcadas(pedir('Público')).map((etiqueta) => {
  const slug = publicos[etiqueta];
  if (!slug) throw new Error(`Público no reconocido: «${etiqueta}».`);
  return slug;
});
if (publico.length === 0) throw new Error('Hay que marcar al menos un público.');

const temasElegidos = marcadas(pedir('Temas')).map((etiqueta) => {
  const slug = temaPorEtiqueta.get(etiqueta);
  if (!slug) throw new Error(`Tema no reconocido: «${etiqueta}».`);
  return slug;
});
if (temasElegidos.length === 0) throw new Error('Hay que marcar al menos un tema.');

const autoria = pedir('Autoría')
  .split(/\n|;/)
  .map((nombre) => nombre.trim())
  .filter(Boolean);

let enlace = pedir('Enlace').trim();
if (enlace && !/^https?:\/\/\S+$/.test(enlace)) {
  throw new Error('El enlace tiene que ser una URL http(s) o quedarse vacío.');
}
if (!enlace) enlace = '';

let imagen = pedir('Imagen').trim();
if (imagen && !/^https?:\/\/\S+$/.test(imagen)) {
  throw new Error('La imagen tiene que ser una URL http(s) o quedarse vacía.');
}

let doi = pedir('DOI').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
const hallazgo = pedir('Hallazgo').trim();
const contacto = pedir('Nombre o contacto').trim();

const dir = 'src/content/recursos';
const base = slugify(titulo);
let id = base;
let sufijo = 2;
while (existsSync(path.join(dir, `${id}.yaml`))) {
  id = `${base}-${sufijo}`;
  sufijo += 1;
}

const ficha = {
  id,
  titulo,
  tipo,
  autoria,
  anio: entero(pedir('Año')),
  idioma,
  publico,
  edad_min: entero(pedir('Edad mínima')),
  temas: temasElegidos,
  resumen,
  enlace,
  ...(imagen ? { imagen } : {}),
  fuente: 'contribucion',
  verificar: true,
  fecha_alta: new Date().toISOString().slice(0, 10),
};
if (hallazgo) ficha.hallazgo = hallazgo;
if (doi) ficha.doi = doi;
const notas = [`Propuesto en el issue #${numero}.`];
if (contacto) notas.push(`Contacto: ${contacto}.`);
ficha.nota_verificacion = notas.join(' ');

writeFileSync(path.join(dir, `${id}.yaml`), dump(ficha, { lineWidth: 88, noRefs: true }), 'utf8');

const ordenPath = 'src/data/orden.yaml';
const orden = load(readFileSync(ordenPath, 'utf8'));
if (!Array.isArray(orden)) throw new Error('orden.yaml no es una lista.');
if (!orden.includes(id)) orden.push(id);
writeFileSync(
  ordenPath,
  `# Orden de la semilla y de las propuestas aceptadas. Sirve como relevancia si no hay búsqueda.\n${dump(orden, { lineWidth: 88, noRefs: true })}`,
  'utf8',
);

console.log(`Ficha escrita: src/content/recursos/${id}.yaml`);
