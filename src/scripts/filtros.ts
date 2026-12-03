import { coincide, type Criterios } from '../lib/filtros';
import { t } from '../i18n';
import { normalizar } from '../lib/texto';

const form = document.querySelector<HTMLFormElement>('#filtros');
const rejilla = document.querySelector<HTMLElement>('#rejilla');
const contador = document.querySelector<HTMLElement>('#contador');
const vacio = document.querySelector<HTMLElement>('#vacio');
const evidencia = document.querySelector<HTMLElement>('#filtro-evidencia');
const abrir = document.querySelector<HTMLButtonElement>('#abrir-filtros');

if (form && rejilla && contador && vacio && evidencia) {
  const tarjetas = [...rejilla.querySelectorAll<HTMLElement>('.tarjeta')];
  let reloj = 0;

  const leerParametros = (): Criterios & { orden: string } => {
    const params = new URLSearchParams(window.location.search);
    const lista = (clave: string): string[] => {
      const bruto = params.getAll(clave).flatMap((parte) => parte.split(','));
      return [...new Set(bruto.map((item) => item.trim()).filter(Boolean))];
    };
    return {
      tipo: lista('tipo'),
      publico: lista('publico'),
      edad: lista('edad'),
      tema: lista('tema'),
      idioma: lista('idioma'),
      evidencia: lista('evidencia'),
      q: params.get('q') ?? '',
      orden: params.get('orden') ?? 'relevancia',
    };
  };

  const marcados = (nombre: string): string[] =>
    [...form.querySelectorAll<HTMLInputElement>(`input[name="${nombre}"]:checked`)].map(
      (input) => input.value,
    );

  const leerFormulario = (): Criterios & { orden: string } => {
    const orden = form.querySelector<HTMLSelectElement>('#orden');
    const texto = form.querySelector<HTMLInputElement>('#q-catalogo');
    return {
      tipo: marcados('tipo'),
      publico: marcados('publico'),
      edad: marcados('edad'),
      tema: marcados('tema'),
      idioma: marcados('idioma'),
      evidencia: marcados('evidencia'),
      q: texto?.value ?? '',
      orden: orden?.value ?? 'relevancia',
    };
  };

  const evidenciaVisible = (criterios: Criterios): boolean =>
    criterios.tipo.some((tipo) => tipo === 'estudio' || tipo === 'informe');

  const sincronizar = (criterios: Criterios & { orden: string }): void => {
    const nombres = ['tipo', 'publico', 'edad', 'tema', 'idioma', 'evidencia'] as const;
    for (const nombre of nombres) {
      const activos = new Set(criterios[nombre]);
      for (const input of form.querySelectorAll<HTMLInputElement>(`input[name="${nombre}"]`)) {
        input.checked = activos.has(input.value);
      }
    }
    const texto = form.querySelector<HTMLInputElement>('#q-catalogo');
    const orden = form.querySelector<HTMLSelectElement>('#orden');
    if (texto && texto.value !== criterios.q) texto.value = criterios.q;
    if (orden) orden.value = criterios.orden;
    evidencia.hidden = !evidenciaVisible(criterios);
  };

  const escribir = (criterios: Criterios & { orden: string }, modo: 'push' | 'replace'): void => {
    const params = new URLSearchParams();
    const pares: [string, string[]][] = [
      ['tipo', criterios.tipo],
      ['publico', criterios.publico],
      ['edad', criterios.edad],
      ['tema', criterios.tema],
      ['idioma', criterios.idioma],
    ];
    if (evidenciaVisible(criterios)) pares.push(['evidencia', criterios.evidencia]);
    for (const [clave, lista] of pares) {
      if (lista.length > 0) params.set(clave, lista.join(','));
    }
    if (criterios.q.trim()) params.set('q', criterios.q.trim());
    if (criterios.orden && criterios.orden !== 'relevancia') params.set('orden', criterios.orden);
    const qs = params.toString();
    const destino = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    const actual = `${window.location.pathname}${window.location.search}`;
    if (destino !== actual) {
      window.history[modo === 'push' ? 'pushState' : 'replaceState'](null, '', destino);
    }
  };

  const puntos = (tarjeta: HTMLElement, consulta: string): number => {
    const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
    const titulo = normalizar(tarjeta.dataset.titulo ?? '');
    const texto = tarjeta.dataset.busca ?? '';
    return palabras.reduce((total, palabra) => {
      let suma = total;
      if (titulo.includes(palabra)) suma += 5;
      if (texto.includes(palabra)) suma += 1;
      return suma;
    }, 0);
  };

  const aplicar = (): void => {
    const criterios = leerParametros();
    sincronizar(criterios);
    const visibles = tarjetas.filter((tarjeta) =>
      coincide(
        {
          tipo: tarjeta.dataset.tipo ?? '',
          publico: (tarjeta.dataset.publico ?? '').split(' ').filter(Boolean),
          edad: (tarjeta.dataset.edad ?? '').split(' ').filter(Boolean),
          temas: (tarjeta.dataset.temas ?? '').split(' ').filter(Boolean),
          idioma: tarjeta.dataset.idioma ?? '',
          evidencia: tarjeta.dataset.evidencia ?? '',
          texto: tarjeta.dataset.busca ?? '',
        },
        criterios,
      ),
    );
    const conjunto = new Set(visibles);
    for (const tarjeta of tarjetas) {
      const ocultar = !conjunto.has(tarjeta);
      if (tarjeta.hidden !== ocultar) tarjeta.hidden = ocultar;
    }

    const reordenar = criterios.orden !== 'relevancia' || criterios.q.trim() !== '';
    if (reordenar) {
      const ordenadas = [...visibles].sort((a, b) => {
        if (criterios.orden === 'titulo') {
          return (a.dataset.titulo ?? '').localeCompare(b.dataset.titulo ?? '', 'es');
        }
        if (criterios.orden === 'recientes') {
          const porAlta = (b.dataset.alta ?? '').localeCompare(a.dataset.alta ?? '');
          if (porAlta !== 0) return porAlta;
          const porAnio = Number(b.dataset.anio || 0) - Number(a.dataset.anio || 0);
          if (porAnio !== 0) return porAnio;
        }
        if (criterios.q.trim()) {
          const diferencia = puntos(b, criterios.q) - puntos(a, criterios.q);
          if (diferencia !== 0) return diferencia;
        }
        return Number(a.dataset.orden ?? 0) - Number(b.dataset.orden ?? 0);
      });
      for (const tarjeta of ordenadas) rejilla.append(tarjeta);
    }

    contador.textContent =
      visibles.length === 1
        ? t('catalogo.unResultado')
        : t('catalogo.resultados', { n: visibles.length });
    vacio.hidden = visibles.length > 0;
  };

  form.addEventListener('change', (evento) => {
    const origen = evento.target;
    if (origen instanceof HTMLInputElement && origen.id === 'q-catalogo') return;
    const criterios = leerFormulario();
    if (!evidenciaVisible(criterios)) criterios.evidencia = [];
    escribir(criterios, 'push');
    aplicar();
  });

  form.addEventListener('input', (evento) => {
    const origen = evento.target;
    if (!(origen instanceof HTMLInputElement) || origen.id !== 'q-catalogo') return;
    window.clearTimeout(reloj);
    reloj = window.setTimeout(() => {
      const criterios = leerFormulario();
      escribir(criterios, 'replace');
      aplicar();
    }, 220);
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const criterios = leerFormulario();
    escribir(criterios, 'push');
    aplicar();
  });

  window.addEventListener('popstate', aplicar);
  aplicar();
}

abrir?.addEventListener('click', () => {
  const panel = document.querySelector('#filtros');
  if (!panel || !abrir) return;
  const abierto = panel.classList.toggle('abiertos');
  abrir.setAttribute('aria-expanded', abierto ? 'true' : 'false');
});
