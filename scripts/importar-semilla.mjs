import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dump, load } from 'js-yaml';

const raiz = process.cwd();
const semilla = load(readFileSync(path.join(raiz, 'recursos-semilla.yaml'), 'utf8'));

if (!semilla || !Array.isArray(semilla.recursos) || !semilla.TEMAS) {
  throw new Error('La semilla no tiene la lista recursos ni el diccionario TEMAS.');
}

const CAMPOS = [
  'id',
  'titulo',
  'tipo',
  'autoria',
  'anio',
  'idioma',
  'publico',
  'edad_min',
  'temas',
  'resumen',
  'hallazgo',
  'referencia',
  'doi',
  'isbn',
  'editorial',
  'nivel_evidencia',
  'enlace',
  'formato',
  'plataforma',
  'ambito',
  'contacto',
  'fuente',
  'verificar',
  'nota_verificacion',
];

const dirRecursos = path.join(raiz, 'src/content/recursos');
const dirDatos = path.join(raiz, 'src/data');
rmSync(dirRecursos, { recursive: true, force: true });
mkdirSync(dirRecursos, { recursive: true });
mkdirSync(dirDatos, { recursive: true });

const opciones = { lineWidth: 88, noRefs: true };
const ids = [];

for (const recurso of semilla.recursos) {
  if (!recurso.id) throw new Error('Hay un recurso sin id.');
  const salida = {};
  for (const clave of CAMPOS) {
    if (Object.prototype.hasOwnProperty.call(recurso, clave)) {
      salida[clave] = recurso[clave];
    }
  }
  for (const clave of Object.keys(recurso)) {
    if (!Object.prototype.hasOwnProperty.call(salida, clave)) {
      throw new Error(`Campo no previsto en «${recurso.id}»: ${clave}`);
    }
  }
  const texto = dump(salida, opciones);
  const ruta = path.join(dirRecursos, `${recurso.id}.yaml`);
  writeFileSync(ruta, texto, 'utf8');
  const releido = load(texto);
  if (JSON.stringify(releido) !== JSON.stringify(salida)) {
    throw new Error(`La ficha ${recurso.id}.yaml no conserva los datos de la semilla.`);
  }
  ids.push(recurso.id);
}

const unicos = new Set(ids);
if (unicos.size !== ids.length) {
  throw new Error('Hay ids repetidos en la semilla.');
}

writeFileSync(
  path.join(dirDatos, 'temas.yaml'),
  `# Slug y etiqueta visible. Cualquier tema de una ficha tiene que existir aquí.\n${dump(semilla.TEMAS, opciones)}`,
  'utf8',
);

const tipos = {
  libro: 'Libro',
  estudio: 'Estudio',
  informe: 'Informe',
  guia: 'Guía',
  herramienta: 'Herramienta',
  audiovisual: 'Audiovisual',
  podcast: 'Podcast',
  organizacion: 'Organización',
};
writeFileSync(
  path.join(dirDatos, 'tipos.yaml'),
  `# Etiqueta visible de cada tipo de recurso.\n${dump(tipos, opciones)}`,
  'utf8',
);
writeFileSync(
  path.join(dirDatos, 'orden.yaml'),
  `# Orden de la semilla. Sirve como orden de relevancia cuando no hay búsqueda.\n${dump(ids, opciones)}`,
  'utf8',
);

if (ids.length !== 110) {
  throw new Error(`Se esperaban 110 fichas y hay ${ids.length}.`);
}

console.log(`${ids.length} fichas en src/content/recursos/`);
