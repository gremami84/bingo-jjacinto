/**
 * Mapeo de palabras reconocidas por OCR (con `bbox`) a las celdas de un
 * cartón 3x9. Funciones puras, sin DOM.
 */
import type { CeldaBingo } from '../../types';

export interface BBoxOCR {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}

export interface PalabraOCR {
    texto: string;
    confianza: number;
    bbox: BBoxOCR;
}

export interface CeldaLeida {
    valor: CeldaBingo;
    confianza: number;
}

export interface ResultadoMapeo {
    /** Matriz 3x9 de celdas leídas. */
    celdas: CeldaLeida[][];
    /** Palabras que no se pudieron ubicar o no son números válidos. */
    sinAsignar: PalabraOCR[];
    /** Cantidad de celdas con número asignado. */
    asignadas: number;
}

export type NivelConfianza = 'alta' | 'media' | 'baja';

const SUSTITUCIONES: Record<string, string> = {
    O: '0',
    o: '0',
    Q: '0',
    I: '1',
    l: '1',
    '|': '1',
    Z: '2',
    z: '2',
    S: '5',
    s: '5',
    B: '8',
    G: '6',
    g: '9',
};

/**
 * Normaliza el texto de una palabra a un número de bolilla (1..90).
 * Devuelve `null` si no representa un número válido.
 */
export function normalizarToken(texto: string): number | null {
    const limpio = texto
        .trim()
        .split('')
        .map((caracter) => (/[0-9]/.test(caracter) ? caracter : (SUSTITUCIONES[caracter] ?? '')))
        .join('');

    if (limpio.length === 0 || limpio.length > 2) return null;

    const numero = Number.parseInt(limpio, 10);
    if (!Number.isFinite(numero) || numero < 1 || numero > 90) return null;

    return numero;
}

function indice(valor: number, tamano: number, divisiones: number): number {
    const indiceCrudo = Math.floor((valor / tamano) * divisiones);
    return Math.min(divisiones - 1, Math.max(0, indiceCrudo));
}

function celdasVacias(filas: number, columnas: number): CeldaLeida[][] {
    return Array.from({ length: filas }, () =>
        Array.from({ length: columnas }, () => ({ valor: null, confianza: 0 }))
    );
}

/**
 * Asigna cada palabra a la celda cuyo centro corresponde a su `bbox`.
 * Si dos palabras caen en la misma celda, gana la de mayor confianza.
 */
export function mapearPalabras(
    palabras: readonly PalabraOCR[],
    ancho: number,
    alto: number,
    filas = 3,
    columnas = 9
): ResultadoMapeo {
    const celdas = celdasVacias(filas, columnas);
    const sinAsignar: PalabraOCR[] = [];

    if (ancho <= 0 || alto <= 0) {
        return { celdas, sinAsignar: [...palabras], asignadas: 0 };
    }

    for (const palabra of palabras) {
        const numero = normalizarToken(palabra.texto);
        if (numero === null) {
            sinAsignar.push(palabra);
            continue;
        }

        const centroX = (palabra.bbox.x0 + palabra.bbox.x1) / 2;
        const centroY = (palabra.bbox.y0 + palabra.bbox.y1) / 2;

        if (
            !Number.isFinite(centroX) ||
            !Number.isFinite(centroY) ||
            centroX < 0 ||
            centroY < 0 ||
            centroX > ancho ||
            centroY > alto
        ) {
            sinAsignar.push(palabra);
            continue;
        }

        const fila = indice(centroY, alto, filas);
        const columna = indice(centroX, ancho, columnas);
        const actual = celdas[fila][columna];

        if (actual.valor === null || palabra.confianza > actual.confianza) {
            celdas[fila][columna] = { valor: numero, confianza: palabra.confianza };
        }
    }

    let asignadas = 0;
    for (const fila of celdas) {
        for (const celda of fila) {
            if (celda.valor !== null) asignadas += 1;
        }
    }

    return { celdas, sinAsignar, asignadas };
}

/** Convierte las celdas leídas a una matriz 3x9 con `null` en vacías. */
export function aMatriz(celdas: readonly CeldaLeida[][]): CeldaBingo[][] {
    return celdas.map((fila) => fila.map((celda) => celda.valor));
}

/** Promedio de confianza (0..100) de las celdas con número, redondeado. */
export function promedioConfianza(celdas: readonly CeldaLeida[][]): number {
    let suma = 0;
    let cantidad = 0;

    for (const fila of celdas) {
        for (const celda of fila) {
            if (celda.valor !== null) {
                suma += celda.confianza;
                cantidad += 1;
            }
        }
    }

    return cantidad === 0 ? 0 : Math.round(suma / cantidad);
}

/** Clasifica un porcentaje de confianza en los niveles admitidos por el esquema. */
export function estadoConfianza(porcentaje: number): NivelConfianza {
    if (porcentaje >= 85) return 'alta';
    if (porcentaje >= 65) return 'media';
    return 'baja';
}
