/**
 * Tipos del dominio Bingo Jacinto (90 bolas).
 *
 * Este archivo es solo de declaraciones: no tiene codigo en tiempo de ejecucion.
 *
 * Regla de vacios: el UNICO valor valido para una celda vacia es `null`.
 * `""` y `undefined` estan PROHIBIDOS y son rechazados por `validarMatriz`.
 */

/** Numero de bolilla o de celda. Siempre entero en 1..90; se valida en runtime. */
export type NumeroBingo = number;

/** Celda de un carton: un numero del 1 al 90, o `null` si la celda esta vacia. */
export type CeldaBingo = NumeroBingo | null;

/** Una fila de carton: 9 celdas (la longitud se verifica en runtime). */
export type FilaCarton = readonly CeldaBingo[];

/** Matriz de carton 3x9. Las 3 filas las garantiza el tipo; las 9 columnas, el runtime. */
export type MatrizCarton = readonly [FilaCarton, FilaCarton, FilaCarton];

/** Rango inclusive de numeros admitidos en una columna. */
export interface RangoColumna {
  readonly min: NumeroBingo;
  readonly max: NumeroBingo;
}

/** Carton listo para persistir (equivale a una fila de la tabla `cartones`). */
export interface CartonGenerado {
  readonly numero_carton: number;
  readonly matriz: MatrizCarton;
  /** Los 15 numeros en orden de lectura (fila por fila, de izquierda a derecha). */
  readonly numeros: readonly NumeroBingo[];
  /** SHA-256 hex de la serializacion canonica de la matriz. */
  readonly matriz_hash: string;
}

/** Motivos por los que una matriz puede ser rechazada. */
export type CodigoErrorMatriz =
  | 'DIMENSION'
  | 'CELDA_INVALIDA'
  | 'RANGO_COLUMNA'
  | 'TOTAL_NUMEROS'
  | 'FILA_INVALIDA'
  | 'COLUMNA_INVALIDA'
  | 'DUPLICADO'
  | 'ORDEN_COLUMNA';

export interface ErrorMatriz {
  readonly codigo: CodigoErrorMatriz;
  readonly mensaje: string;
  readonly fila?: number;
  readonly columna?: number;
}

/** Resultado discriminado de la validacion de una matriz. */
export type ResultadoValidacion =
  | { readonly valida: true; readonly matriz: MatrizCarton }
  | { readonly valida: false; readonly errores: readonly ErrorMatriz[] };

export type TipoPremio = 'linea' | 'bingo';

/** Entrada de la evaluacion de un sorteo. */
export interface CartonParaEvaluar {
  readonly numero_carton: number;
  readonly matriz: MatrizCarton;
}

/** Premio registrado. `orden_bolilla` es 1-based (1..90). */
export interface Ganador {
  readonly numero_carton: number;
  readonly tipo_premio: TipoPremio;
  readonly orden_bolilla: number;
}

/** Estado de un carton frente a las bolillas ya sorteadas. */
export interface EstadoCarton {
  readonly numero_carton: number;
  /** Cuantos de sus 15 numeros ya salieron (0..15). */
  readonly aciertos: number;
  /** Numeros que le faltan para bingo, ordenados de menor a mayor. */
  readonly faltantes_bingo: readonly NumeroBingo[];
  /** Indice de la primera fila completa (0..2), o `null` si no hay ninguna. */
  readonly linea: number | null;
  readonly bingo: boolean;
}

export interface EstadoLinea {
  readonly fila: number;
  readonly aciertos: number;
  readonly faltantes: readonly NumeroBingo[];
}

export interface ResultadoFaltantes {
  /** Numeros que faltan para bingo (los 15). */
  readonly bingo: readonly NumeroBingo[];
  readonly lineas: readonly EstadoLinea[];
}

export interface ResultadoSorteo {
  /** Bolillas efectivamente consideradas, en orden y sin repetidos. */
  readonly bolillas: readonly NumeroBingo[];
  /** Todos los premios en orden de registro. */
  readonly ganadores: readonly Ganador[];
  readonly lineas: readonly Ganador[];
  readonly bingos: readonly Ganador[];
  readonly cartones: readonly EstadoCarton[];
}

export interface OpcionesCarton {
  /** Semilla del PRNG. Misma semilla => mismo carton. */
  readonly seed?: number;
  readonly numeroCarton?: number;
}

export interface OpcionesLote {
  readonly seed?: number;
  /** Numero del primer carton del lote (los siguientes son consecutivos). */
  readonly numeroInicial?: number;
}

/** Acepta tanto una lista ordenada como un conjunto de bolillas sorteadas. */
export type ConjuntoBolillas = readonly NumeroBingo[] | ReadonlySet<NumeroBingo>;
