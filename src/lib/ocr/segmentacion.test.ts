import { describe, expect, it } from 'vitest';
import {
    SEGMENTACION_POR_DEFECTO,
    calcularCartones,
    refinarPorProyeccion,
} from './segmentacion';

const ANCHO = 1000;
const ALTO = 1400;

describe('calcularCartones', () => {
    it('devuelve 6 cartones en orden de lectura (2 columnas x 3 filas)', () => {
        const rects = calcularCartones(ANCHO, ALTO);
        expect(rects).toHaveLength(6);

        // Fila 0: los dos primeros comparten "y"
        expect(rects[0].y).toBeCloseTo(rects[1].y, 5);
        // Columna 0: el 3ro (índice 2) arranca la fila 1
        expect(rects[2].y).toBeGreaterThan(rects[0].y);
        expect(rects[0].x).toBeCloseTo(rects[2].x, 5);
        expect(rects[1].x).toBeGreaterThan(rects[0].x);
    });

    it('respeta los márgenes configurados', () => {
        const rects = calcularCartones(ANCHO, ALTO, { margenX: 0.1, margenY: 0.05 });
        expect(rects[0].x).toBeCloseTo(ANCHO * 0.1, 5);
        expect(rects[0].y).toBeCloseTo(ALTO * 0.05, 5);
    });

    it('no genera solapamientos entre cartones vecinos', () => {
        const rects = calcularCartones(ANCHO, ALTO);
        const [c1, c2, c3] = rects;

        // Horizontal: borde derecho del 1 < borde izquierdo del 2
        expect(c1.x + c1.width).toBeLessThan(c2.x);
        // Vertical: borde inferior del 1 < borde superior del 3
        expect(c1.y + c1.height).toBeLessThan(c3.y);
    });

    it('el ancho total (cartones + huecos) entra en el área útil', () => {
        const opciones = { margenX: 0.05, separacionX: 0.1, margenY: 0.05, separacionY: 0.1 };
        const rects = calcularCartones(ANCHO, ALTO, opciones);

        const primero = rects[0];
        const segundo = rects[1];
        const bordeDerecho = segundo.x + segundo.width;
        const utilDerecho = ANCHO * (1 - 0.05);

        expect(bordeDerecho).toBeCloseTo(utilDerecho, 5);
        expect(primero.width).toBeGreaterThan(0);
    });

    it('devuelve lista vacía con medidas inválidas', () => {
        expect(calcularCartones(0, ALTO)).toEqual([]);
        expect(calcularCartones(ANCHO, -1)).toEqual([]);
        expect(calcularCartones(Number.NaN, ALTO)).toEqual([]);
    });

    it('aclara valores fuera de rango en vez de romper la geometría', () => {
        const rects = calcularCartones(ANCHO, ALTO, { margenX: 0.9, margenY: -1 });

        expect(rects).toHaveLength(6);
        for (const rect of rects) {
            expect(rect.width).toBeGreaterThan(0);
            expect(rect.height).toBeGreaterThan(0);
        }
        // margenX se limita a 0.3
        expect(rects[0].x).toBeCloseTo(ANCHO * 0.3, 5);
        // margenY negativo se limita a 0
        expect(rects[0].y).toBeCloseTo(0, 5);
    });

    it('usa 2x3 por defecto', () => {
        expect(SEGMENTACION_POR_DEFECTO.columnas).toBe(2);
        expect(SEGMENTACION_POR_DEFECTO.filas).toBe(3);
    });
});

describe('refinarPorProyeccion', () => {
    it('encuentra el primer y último índice con contenido', () => {
        const perfil = [0, 0, 5, 9, 9, 4, 0, 0];
        // umbral = 9 * 0.5 = 4.5  ->  el 4 del índice 5 queda por debajo
        expect(refinarPorProyeccion(perfil, 0.5)).toEqual({ inicio: 2, fin: 4 });
    });

    it('devuelve null con perfil vacío', () => {
        expect(refinarPorProyeccion([])).toBeNull();
    });

    it('devuelve el rango completo si el perfil es todo ceros', () => {
        expect(refinarPorProyeccion([0, 0, 0])).toEqual({ inicio: 0, fin: 2 });
    });

    it('ignora el ruido por debajo del umbral relativo', () => {
        const perfil = [0, 1, 20, 20, 20, 1, 0];
        expect(refinarPorProyeccion(perfil, 0.2)).toEqual({ inicio: 2, fin: 4 });
    });
});
