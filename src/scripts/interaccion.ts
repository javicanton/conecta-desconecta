import { t } from '../i18n';

function avisar(boton: HTMLButtonElement, mensaje: string): void {
  const zona = boton.parentElement?.querySelector<HTMLElement>('[data-aviso]');
  if (zona) zona.textContent = mensaje;
}

async function compartir(boton: HTMLButtonElement): Promise<void> {
  const enlace = boton.dataset.enlace ?? window.location.href;
  const titulo = boton.dataset.titulo ?? document.title;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: titulo, text: titulo, url: enlace });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(enlace);
    avisar(boton, t('ficha.enlaceCopiado'));
  } catch {
    avisar(boton, enlace);
  }
}

document.addEventListener('click', (evento) => {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return;
  const boton = objetivo.closest<HTMLButtonElement>('[data-compartir]');
  if (!boton) return;
  void compartir(boton);
});
