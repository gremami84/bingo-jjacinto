import { describe, it, expect } from 'vitest';
import { generarCarton, generarLote } from '../math/generator';
import {
  validarMatriz,
  normalizarMatriz,
  extraerNumeros,
  serializarMatriz,
  hashMatriz,
  MatrizInvalidaError,
  esCeldaBingo,
} from '../math/matriz';
import {
  FILAS,
  COLUMNAS,
  NUMEROS_POR_CARTON,
  NUMEROS_POR_FILA,
  MIN_NUMEROS_POR_COLUMNA,
  MAX_NUMEROS_POR_COLUMNA,
} from '../math/constants';
import type { NumeroBingo } from '../../types';

describe('generador de cartones', () => {
  it('misma semilla => mismo hash (determinismo)', () => {
    const c1 = generarCarton({ seed: 12345, numeroCarton: 42 });
    const c2 = generarCarton({ seed: 12345, numeroCarton: 99 });
    expect(c1.matriz_hash).toBe(c2.matriz_hash);
    expect(c1.numero_carton).toBe(42);
    expect(c2.numero_carton).toBe(99);
  });

  it('estructura basica: 3x9, 27 celdas, vacios solo null', () => {
    const c = generarCarton({ seed: 42 });
    expect(c.matriz.length).toBe(FILAS);
    for (const fila of c.matriz) {
      expect(fila.length).toBe(COLUMNAS);
      for (const celda of fila) {
        expect(esCeldaBingo(celda)).toBe(true);
      }
    }
  });

  it('exactamente 15 numeros por carton', () => {
    const c = generarCarton({ seed: 1 });
    expect(c.numeros.length).toBe(NUMEROS_POR_CARTON);
    expect(extraerNumeros(c.matriz).length).toBe(NUMEROS_POR_CARTON);
  });

  it('5 numeros por fila, 1..3 por columna, ninguna columna vacia', () => {
    const c = generarCarton({ seed: 7 });
    // por fila
    for (const fila of c.matriz) {
      const n = fila.filter((x) => x !== null).length;
      expect(n).toBe(NUMEROS_POR_FILA);
    }
    // por columna
    for (let col = 0; col < COLUMNAS; col += 1) {
      const n = c.matriz.filter((fila) => fila[col] !== null).length;
      expect(n).toBeGreaterThanOrEqual(MIN_NUMEROS_POR_COLUMNA);
      expect(n).toBeLessThanOrEqual(MAX_NUMEROS_POR_COLUMNA);
    }
  });

  it('sin numeros repetidos dentro del carton', () => {
    const c = generarCarton({ seed: 11 });
    const unicos = new Set(c.numeros);
    expect(unicos.size).toBe(NUMEROS_POR_CARTON);
  });

  it('cada numero en el rango de su columna (incluyendo 80..90 en col 8)', () => {
    const c = generarCarton({ seed: 13 });
    for (let f = 0; f < FILAS; f += 1) {
      for (let col = 0; col < COLUMNAS; col += 1) {
        const n = c.matriz[f][col];
        if (n !== null) {
          const rango = { min: [1,10,20,30,40,50,60,70,80][col], max: [9,19,29,39,49,59,69,79,90][col] };
          expect(n).toBeGreaterThanOrEqual(rango.min);
          expect(n).toBeLessThanOrEqual(rango.max);
        }
      }
    }
  });

  it('columna 8 (indice 8) siempre 80..90; columna 7 (indice 7) siempre 70..79', () => {
    const c = generarCarton({ seed: 999 });
    for (let f = 0; f < FILAS; f += 1) {
      const n8 = c.matriz[f][8];
      const n7 = c.matriz[f][7];
      if (n8 !== null) {
        expect(n8).toBeGreaterThanOrEqual(80);
        expect(n8).toBeLessThanOrEqual(90);
      }
      if (n7 !== null) {
        expect(n7).toBeGreaterThanOrEqual(70);
        expect(n7).toBeLessThanOrEqual(79);
      }
    }
  });

  it('orden ascendente dentro de cada columna', () => {
    const c = generarCarton({ seed: 17 });
    for (let col = 0; col < COLUMNAS; col += 1) {
      const numerosCol = c.matriz
        .map((fila) => fila[col])
        .filter((x): x is NumeroBingo => x !== null);
      for (let i = 1; i < numerosCol.length; i += 1) {
        expect(numerosCol[i]).toBeGreaterThan(numerosCol[i - 1]);
      }
    }
  });

  it('validarMatriz acepta cartones generados', () => {
    const c = generarCarton({ seed: 19 });
    const r = validarMatriz(c.matriz);
    expect(r.valida).toBe(true);
  });

  it('normalizarMatriz lanza si matriz invalida', () => {
    const mala = [
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      [null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null],
    ];
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('generarLote(500) => hashes unicos y numero_carton consecutivos', () => {
    const lote = generarLote(500, { seed: 9999, numeroInicial: 100 });
    expect(lote.length).toBe(500);
    const hashes = new Set(lote.map((c) => c.matriz_hash));
    expect(hashes.size).toBe(500);
    for (let i = 0; i < 500; i += 1) {
      expect(lote[i].numero_carton).toBe(100 + i);
    }
  });

  it('test masivo: 10.000 cartones validos, hashes unicos', () => {
    const inicio = Date.now();
    const lote = generarLote(10_000, { seed: 2026 });
    const duracion = Date.now() - inicio;
    console.log(`[generarLote 10k] ${duracion} ms`);
    expect(lote.length).toBe(10_000);
    const hashes = new Set(lote.map((c) => c.matriz_hash));
    expect(hashes.size).toBe(10_000);
    // verificación rápida de invariantes en muestra
    for (let i = 0; i < 100; i += 1) {
      const c = lote[i];
      const r = validarMatriz(c.matriz);
      expect(r.valida).toBe(true);
      // columna 9 = 80..90
      for (let f = 0; f < 3; f += 1) {
        if (c.matriz[f][8] !== null) {
          expect(c.matriz[f][8]).toBeGreaterThanOrEqual(80);
          expect(c.matriz[f][8]).toBeLessThanOrEqual(90);
        }
        if (c.matriz[f][7] !== null) {
          expect(c.matriz[f][7]).toBeGreaterThanOrEqual(70);
          expect(c.matriz[f][7]).toBeLessThanOrEqual(79);
        }
      }
    }
  });

  it('serializacion y hash: canonico y estable', () => {
    const c = generarCarton({ seed: 555 });
    const s = serializarMatriz(c.matriz);
    expect(typeof s).toBe('string');
    expect(hashMatriz(c.matriz)).toBe(c.matriz_hash);
    // null -> ""
    expect(s).toContain(',,');
  });

  it('esCeldaBingo', () => {
    expect(esCeldaBingo(null)).toBe(true);
    expect(esCeldaBingo(1)).toBe(true);
    expect(esCeldaBingo(90)).toBe(true);
    expect(esCeldaBingo(0)).toBe(false);
    expect(esCeldaBingo(91)).toBe(false);
    expect(esCeldaBingo('')).toBe(false);
    expect(esCeldaBingo(undefined)).toBe(false);
    expect(esCeldaBingo(1.5)).toBe(false);
    expect(esCeldaBingo('42')).toBe(false);
  });
});