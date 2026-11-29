/**
 * Sentido en que se lee un índice (ING-003).
 *
 * El WQI y el DWQI son opuestos: en el WQI el número alto es bueno, en el DWQI y en el IRCA el
 * número alto es malo. Con la muestra de ejemplo del sitio salen WQI 89.79 «Buena» y DWQI 89.77
 * «Muy pobre» uno junto al otro, y sin esta aclaración parecen contradictorios.
 *
 * El sentido NO se deduce del orden de las bandas (las tres tablas van de menor a mayor): se declara
 * explícito junto a las bandas de cada índice, y la pantalla compone la frase desde ese dato. Una sola
 * fuente para la tarjeta de hoy y para la barra con bandas que dibujará Diseño.
 */

export type ScaleDirection = "higher-is-better" | "lower-is-better";

export interface IndexScale {
  min: number;
  max: number;
  /** La última banda no tiene techo (p. ej. DWQI «mayor de 100»). `max` es el techo de la penúltima. */
  openTop: boolean;
  direction: ScaleDirection;
}

interface Band {
  min: number;
  max: number;
}

export function buildScale(
  bands: readonly Band[],
  direction: ScaleDirection,
  { openTop = false }: { openTop?: boolean } = {},
): IndexScale {
  const top = openTop ? bands[bands.length - 2] : bands[bands.length - 1];
  return { min: bands[0].min, max: top.max, openTop, direction };
}

/** «Escala de 0 a 100 · más alto es mejor». */
export function describeScale(scale: IndexScale): string {
  const techo = scale.openTop ? `${scale.max} o más` : `${scale.max}`;
  const sentido = scale.direction === "higher-is-better" ? "más alto es mejor" : "más bajo es mejor";
  return `Escala de ${scale.min} a ${techo} · ${sentido}`;
}
