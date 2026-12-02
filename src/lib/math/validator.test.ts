import { describe, it, expect } from 'vitest';
import { generarCarton } from '../math/generator';
import { normalizarMatriz, MatrizInvalidaError } from '../math/matriz';
import {
  tieneLinea,
  tieneBingo,
  obtenerFaltantes,
  evaluarCartonesContraSorteo,
} from '../math/validator';
import type { MatrizCarton, NumeroBingo } from '../../types';

/** Crea una matriz válida que cumple TODAS las reglas del bingo 90 bolas:
 *  - 3 filas × 9 columnas
 *  - 5 números por fila (15 total)
 *  - 1-3 números por columna (ninguna vacía)
 *  - Cada número en el rango correcto de su columna
 *  - Columnas ordenadas ascendentemente
 *  - Sin duplicados
 */
function crearMatrizValida(): MatrizCarton {
  return [
    // Fila 0: 5 números (col 0, 2, 4, 6, 8)
    [1,  null, 23,  null, 45,  null, 67,  null, 89],
    // Fila 1: 5 números (col 1, 3, 5, 7, 8)
    [null, 12,  null, 34,  null, 56,  null, 78,  90],
    // Fila 2: 5 números (col 0, 1, 2, 3, 4)
    [2,  13,  24,  35,  46,  null, null, null, null],
  ] as MatrizCarton;
}

describe('validador (linea / bingo / faltantes)', () => {
  it('tieneLinea detecta cada fila y devuelve null si no hay', () => {
    const m = crearMatrizValida();
    // fila 0: 1, 23, 45, 67, 89
    const bolillasFila0 = [1, 23, 45, 67, 89];
    expect(tieneLinea(m, bolillasFila0)).toBe(0);
    // fila 1: 12, 34, 56, 78, 90
    const bolillasFila1 = [12, 34, 56, 78, 90];
    expect(tieneLinea(m, bolillasFila1)).toBe(1);
    // fila 2: 2, 13, 24, 35, 46
    const bolillasFila2 = [2, 13, 24, 35, 46];
    expect(tieneLinea(m, bolillasFila2)).toBe(2);
    // incompleta
    expect(tieneLinea(m, [1, 2, 3])).toBe(null);
  });

  it('tieneBingo true solo con 15/15', () => {
    const m = crearMatrizValida();
    const todos = m.flat().filter((x): x is NumeroBingo => x !== null);
    expect(tieneBingo(m, todos)).toBe(true);
    // faltando uno
    expect(tieneBingo(m, todos.slice(0, -1))).toBe(false);
  });

  it('obtenerFaltantes: caso 14/15 y faltantes por linea', () => {
    const m = crearMatrizValida();
    const todos = m.flat().filter((x): x is NumeroBingo => x !== null);
    const menosUno = todos.slice(0, -1); // 14 numeros
    const faltanteEsperado = todos[14]; // el último
    const faltantes = obtenerFaltantes(m, menosUno);
    expect(faltantes.bingo.length).toBe(1);
    expect(faltantes.bingo[0]).toBe(faltanteEsperado);
    for (const linea of faltantes.lineas) {
      expect(linea.aciertos + linea.faltantes.length).toBe(5);
    }
  });

  it('evaluarCartonesContraSorteo: ganador unico', () => {
    const c1 = generarCarton({ seed: 1, numeroCarton: 10 });
    const c2 = generarCarton({ seed: 2, numeroCarton: 20 });
    const sorteo = [...c1.numeros].sort((a, b) => a - b); // todas de c1, ordenadas
    const res = evaluarCartonesContraSorteo([c1, c2], sorteo);
    expect(res.bingos.length).toBe(1);
    expect(res.bingos[0].numero_carton).toBe(10);
    expect(res.bingos[0].orden_bolilla).toBe(sorteo.length); // bingo en la última
  });

  it('evaluarCartonesContraSorteo: empate simultaneo en misma bolilla', () => {
    // Dos cartones idénticos (mismo hash) que completan en la misma bolilla.
    const c1 = generarCarton({ seed: 42, numeroCarton: 100 });
    const c2 = { ...c1, numero_carton: 101 }; // misma matriz, distinto numero_carton
    const sorteo = [...c1.numeros].sort((a, b) => a - b);
    const res = evaluarCartonesContraSorteo([c1, c2], sorteo);
    // Ambos reciben bingo en la misma bolilla (orden = 15)
    expect(res.bingos.length).toBe(2);
    for (const g of res.bingos) {
      expect(g.orden_bolilla).toBe(15);
    }
  });

  it('orden_bolilla es 1-based y corresponde a la bolilla que completó el premio', () => {
    const c = generarCarton({ seed: 7, numeroCarton: 5 });
    const sorteo = [...c.numeros].sort((a, b) => a - b);
    const res = evaluarCartonesContraSorteo([c], sorteo);
    expect(res.bingos.length).toBe(1);
    expect(res.bingos[0].orden_bolilla).toBe(15);
    expect(res.bingos[0].tipo_premio).toBe('bingo');
  });

  it('un carton no recibe "linea" dos veces', () => {
    const c = generarCarton({ seed: 9, numeroCarton: 30 });
    const sorteo = [...c.numeros].sort((a, b) => a - b);
    const res = evaluarCartonesContraSorteo([c], sorteo);
    const lineasDeC = res.lineas.filter((g) => g.numero_carton === 30);
    expect(lineasDeC.length).toBeLessThanOrEqual(1); // 0 o 1
  });

  it('rechazo: matriz con "" en lugar de null', () => {
    const mala = [
      [1, 2, 3, 4, 5, 6, 7, 8, ''],
      [null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null],
    ] as unknown as MatrizCarton;
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('rechazo: matriz con undefined', () => {
    const mala = [
      [1, 2, 3, 4, 5, 6, 7, 8, undefined],
      [null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null],
    ] as unknown as MatrizCarton;
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('rechazo: fila con 9 numeros (no 5)', () => {
    const mala = [
      [1, 2, 3, 4, 5, 6, 7, 8, 9], // 9 numeros
      [10, 11, 12, 13, 14, null, null, null, null],
      [20, 21, 22, 23, 24, null, null, null, null],
    ] as MatrizCarton;
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('rechazo: columna vacia', () => {
    const mala = [
      [1, 10, 20, 30, 40, 50, 60, 70, null],
      [2, 11, 21, 31, 41, 51, 61, 71, null],
      [3, 12, 22, 32, 42, 52, 62, 72, null],
    ] as MatrizCarton; // columna 8 (indice 8) totalmente vacía
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('rechazo: numero fuera de rango en columna', () => {
    const mala = [
      [1, 10, 20, 30, 40, 50, 60, 70, 95], // 95 no pertenece a col 8 (80..90)
      [2, 11, 21, 31, 41, 51, 61, 71, null],
      [3, 12, 22, 32, 42, 52, 62, 72, null],
    ] as MatrizCarton;
    expect(() => normalizarMatriz(mala)).toThrow(MatrizInvalidaError);
  });

  it('evaluarCartonesContraSorteo ignora duplicados en la entrada de bolillas', () => {
    const c = generarCarton({ seed: 11, numeroCarton: 1 });
    const sorteoConDup = [...c.numeros, ...c.numeros]; // duplicado
    const res = evaluarCartonesContraSorteo([c], sorteoConDup);
    expect(res.bolillas.length).toBe(15);
    expect(res.bingos[0].orden_bolilla).toBe(15); // sigue siendo la 15ª única
  });
});