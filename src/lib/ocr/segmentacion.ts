/**
 * Segmentación de una hoja A4 en sus 6 cartones (2 columnas x 3 filas).
 *
 * Funciones puras: reciben medidas y devuelven rectángulos, sin DOM ni canvas,
 * para poder testearse con Vitest.
 */

export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface OpcionesSegmentacion {
    /** Margen lateral, fracción del ancho (0..0.3). */
    margenX?: number;
    /** Margen superior/inferior, fracción del alto (0..0.3). */
    margenY?: number;
    /** Separación horizontal, fracción del ancho del cartón (0..0.5). */
    separacionX?: number;
    /** Separación vertical, fracción del alto del cartón (0..0.5). */
    separacionY?: number;
    columnas?: number;
    filas?: number;
}

export const SEGMENTACION_POR_DEFECTO: Required<OpcionesSegmentacion> = {
    margenX: 0.06,
    margenY: 0.05,
    separacionX: 0.06,
    separacionY: 0.06,
    columnas: 2,
    filas: 3,
};

function limitar(valor: number, minimo: number, maximo: number): number {
    if (!Number.isFinite(valor)) return minimo;
    return Math.min(maximo, Math.max(minimo, valor));
}

/**
 * Devuelve los rectángulos de los cartones en orden de lectura
 * (fila 0: cartones 1 y 2; fila 1: 3 y 4; fila 2: 5 y 6).
 */
export function calcularCartones(
    ancho: number,
    alto: number,
    opciones: OpcionesSegmentacion = {}
): Rect[] {
    if (!Number.isFinite(ancho) || !Number.isFinite(alto) || ancho <= 0 || alto <= 0) {
        return [];
    }

    const o = { ...SEGMENTACION_POR_DEFECTO, ...opciones };
    const columnas = Math.round(limitar(o.columnas, 1, 4));
    const filas = Math.round(limitar(o.filas, 1, 4));
    const margenX = limitar(o.margenX, 0, 0.3);
    const margenY = limitar(o.margenY, 0, 0.3);
    const separacionX = limitar(o.separacionX, 0, 0.5);
    const separacionY = limitar(o.separacionY, 0, 0.5);

    const utilAncho = ancho * (1 - 2 * margenX);
    const utilAlto = alto * (1 - 2 * margenY);

    const cartonAncho = utilAncho / (columnas + (columnas - 1) * separacionX);
    const cartonAlto = utilAlto / (filas + (filas - 1) * separacionY);
    const huecoX = cartonAncho * separacionX;
    const huecoY = cartonAlto * separacionY;

    const rectangulos: Rect[] = [];

    for (let fila = 0; fila < filas; fila += 1) {
        for (let columna = 0; columna < columnas; columna += 1) {
            rectangulos.push({
                x: ancho * margenX + columna * (cartonAncho + huecoX),
                y: alto * margenY + fila * (cartonAlto + huecoY),
                width: cartonAncho,
                height: cartonAlto,
            });
        }
    }

    return rectangulos;
}

export interface RangoDetectado {
    inicio: number;
    fin: number;
}

/**
 * Ajusta los bordes de la hoja a partir de un perfil de píxeles oscuros
 * (suma por fila o por columna). Devuelve el primer y último índice que
 * superan `umbralRelativo * maximo`.
 */
export function refinarPorProyeccion(
    perfil: readonly number[],
    umbralRelativo = 0.12
): RangoDetectado | null {
    if (perfil.length === 0) return null;

    let maximo = 0;
    for (const valor of perfil) {
        if (Number.isFinite(valor) && valor > maximo) maximo = valor;
    }
    if (maximo <= 0) {
        return { inicio: 0, fin: perfil.length - 1 };
    }

    const umbral = maximo * limitar(umbralRelativo, 0, 1);

    let inicio = 0;
    while (inicio < perfil.length && perfil[inicio] < umbral) inicio += 1;

    let fin = perfil.length - 1;
    while (fin > inicio && perfil[fin] < umbral) fin -= 1;

    if (inicio > fin) return null;
    return { inicio, fin };
}
