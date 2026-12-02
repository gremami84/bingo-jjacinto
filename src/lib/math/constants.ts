/**
 * Fuente UNICA de verdad de las dimensiones y de los rangos por columna del
 * bingo de 90 bolas. Ningun otro modulo debe redefinir estos valores.
 */
import type { NumeroBingo, RangoColumna } from '../../types';

export const FILAS = 3;
export const COLUMNAS = 9;
export const CELDAS_POR_CARTON = FILAS * COLUMNAS;
export const NUMEROS_POR_CARTON = 15;
export const NUMEROS_POR_FILA = 5;
export const MIN_NUMEROS_POR_COLUMNA = 1;
export const MAX_NUMEROS_POR_COLUMNA = 3;
export const MIN_BOLILLA = 1;
export const MAX_BOLILLA = 90;

/**
 * Rangos por decada. La columna 9 (indice 8) abarca 80..90: son 11 numeros y el
 * 90 pertenece a esta columna, no a la 8 (indice 7, 70..79).
 */
export const RANGOS_COLUMNA: readonly RangoColumna[] = Object.freeze([
  { min: 1, max: 9 },
  { min: 10, max: 19 },
  { min: 20, max: 29 },
  { min: 30, max: 39 },
  { min: 40, max: 49 },
  { min: 50, max: 59 },
  { min: 60, max: 69 },
  { min: 70, max: 79 },
  { min: 80, max: 90 },
]);

/** Guard de runtime: `true` solo para enteros entre 1 y 90. */
export function esNumeroBingo(valor: unknown): valor is NumeroBingo {
  return (
    typeof valor === 'number' &&
    Number.isInteger(valor) &&
    valor >= MIN_BOLILLA &&
    valor <= MAX_BOLILLA
  );
}

/** Devuelve el rango de una columna (0..8). Lanza `RangeError` si no existe. */
export function rangoDeColumna(columna: number): RangoColumna {
  const rango = RANGOS_COLUMNA[columna];
  if (rango === undefined) {
    throw new RangeError(
      `Columna fuera de rango: ${String(columna)} (se esperaba 0..${COLUMNAS - 1}).`,
    );
  }
  return rango;
}

/**
 * Columna (0..8) que corresponde a una bolilla 1..90.
 * El 90 es el unico caso especial: `Math.floor(90 / 10)` daria 9.
 */
export function columnaDeNumero(numero: NumeroBingo): number {
  if (!esNumeroBingo(numero)) {
    throw new RangeError(
      `Numero invalido: ${String(numero)} (se esperaba un entero entre ${MIN_BOLILLA} y ${MAX_BOLILLA}).`,
    );
  }
  return numero === MAX_BOLILLA ? COLUMNAS - 1 : Math.floor(numero / 10);
}

/** SHA-256 sincrono (exportado para tests). */
export { sha256Hex } from './matriz';