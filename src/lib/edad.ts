export const FRANJAS = [
  { id: '0-3', desde: 0 },
  { id: '3-6', desde: 3 },
  { id: '6-9', desde: 6 },
  { id: '9-12', desde: 9 },
  { id: '12-16', desde: 12 },
  { id: '16+', desde: 16 },
] as const;

export type IdFranja = (typeof FRANJAS)[number]['id'] | 'adultos';

/** La franja que contiene la edad mínima y todas las siguientes. `null` es para adultas y adultos. */
export function franjasDe(edadMin: number | null): IdFranja[] {
  if (edadMin === null) return ['adultos'];
  const indice = FRANJAS.findIndex((franja, posicion) => {
    const siguiente = FRANJAS[posicion + 1];
    const tope = siguiente ? siguiente.desde : Number.POSITIVE_INFINITY;
    return edadMin >= franja.desde && edadMin < tope;
  });
  if (indice < 0) return ['adultos'];
  return FRANJAS.slice(indice).map((franja) => franja.id);
}
