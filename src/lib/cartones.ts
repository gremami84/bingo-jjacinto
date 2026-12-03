/**
 * Helpers de cartones: normalizan la matriz JSONB de Supabase a `MatrizCarton`.
 *
 * En la base, `cartones.matriz` es JSONB pero se guardó con `JSON.stringify`
 * (doble encoding), así que al leerlo puede llegar como string y no como array.
 * Estos helpers aceptan las dos formas y validan 3 filas x 9 columnas.
 */
import type { CeldaBingo, MatrizCarton } from '../types';

const FILAS = 3;
const COLUMNAS = 9;

/** Deserializa strings JSON anidados hasta obtener un array (máx. 3 niveles). */
function deserializar(raw: unknown): unknown {
    let valor: unknown = raw;
    for (let i = 0; i < 3; i += 1) {
        if (typeof valor !== 'string') break;
        try {
            valor = JSON.parse(valor);
        } catch {
            return null;
        }
    }
    return valor;
}

/**
 * Convierte el valor crudo de `cartones.matriz` a una `MatrizCarton` inmutable.
 * Devuelve `null` si la forma no es 3x9.
 */
export function parseMatrizCarton(raw: unknown): MatrizCarton | null {
    const valor = deserializar(raw);
    if (!Array.isArray(valor) || valor.length !== FILAS) return null;

    const filas: CeldaBingo[][] = [];

    for (const filaCruda of valor) {
        if (!Array.isArray(filaCruda) || filaCruda.length !== COLUMNAS) return null;

        const fila: CeldaBingo[] = filaCruda.map((celda: unknown) =>
            typeof celda === 'number' && Number.isFinite(celda) ? celda : null
        );

        filas.push(Object.freeze(fila) as unknown as CeldaBingo[]);
    }

    return Object.freeze(filas) as unknown as MatrizCarton;
}
