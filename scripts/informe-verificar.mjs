import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

const dir = 'src/content/recursos';
const pendientes = readdirSync(dir)
  .filter((nombre) => nombre.endsWith('.yaml'))
  .map((nombre) => load(readFileSync(path.join(dir, nombre), 'utf8')))
  .filter((ficha) => ficha.verificar === true)
  .sort((a, b) => a.id.localeCompare(b.id, 'es'));

const lineas = [
  '# Pendientes de verificación',
  '',
  'Este informe no se publica. Lista las fichas con `verificar: true`.',
  '',
  `${pendientes.length} fichas.`,
  '',
  '| Id | Tipo | Nota |',
  '| --- | --- | --- |',
  ...pendientes.map((ficha) => {
    const nota = (ficha.nota_verificacion || 'Sin nota.').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    return `| ${ficha.id} | ${ficha.tipo} | ${nota} |`;
  }),
  '',
];

mkdirSync('informes', { recursive: true });
writeFileSync('informes/pendientes.md', lineas.join('\n'), 'utf8');
console.log(`informes/pendientes.md · ${pendientes.length} fichas`);
