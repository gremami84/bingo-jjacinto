/**
 * Validacion estructural, normalizacion y firma canonica de matrices 3x9.
 *
 * Este modulo es puro: sin efectos secundarios, sin DOM, sin red y sin
 * dependencias externas. El hash SHA-256 esta implementado aqui mismo (version
 * sincronica) para que `generarCarton` siga siendo sincrono y pueda correr
 * dentro de un Web Worker sin `await`.
 */
import type {
  CeldaBingo,
  CodigoErrorMatriz,
  ErrorMatriz,
  MatrizCarton,
  NumeroBingo,
  ResultadoValidacion,
} from '../../types';
import {
  COLUMNAS,
  FILAS,
  MAX_NUMEROS_POR_COLUMNA,
  MIN_NUMEROS_POR_COLUMNA,
  NUMEROS_POR_CARTON,
  NUMEROS_POR_FILA,
  esNumeroBingo,
  rangoDeColumna,
} from './constants';

/** Error lanzado por `normalizarMatriz` cuando la matriz no cumple las reglas. */
export class MatrizInvalidaError extends Error {
  readonly codigo: CodigoErrorMatriz;
  readonly errores: readonly ErrorMatriz[];

  constructor(errores: readonly ErrorMatriz[]) {
    const primero = errores[0];
    super(primero === undefined ? 'Matriz invalida.' : `${primero.codigo}: ${primero.mensaje}`);
    this.name = 'MatrizInvalidaError';
    this.errores = errores;
    this.codigo = primero === undefined ? 'DIMENSION' : primero.codigo;
  }
}

/** Guard de celda: `null` o un entero 1..90. Nada mas. */
export function esCeldaBingo(valor: unknown): valor is CeldaBingo {
  return valor === null || esNumeroBingo(valor);
}

function describir(valor: unknown): string {
  if (valor === undefined) return 'undefined';
  if (valor === null) return 'null';
  if (typeof valor === 'string') return `"${valor}"`;
  return String(valor);
}

function crearError(
  codigo: CodigoErrorMatriz,
  mensaje: string,
  fila?: number,
  columna?: number,
): ErrorMatriz {
  return { codigo, mensaje, fila, columna };
}

/**
 * Valida una matriz contra TODAS las reglas del bingo de 90 bolas y devuelve un
 * resultado discriminado (nunca lanza). Reglas verificadas:
 *
 * 1. 3 filas de 9 celdas.
 * 2. Cada celda es `null` o un entero 1..90 (`""` y `undefined` son invalidos).
 * 3. Exactamente 15 numeros por carton.
 * 4. Exactamente 5 numeros por fila.
 * 5. Entre 1 y 3 numeros por columna: ninguna columna vacia.
 * 6. Cada numero cae en el rango de su columna (col 9 = 80..90).
 * 7. Sin numeros repetidos.
 * 8. Cada columna ordenada ascendentemente de arriba hacia abajo.
 */
export function validarMatriz(entrada: unknown): ResultadoValidacion {
  if (!Array.isArray(entrada) || entrada.length !== FILAS) {
    const recibidas = Array.isArray(entrada) ? String(entrada.length) : typeof entrada;
    return {
      valida: false,
      errores: [
        crearError('DIMENSION', `Se esperaban ${FILAS} filas; se recibieron ${recibidas}.`),
      ],
    };
  }

  const errores: ErrorMatriz[] = [];
  const filas: CeldaBingo[][] = [];

  for (let f = 0; f < FILAS; f += 1) {
    const fila: unknown = entrada[f];
    if (!Array.isArray(fila) || fila.length !== COLUMNAS) {
      errores.push(
        crearError('DIMENSION', `La fila ${f} debe tener ${COLUMNAS} celdas.`, f),
      );
      continue;
    }
    const celdas: CeldaBingo[] = [];
    for (let c = 0; c < COLUMNAS; c += 1) {
      const valor: unknown = fila[c];
      if (!esCeldaBingo(valor)) {
        errores.push(
          crearError(
            'CELDA_INVALIDA',
            `Celda invalida en fila ${f}, columna ${c}: solo se admite un entero 1..90 o null (recibido ${describir(valor)}).`,
            f,
            c,
          ),
        );
        celdas.push(null);
        continue;
      }
      celdas.push(valor);
    }
    filas.push(celdas);
  }

  if (filas.length !== FILAS) {
    return { valida: false, errores };
  }

  const matriz: MatrizCarton = [filas[0], filas[1], filas[2]];

  let total = 0;
  for (let f = 0; f < FILAS; f += 1) {
    let enFila = 0;
    for (let c = 0; c < COLUMNAS; c += 1) {
      if (filas[f][c] !== null) enFila += 1;
    }
    total += enFila;
    if (enFila !== NUMEROS_POR_FILA) {
      errores.push(
        crearError(
          'FILA_INVALIDA',
          `La fila ${f} tiene ${enFila} numeros; se esperaban ${NUMEROS_POR_FILA}.`,
          f,
        ),
      );
    }
  }

  if (total !== NUMEROS_POR_CARTON) {
    errores.push(
      crearError(
        'TOTAL_NUMEROS',
        `El carton tiene ${total} numeros; se esperaban ${NUMEROS_POR_CARTON}.`,
      ),
    );
  }

  const vistos = new Set<NumeroBingo>();

  for (let c = 0; c < COLUMNAS; c += 1) {
    const rango = rangoDeColumna(c);
    const numerosColumna: NumeroBingo[] = [];

    for (let f = 0; f < FILAS; f += 1) {
      const celda = filas[f][c];
      if (celda === null) continue;
      numerosColumna.push(celda);

      if (vistos.has(celda)) {
        errores.push(
          crearError('DUPLICADO', `El numero ${celda} aparece mas de una vez (columna ${c}).`, f, c),
        );
      } else {
        vistos.add(celda);
      }

      if (celda < rango.min || celda > rango.max) {
        errores.push(
          crearError(
            'RANGO_COLUMNA',
            `El numero ${celda} no pertenece a la columna ${c} (${rango.min}..${rango.max}).`,
            f,
            c,
          ),
        );
      }
    }

    if (
      numerosColumna.length < MIN_NUMEROS_POR_COLUMNA ||
      numerosColumna.length > MAX_NUMEROS_POR_COLUMNA
    ) {
      errores.push(
        crearError(
          'COLUMNA_INVALIDA',
          `La columna ${c} tiene ${numerosColumna.length} numeros; se esperaban entre ${MIN_NUMEROS_POR_COLUMNA} y ${MAX_NUMEROS_POR_COLUMNA}.`,
          undefined,
          c,
        ),
      );
    }

    for (let i = 1; i < numerosColumna.length; i += 1) {
      const anterior = numerosColumna[i - 1];
      const actual = numerosColumna[i];
      if (actual <= anterior) {
        errores.push(
          crearError(
            'ORDEN_COLUMNA',
            `La columna ${c} no esta ordenada ascendentemente (${anterior} antes de ${actual}).`,
            undefined,
            c,
          ),
        );
      }
    }
  }

  if (errores.length > 0) {
    return { valida: false, errores };
  }
  return { valida: true, matriz };
}

/**
 * Normaliza una matriz de origen externo (p. ej. OCR o JSONB de Supabase).
 * No coacciona nada: si la matriz no es valida, lanza `MatrizInvalidaError`
 * con la lista completa de errores.
 */
export function normalizarMatriz(entrada: unknown): MatrizCarton {
  const resultado = validarMatriz(entrada);
  if (!resultado.valida) {
    throw new MatrizInvalidaError(resultado.errores);
  }
  return resultado.matriz;
}

/** Los 15 numeros del carton en orden de lectura (fila por fila). */
export function extraerNumeros(matriz: MatrizCarton): NumeroBingo[] {
  const numeros: NumeroBingo[] = [];
  for (const fila of matriz) {
    for (const celda of fila) {
      if (celda !== null) numeros.push(celda);
    }
  }
  return numeros;
}

/**
 * Serializacion canonica: celdas vacias como cadena vacia, celdas separadas por
 * coma y filas por punto y coma. Es la representacion que se hashea.
 */
export function serializarMatriz(matriz: MatrizCarton): string {
  return matriz
    .map((fila) => fila.map((celda) => (celda === null ? '' : String(celda))).join(','))
    .join(';');
}

/* ------------------------------------------------------------------ */
/* SHA-256 sincrono (FIPS 180-4), sin dependencias ni APIs del entorno */
/* ------------------------------------------------------------------ */

const K_SHA256: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

/** Codificacion UTF-8 manual: evita depender de `TextEncoder` o de `Buffer`. */
function bytesUtf8(texto: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < texto.length; i += 1) {
    const cp = texto.codePointAt(i);
    if (cp === undefined) continue;
    if (cp > 0xffff) i += 1;
    if (cp < 0x80) {
      bytes.push(cp);
    } else if (cp < 0x800) {
      bytes.push(0xc0 | (cp >>> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      bytes.push(0xe0 | (cp >>> 12), 0x80 | ((cp >>> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >>> 18),
        0x80 | ((cp >>> 12) & 0x3f),
        0x80 | ((cp >>> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return bytes;
}

/**
 * SHA-256 de un texto UTF-8, devuelto como 64 caracteres hexadecimales.
 * Expuesto porque es la primitiva que respalda `matriz_hash` y se verifica
 * contra los vectores oficiales de FIPS 180-4.
 */
export function sha256Hex(texto: string): string {
  const datos = bytesUtf8(texto);
  const bits = datos.length * 8;

  const relleno = datos.slice();
  relleno.push(0x80);
  while (relleno.length % 64 !== 56) relleno.push(0);
  const alto = Math.floor(bits / 0x100000000);
  const bajo = bits >>> 0;
  relleno.push(
    (alto >>> 24) & 0xff,
    (alto >>> 16) & 0xff,
    (alto >>> 8) & 0xff,
    alto & 0xff,
    (bajo >>> 24) & 0xff,
    (bajo >>> 16) & 0xff,
    (bajo >>> 8) & 0xff,
    bajo & 0xff,
  );

  const estado = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const w = new Array<number>(64).fill(0);

  for (let bloque = 0; bloque < relleno.length; bloque += 64) {
    for (let i = 0; i < 16; i += 1) {
      const j = bloque + i * 4;
      w[i] =
        ((relleno[j] << 24) | (relleno[j + 1] << 16) | (relleno[j + 2] << 8) | relleno[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = estado[0];
    let b = estado[1];
    let c = estado[2];
    let d = estado[3];
    let e = estado[4];
    let f = estado[5];
    let g = estado[6];
    let h = estado[7];

    for (let i = 0; i < 64; i += 1) {
      const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const t1 = (h + s1 + ch + K_SHA256[i] + w[i]) >>> 0;
      const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const t2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }

    estado[0] = (estado[0] + a) >>> 0;
    estado[1] = (estado[1] + b) >>> 0;
    estado[2] = (estado[2] + c) >>> 0;
    estado[3] = (estado[3] + d) >>> 0;
    estado[4] = (estado[4] + e) >>> 0;
    estado[5] = (estado[5] + f) >>> 0;
    estado[6] = (estado[6] + g) >>> 0;
    estado[7] = (estado[7] + h) >>> 0;
  }

  return estado.map((valor) => valor.toString(16).padStart(8, '0')).join('');
}

/** Firma canonica de una matriz: SHA-256 hex de `serializarMatriz`. */
export function hashMatriz(matriz: MatrizCarton): string {
  return sha256Hex(serializarMatriz(matriz));
}

// Re-exportar para que validator.ts pueda importarlos de aqui
export { FILAS, NUMEROS_POR_FILA } from './constants';