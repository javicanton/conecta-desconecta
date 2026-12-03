import { t } from '../i18n';

const CLAVE = 'cd-seleccion';

export interface FichaIndice {
  id: string;
  titulo: string;
  autoria: string[];
  anio: number | null;
  resumen: string;
  tipo: string;
}

export function leerSeleccion(): string[] {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return [];
    const datos: unknown = JSON.parse(crudo);
    if (!Array.isArray(datos)) return [];
    return datos.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function guardarSeleccion(ids: string[]): boolean {
  try {
    localStorage.setItem(CLAVE, JSON.stringify([...new Set(ids)]));
    document.dispatchEvent(new CustomEvent('seleccion-cambio'));
    return true;
  } catch {
    anunciar(t('seleccion.avisoAlmacen'));
    return false;
  }
}

function anunciar(mensaje: string): void {
  const zona = document.querySelector<HTMLElement>('[data-aviso-seleccion]');
  if (zona) zona.textContent = mensaje;
}

function alternar(id: string): void {
  const actual = leerSeleccion();
  const estaba = actual.includes(id);
  const siguiente = estaba ? actual.filter((item) => item !== id) : [...actual, id];
  if (!guardarSeleccion(siguiente)) return;
  anunciar(estaba ? t('ficha.quitado') : t('ficha.anadido'));
}

export function actualizarBotones(): void {
  const ids = new Set(leerSeleccion());
  for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-seleccionar]')) {
    const id = boton.dataset.seleccionar ?? '';
    const activo = ids.has(id);
    boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
    boton.textContent = activo ? t('ficha.quitar') : t('ficha.seleccionar');
  }
}

function actualizarCuenta(): void {
  const total = leerSeleccion().length;
  for (const nodo of document.querySelectorAll<HTMLElement>('[data-cuenta-seleccion]')) {
    nodo.textContent = total > 0 ? String(total) : '';
  }
}

document.addEventListener('click', (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const boton = objetivo.closest<HTMLButtonElement>('[data-seleccionar]');
  if (!boton?.dataset.seleccionar) return;
  alternar(boton.dataset.seleccionar);
  actualizarBotones();
  actualizarCuenta();
});

document.addEventListener('seleccion-cambio', () => {
  actualizarBotones();
  actualizarCuenta();
});

function arrancar(): void {
  actualizarBotones();
  actualizarCuenta();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();

function indice(): FichaIndice[] {
  const nodo = document.querySelector<HTMLScriptElement>('#indice-recursos');
  if (!nodo?.textContent) return [];
  try {
    const datos: unknown = JSON.parse(nodo.textContent);
    if (!Array.isArray(datos)) return [];
    return datos.filter((item): item is FichaIndice => {
      if (!item || typeof item !== 'object') return false;
      return typeof (item as FichaIndice).id === 'string' && typeof (item as FichaIndice).titulo === 'string';
    });
  } catch {
    return [];
  }
}

function idsDeLaDireccion(): string[] | null {
  const params = new URLSearchParams(window.location.search);
  const crudo = params.get('ids');
  if (crudo === null) return null;
  return [...new Set(crudo.split(',').map((id) => id.trim()).filter(Boolean))];
}

export function iniciarGuia(): void {
  const lista = document.querySelector<HTMLElement>('#lista-guia');
  const aviso = document.querySelector<HTMLElement>('#estado-guia');
  const fecha = document.querySelector<HTMLTimeElement>('#fecha-guia');
  const copiar = document.querySelector<HTMLButtonElement>('#copiar-guia');
  const guardar = document.querySelector<HTMLButtonElement>('#guardar-guia');
  const imprimir = document.querySelector<HTMLButtonElement>('#imprimir-guia');
  if (!lista || !aviso) return;

  if (fecha) {
    const hoy = new Date();
    fecha.dateTime = hoy.toISOString().slice(0, 10);
    fecha.textContent = new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(hoy);
  }

  const porId = new Map(indice().map((ficha) => [ficha.id, ficha]));
  const compartida = idsDeLaDireccion();

  const pintar = (): void => {
    const ids = compartida ?? leerSeleccion();
    const fichas = ids.flatMap((id) => {
      const ficha = porId.get(id);
      return ficha ? [ficha] : [];
    });
    lista.replaceChildren();
    if (fichas.length === 0) {
      aviso.textContent = t('seleccion.vacia');
      return;
    }
    aviso.textContent = compartida ? t('seleccion.compartida') : '';
    const base = document.body.dataset.base ?? '/';
    for (const ficha of fichas) {
      const articulo = document.createElement('article');
      articulo.className = 'entrada-guia';
      const titulo = document.createElement('h2');
      const enlace = document.createElement('a');
      enlace.href = `${base}recursos/${ficha.id}/`;
      enlace.textContent = ficha.titulo;
      titulo.append(enlace);
      articulo.append(titulo);
      const meta = document.createElement('p');
      meta.className = 'guia-meta';
      const partes = [ficha.tipo, ficha.autoria.join(', '), ficha.anio ? String(ficha.anio) : ''].filter(Boolean);
      meta.textContent = partes.join(' · ');
      articulo.append(meta);
      const resumen = document.createElement('p');
      resumen.textContent = ficha.resumen;
      articulo.append(resumen);
      if (!compartida) {
        const quitar = document.createElement('button');
        quitar.type = 'button';
        quitar.className = 'boton boton-secundario no-imprimir';
        quitar.dataset.seleccionar = ficha.id;
        quitar.textContent = t('seleccion.quitar');
        articulo.append(quitar);
      }
      lista.append(articulo);
    }
    actualizarBotones();
  };

  pintar();
  if (!compartida) document.addEventListener('seleccion-cambio', pintar);

  copiar?.addEventListener('click', () => {
    const ids = (compartida ?? leerSeleccion()).join(',');
    const destino = new URL(window.location.href);
    destino.search = '';
    if (ids) destino.searchParams.set('ids', ids);
    const enlace = destino.toString();
    const zona = document.querySelector<HTMLElement>('#aviso-guia');
    if (typeof navigator.share === 'function') {
      void navigator.share({ title: t('seleccion.titulo'), url: enlace }).catch(() => {
        void copiarEnlace(enlace, zona);
      });
      return;
    }
    void copiarEnlace(enlace, zona);
  });

  guardar?.addEventListener('click', () => {
    if (!compartida) return;
    if (guardarSeleccion(compartida)) {
      const zona = document.querySelector<HTMLElement>('#aviso-guia');
      if (zona) zona.textContent = t('seleccion.guardada');
    }
  });

  imprimir?.addEventListener('click', () => window.print());
  if (guardar) guardar.hidden = compartida === null;
}

async function copiarEnlace(enlace: string, zona: HTMLElement | null): Promise<void> {
  try {
    await navigator.clipboard.writeText(enlace);
    if (zona) zona.textContent = t('seleccion.copiada');
  } catch {
    if (zona) zona.textContent = enlace;
  }
}
