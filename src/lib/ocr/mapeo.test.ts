import { describe, expect, it } from 'vitest';
import {
    aMatriz,
    estadoConfianza,
    mapearPalabras,
    normalizarToken,
    promedioConfianza,
    type PalabraOCR,
} from './mapeo';

/** Construye una palabra centrada en la celda (fila, columna) de una grilla 3x9. */
function palabraEnCelda(
    fila: number,
    columna: number,
    texto: string,
    confianza = 90,
    ancho = 900,
    alto = 300
): PalabraOCR {
    const centroX = ((columna + 0.5) * ancho) / 9;
    const centroY = ((fila + 0.5) * alto) / 3;

    return {
        texto,
        confianza,
        bbox: { x0: centroX - 10, y0: centroY - 8, x1: centroX + 10, y1: centroY + 8 },
    };
}

describe('normalizarToken', () => {
    it('acepta números de 1 a 90', () => {
        expect(normalizarToken('7')).toBe(7);
        expect(normalizarToken(' 42 ')).toBe(42);
        expect(normalizarToken('90')).toBe(90);
    });

    it('rechaza fuera de rango y textos que no son números', () => {
        expect(normalizarToken('0')).toBeNull();
        expect(normalizarToken('91')).toBeNull();
        expect(normalizarToken('123')).toBeNull();
        expect(normalizarToken('')).toBeNull();
        expect(normalizarToken('abc')).toBeNull();
    });

    it('corrige confusiones típicas del OCR', () => {
        expect(normalizarToken('O5')).toBe(5);
        expect(normalizarToken('I2')).toBe(12);
        expect(normalizarToken('B')).toBe(8);
        expect(normalizarToken('Z7')).toBe(27);
    });
});

describe('mapearPalabras', () => {
    it('asigna cada número a su celda según el centro del bbox', () => {
        const palabras = [
            palabraEnCelda(0, 0, '5'),
            palabraEnCelda(0, 4, '33'),
            palabraEnCelda(1, 8, '90'),
            palabraEnCelda(2, 2, '61'),
        ];

        const resultado = mapearPalabras(palabras, 900, 300);
        const matriz = aMatriz(resultado.celdas);

        expect(matriz[0][0]).toBe(5);
        expect(matriz[0][4]).toBe(33);
        expect(matriz[1][8]).toBe(90);
        expect(matriz[2][2]).toBe(61);
        expect(resultado.asignadas).toBe(4);
        expect(resultado.sinAsignar).toHaveLength(0);
    });

    it('deja la grilla 3x9 con null en las celdas vacías', () => {
        const resultado = mapearPalabras([palabraEnCelda(0, 0, '5')], 900, 300);
        expect(resultado.celdas).toHaveLength(3);
        expect(resultado.celdas[0]).toHaveLength(9);
        expect(resultado.celdas[1][1].valor).toBeNull();
    });

    it('si dos palabras caen en la misma celda, gana la de mayor confianza', () => {
        const palabras = [
            palabraEnCelda(0, 0, '5', 40),
            palabraEnCelda(0, 0, '9', 95),
        ];

        const resultado = mapearPalabras(palabras, 900, 300);
        expect(resultado.celdas[0][0].valor).toBe(9);
        expect(resultado.celdas[0][0].confianza).toBe(95);
        expect(resultado.asignadas).toBe(1);
    });

    it('manda a sinAsignar los tokens inválidos y los bbox fuera de rango', () => {
        const invalida = palabraEnCelda(0, 0, 'XX');
        const fueraDeRango: PalabraOCR = {
            texto: '12',
            confianza: 80,
            bbox: { x0: 2000, y0: 50, x1: 2020, y1: 70 },
        };

        const resultado = mapearPalabras([invalida, fueraDeRango], 900, 300);
        expect(resultado.asignadas).toBe(0);
        expect(resultado.sinAsignar).toHaveLength(2);
    });

    it('con medidas inválidas no asigna nada', () => {
        const resultado = mapearPalabras([palabraEnCelda(0, 0, '5')], 0, 0);
        expect(resultado.asignadas).toBe(0);
        expect(resultado.sinAsignar).toHaveLength(1);
    });
});

describe('promedioConfianza y estadoConfianza', () => {
    it('promedia solo las celdas con número', () => {
        const resultado = mapearPalabras(
            [palabraEnCelda(0, 0, '5', 80), palabraEnCelda(0, 1, '9', 100)],
            900,
            300
        );
        expect(promedioConfianza(resultado.celdas)).toBe(90);
    });

    it('devuelve 0 si no hay celdas leídas', () => {
        const resultado = mapearPalabras([], 900, 300);
        expect(promedioConfianza(resultado.celdas)).toBe(0);
    });

    it('clasifica en alta / media / baja', () => {
        expect(estadoConfianza(100)).toBe('alta');
        expect(estadoConfianza(85)).toBe('alta');
        expect(estadoConfianza(84)).toBe('media');
        expect(estadoConfianza(65)).toBe('media');
        expect(estadoConfianza(64)).toBe('baja');
        expect(estadoConfianza(0)).toBe('baja');
    });
});
