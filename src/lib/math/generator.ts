/**
 * Generador de cartones de bingo de 90 bolas (motor matemático puro).
 *
 * Algoritmo en dos fases:
 * 1. Construye una grilla de ocupación 3x9 (binaria) que cumple:
 *    - Cada fila tiene exactamente 5 unos (NUMEROS_POR_FILA).
 *    - Cada columna tiene entre 1 y 3 unos (MIN/MAX_NUMEROS_POR_COLUMNA).
 *    - Total de unos = 15 (NUMEROS_POR_CARTON).
 *    - NINGUNA columna queda vacía.
 * 2. Pobla cada columna con números únicos del rango correspondiente, ordenados
 *    ascendentemente de arriba hacia abajo.
 *
 * El generador es determinista si se proporciona `seed` (PRNG mulberry32).
 * Misma semilla => mismo carton (byte a byte).
 */
import type { CartonGenerado, NumeroBingo, MatrizCarton, OpcionesCarton, OpcionesLote } from '../../types';
import {
  COLUMNAS,
  FILAS,
  MAX_NUMEROS_POR_COLUMNA,
  NUMEROS_POR_CARTON,
  NUMEROS_POR_FILA,
  rangoDeColumna,
} from './constants';
import { extraerNumeros, hashMatriz } from './matriz';

/** PRNG mulberry32: rápido, estado de 32 bits, período 2^32. */
export function crearRng(seed: number): () => number {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r ^ (r >>> 7)) >>> 0;
    r = Math.imul(r ^ (r >>> 15), 1 | r);
    return ((r ^ (r >>> 7)) >>> 0) / 0x100000000;
  };
}

/**
 * Mezcla in-place (Fisher-Yates) usando el RNG proporcionado.
 */
function mezclar<T>(array: T[], rng: () => number): T[] {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Construye la grilla de ocupación (boolean[][] de 3x9).
 * Garantiza: 5 unos por fila, 1..3 por columna, total 15, ninguna columna vacía.
 */
function construirGrillaOcupacion(rng: () => number): boolean[][] {
  // 1) Cada columna empieza con 1 uno (ninguna vacía).
  const conteosColumna = new Array<number>(COLUMNAS).fill(1);
  // 6 unos extra para repartir (15 total - 9 base = 6).
  const extras = NUMEROS_POR_CARTON - COLUMNAS;
  const indices = Array.from({ length: COLUMNAS }, (_, i) => i);
  mezclar(indices, rng);
  for (let i = 0; i < extras; i += 1) {
    const col = indices[i];
    if (conteosColumna[col] < MAX_NUMEROS_POR_COLUMNA) {
      conteosColumna[col] += 1;
    } else {
      // Si la columna elegida ya está al máximo, buscar la siguiente con espacio.
      let k = (i + 1) % COLUMNAS;
      while (k !== i && conteosColumna[indices[k]] >= MAX_NUMEROS_POR_COLUMNA) {
        k = (k + 1) % COLUMNAS;
      }
      if (conteosColumna[indices[k]] < MAX_NUMEROS_POR_COLUMNA) {
        conteosColumna[indices[k]] += 1;
      }
    }
  }

  // 2) Asignar las posiciones de los unos por columna.
  //    Para cada columna, elegir qué filas (0..2) reciben un número.
  const filasOcupadasPorColumna: number[][] = [];
  for (let c = 0; c < COLUMNAS; c += 1) {
    const n = conteosColumna[c];
    const filas = [0, 1, 2];
    mezclar(filas, rng);
    filasOcupadasPorColumna.push(filas.slice(0, n).sort((a, b) => a - b));
  }

  // 3) Verificar que cada fila quede con exactamente 5 unos.
  //    Si no, repetir desde el paso 1 (probabilidad baja, se resuelve rápido).
  const unosPorFila = new Array<number>(FILAS).fill(0);
  for (let c = 0; c < COLUMNAS; c += 1) {
    for (const f of filasOcupadasPorColumna[c]) {
      unosPorFila[f] += 1;
    }
  }
  if (!unosPorFila.every((u) => u === NUMEROS_POR_FILA)) {
    // Raro: reintentar cambiando la semilla derivada.
    return construirGrillaOcupacion(() => rng());
  }

  // 4) Construir la matriz binaria final.
  const grilla = Array.from({ length: FILAS }, () => new Array<boolean>(COLUMNAS).fill(false));
  for (let c = 0; c < COLUMNAS; c += 1) {
    for (const f of filasOcupadasPorColumna[c]) {
      grilla[f][c] = true;
    }
  }
  return grilla;
}

/**
 * Pobla la grilla de ocupación con números reales de los rangos correctos.
 */
function poblarGrilla(grilla: boolean[][], rng: () => number): MatrizCarton {
  const matriz: (NumeroBingo | null)[][] = Array.from({ length: FILAS }, () =>
    new Array<NumeroBingo | null>(COLUMNAS).fill(null),
  );

  for (let c = 0; c < COLUMNAS; c += 1) {
    const rango = rangoDeColumna(c);
    const disponibles = Array.from(
      { length: rango.max - rango.min + 1 },
      (_, i) => (rango.min + i) as NumeroBingo,
    );
    // Elegir tantos números como unos haya en la columna, sin repetir.
    const elegidos = mezclar(disponibles, rng).slice(
      0,
      grilla.filter((fila) => fila[c]).length,
    );
    elegidos.sort((a, b) => a - b); // orden ascendente vertical

    let idx = 0;
    for (let f = 0; f < FILAS; f += 1) {
      if (grilla[f][c]) {
        matriz[f][c] = elegidos[idx];
        idx += 1;
      }
    }
  }
  return [matriz[0], matriz[1], matriz[2]] as MatrizCarton;
}

export function generarCarton(opts: OpcionesCarton = {}): CartonGenerado {
  const seed = opts.seed ?? Date.now();
  const rng = crearRng(seed);

  const grilla = construirGrillaOcupacion(rng);
  const matriz = poblarGrilla(grilla, rng);
  const numeros = extraerNumeros(matriz);
  const matriz_hash = hashMatriz(matriz);

  return {
    numero_carton: opts.numeroCarton ?? 1,
    matriz,
    numeros,
    matriz_hash,
  };
}

export function generarLote(cantidad: number, opts: OpcionesLote = {}): CartonGenerado[] {
  if (cantidad <= 0) return [];
  const seedBase = opts.seed ?? Date.now();
  const inicio = opts.numeroInicial ?? 1;

  const vistos = new Set<string>();
  const lote: CartonGenerado[] = [];

  for (let i = 0; i < cantidad; i += 1) {
    let carton: CartonGenerado | null = null;
    for (let intento = 0; intento < 100; intento += 1) {
      const seed = seedBase + i * 1000 + intento;
      const c = generarCarton({ seed, numeroCarton: inicio + i });
      if (!vistos.has(c.matriz_hash)) {
        vistos.add(c.matriz_hash);
        carton = c;
        break;
      }
    }
    if (carton === null) {
      throw new Error(
        'No se pudo generar un cartón único tras 100 intentos (colisión de hash).',
      );
    }
    lote.push(carton);
  }
  return lote;
}