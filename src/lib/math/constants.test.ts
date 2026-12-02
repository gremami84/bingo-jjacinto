import { describe, it, expect } from 'vitest';
import {
  FILAS,
  COLUMNAS,
  CELDAS_POR_CARTON,
  NUMEROS_POR_CARTON,
  NUMEROS_POR_FILA,
  RANGOS_COLUMNA,
  rangoDeColumna,
  columnaDeNumero,
  esNumeroBingo,
  sha256Hex,
} from '../math/constants';

describe('constantes y helpers', () => {
  it('dimensiones exactas', () => {
    expect(FILAS).toBe(3);
    expect(COLUMNAS).toBe(9);
    expect(NUMEROS_POR_CARTON).toBe(15);
    expect(NUMEROS_POR_FILA).toBe(5);
    expect(CELDAS_POR_CARTON).toBe(27);
  });

  it('rangos: 9 entradas, cubren 1..90 sin huecos ni solapes', () => {
    expect(RANGOS_COLUMNA.length).toBe(COLUMNAS);
    let anterior = 0;
    for (const r of RANGOS_COLUMNA) {
      expect(r.min).toBe(anterior + 1);
      expect(r.max).toBeGreaterThanOrEqual(r.min);
      anterior = r.max;
    }
    expect(anterior).toBe(90);
  });

  it('columna 8 = 70..79, columna 9 = 80..90', () => {
    expect(RANGOS_COLUMNA[7]).toEqual({ min: 70, max: 79 });
    expect(RANGOS_COLUMNA[8]).toEqual({ min: 80, max: 90 });
  });

  it('columnaDeNumero biyección coherente con RANGOS_COLUMNA', () => {
    for (let n = 1; n <= 90; n += 1) {
      const col = columnaDeNumero(n);
      const r = RANGOS_COLUMNA[col];
      expect(n).toBeGreaterThanOrEqual(r.min);
      expect(n).toBeLessThanOrEqual(r.max);
    }
    // 90 es el caso especial
    expect(columnaDeNumero(90)).toBe(8);
  });

  it('esNumeroBingo acepta enteros 1..90 y rechaza el resto', () => {
    for (let n = 1; n <= 90; n += 1) expect(esNumeroBingo(n)).toBe(true);
    expect(esNumeroBingo(0)).toBe(false);
    expect(esNumeroBingo(91)).toBe(false);
    expect(esNumeroBingo(1.5)).toBe(false);
    expect(esNumeroBingo(NaN)).toBe(false);
    expect(esNumeroBingo('42')).toBe(false);
    expect(esNumeroBingo(null)).toBe(false);
  });

  it('sha256Hex vectores oficiales FIPS 180-4 (cadena vacia y "abc")', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('rangoDeColumna lanza RangeError fuera de 0..8', () => {
    expect(() => rangoDeColumna(-1)).toThrow(RangeError);
    expect(() => rangoDeColumna(9)).toThrow(RangeError);
  });
});