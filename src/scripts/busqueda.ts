import { t } from '../i18n';

interface OpcionesPagefind {
  element: string;
  bundlePath: string;
  showImages: boolean;
  translations: Record<string, string>;
}

declare global {
  interface Window {
    PagefindUI?: new (opciones: OpcionesPagefind) => unknown;
  }
}

/** Carga Pagefind solo cuando alguien usa el buscador. En local, el formulario sigue valiendo. */
export function prepararPagefind(): void {
  const raiz = document.querySelector<HTMLElement>('#buscador');
  if (!raiz || raiz.dataset.pagefind === 'listo') return;

  const cargar = (): void => {
    if (raiz.dataset.pagefind === 'listo' || raiz.dataset.pagefind === 'cargando') return;
    raiz.dataset.pagefind = 'cargando';
    const base = document.body.dataset.base ?? import.meta.env.BASE_URL;
    const script = document.createElement('script');
    script.src = `${base}pagefind/pagefind-ui.js`;
    script.async = true;
    script.onload = () => {
      const Interfaz = window.PagefindUI;
      if (!Interfaz) {
        delete raiz.dataset.pagefind;
        return;
      }
      const estilo = document.createElement('link');
      estilo.rel = 'stylesheet';
      estilo.href = `${base}pagefind/pagefind-ui.css`;
      document.head.appendChild(estilo);
      new Interfaz({
        element: '#buscador',
        bundlePath: `${base}pagefind/`,
        showImages: false,
        translations: {
          placeholder: t('buscar.placeholder'),
          clear_search: t('buscar.limpiar'),
          load_more: t('buscar.mas'),
          search_label: t('buscar.etiqueta'),
          zero_results: t('buscar.placeholderVacio'),
          many_results: t('buscar.muchos'),
          one_result: t('buscar.uno'),
          searching: t('buscar.buscando'),
        },
      });
      raiz.dataset.pagefind = 'listo';
    };
    script.onerror = () => {
      delete raiz.dataset.pagefind;
    };
    document.head.appendChild(script);
  };

  raiz.addEventListener('focusin', cargar, { once: true });
}
