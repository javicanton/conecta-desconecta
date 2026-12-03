import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';

const dir = 'src/content/recursos';
const fichas = readdirSync(dir)
  .filter((nombre) => nombre.endsWith('.yaml'))
  .map((nombre) => load(readFileSync(path.join(dir, nombre), 'utf8')));

const objetivos = [];
for (const ficha of fichas) {
  if (ficha.enlace) objetivos.push({ id: ficha.id, tipo: 'enlace', url: ficha.enlace });
  if (ficha.doi) objetivos.push({ id: ficha.id, tipo: 'doi', url: `https://doi.org/${ficha.doi}` });
}

async function comprobar(objetivo) {
  const controlador = new AbortController();
  const reloj = setTimeout(() => controlador.abort(), 15000);
  try {
    let respuesta = await fetch(objetivo.url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controlador.signal,
      headers: { 'user-agent': 'ConectaDesconecta-enlaces/1.0' },
    });
    if (respuesta.status === 405 || respuesta.status === 403 || respuesta.status === 400) {
      respuesta = await fetch(objetivo.url, {
        method: 'GET',
        redirect: 'follow',
        signal: controlador.signal,
        headers: { 'user-agent': 'ConectaDesconecta-enlaces/1.0' },
      });
      await respuesta.body?.cancel();
    }
    const noComprobable = respuesta.status === 401 || respuesta.status === 403 || respuesta.status === 429;
    return { ...objetivo, estado: respuesta.status, ok: respuesta.status < 400, noComprobable };
  } catch (error) {
    const mensaje = error.name === 'AbortError' ? 'tiempo agotado' : error.message;
    return { ...objetivo, estado: 0, ok: false, noComprobable: false, error: mensaje };
  } finally {
    clearTimeout(reloj);
  }
}

const resultados = [];
const cola = [...objetivos];
async function trabajador() {
  while (cola.length > 0) {
    const objetivo = cola.shift();
    if (!objetivo) return;
    resultados.push(await comprobar(objetivo));
  }
}
await Promise.all(Array.from({ length: 5 }, () => trabajador()));
resultados.sort((a, b) => a.id.localeCompare(b.id, 'es') || a.tipo.localeCompare(b.tipo));

const rotos = resultados.filter((item) => !item.ok && !item.noComprobable);
const dudosos = resultados.filter((item) => item.noComprobable);
const lineas = [
  '# Enlaces',
  '',
  `Comprobado el ${new Date().toISOString().slice(0, 10)}. ${resultados.length} direcciones, ${rotos.length} con problema, ${dudosos.length} no comprobables.`,
  '',
  '| Ficha | Tipo | Estado | URL |',
  '| --- | --- | --- | --- |',
  ...resultados.map((item) => {
    const estado = item.error ? item.error : String(item.estado);
    const marca = item.ok ? 'ok' : item.noComprobable ? 'no comprobable' : 'revisar';
    return `| ${item.id} | ${item.tipo} | ${marca} (${estado}) | ${item.url} |`;
  }),
  '',
];

mkdirSync('informes', { recursive: true });
writeFileSync('informes/enlaces.md', lineas.join('\n'), 'utf8');
console.log(`informes/enlaces.md · ${rotos.length} para revisar`);
if (rotos.length > 0) process.exitCode = 1;
