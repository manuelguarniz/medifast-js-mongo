/** Filas por página en todos los listados paginados (igual que medifast). */
export const POR_PAGINA = 10;

/**
 * Página de un listado: una página inválida o fuera de rango se ajusta a la más cercana. `paginas` trae los números
 * a mostrar, con null donde va "…" (la primera, la última y las vecinas de la actual).
 */
export function paginar(pagina, totalFilas, porPagina = POR_PAGINA) {
  const totalPaginas = Math.max(1, Math.ceil(totalFilas / porPagina));
  const leida = Number.parseInt(String(pagina ?? '').trim(), 10);
  const actual = Math.min(Math.max(Number.isNaN(leida) ? 1 : leida, 1), totalPaginas);
  const paginas = [];
  for (let n = 1; n <= totalPaginas; n++) {
    if (n === 1 || n === totalPaginas || Math.abs(n - actual) <= 1) paginas.push(n);
    else if (paginas.at(-1) !== null) paginas.push(null);
  }
  const inicio = (actual - 1) * porPagina;
  return { actual, totalPaginas, totalFilas, porPagina, inicio, fin: Math.min(inicio + porPagina, totalFilas), paginas };
}
