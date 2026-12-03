/** Guardado acumulado de cartones leídos por OCR en la tabla `cartones`. */
import QRCode from 'qrcode';
import { hashMatriz, validarMatriz } from '../math/matriz';
import { supabase } from '../supabaseClient';
import type { CeldaBingo } from '../../types';
import type { NivelConfianzaOCR, ResultadoGuardado } from '../../types/ocr';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

/** Próximo número de cartón del evento (max + 1). */
export async function siguienteNumeroCarton(eventoId: string): Promise<number> {
    const { data, error } = await db('cartones')
        .select('numero_carton')
        .eq('evento_id', eventoId)
        .order('numero_carton', { ascending: false })
        .limit(1);

    if (error) throw error;

    const maximo = (data ?? [])[0]?.numero_carton;
    return typeof maximo === 'number' ? maximo + 1 : 1;
}

export interface CartonParaGuardar {
    /** Matriz 3x9 leída/editada (se valida con el motor antes de guardar). */
    matriz: CeldaBingo[][];
    confianza: number;
    estado: NivelConfianzaOCR;
}

const MAX_INTENTOS_NUMERO = 3;

/**
 * Guarda los cartones indicados, numerando de forma consecutiva desde
 * `numeroInicial` y sin borrar los cartones existentes del evento.
 *
 * - Valida cada matriz con el motor (`validarMatriz`) antes de insertar.
 * - Deduplica por `matriz_hash` (constraint `unique_evento_matriz`).
 * - Si el número ya existe, avanza al siguiente (`unique_evento_carton`).
 */
export async function guardarCartonesOCR(
    eventoId: string,
    cartones: readonly CartonParaGuardar[],
    numeroInicial: number
): Promise<ResultadoGuardado> {
    const resultado: ResultadoGuardado = { insertados: 0, duplicados: 0, errores: [] };

    let numero = Number.isFinite(numeroInicial) ? Math.max(1, Math.trunc(numeroInicial)) : 1;

    for (const carton of cartones) {
        const validacion = validarMatriz(carton.matriz);

        if (!validacion.valida) {
            const codigos = validacion.errores.map((error) => error.codigo).join(', ');
            resultado.errores.push(`Matriz inválida (${codigos || 'desconocido'})`);
            continue;
        }

        const matrizHash = hashMatriz(validacion.matriz);
        let terminado = false;

        for (let intento = 0; intento < MAX_INTENTOS_NUMERO && !terminado; intento += 1) {
            const numeroCarton = numero;
            const codigoQr = await QRCode.toDataURL(
                JSON.stringify({ n: numeroCarton, h: matrizHash, s: 'BINGO_JACINTO' })
            );

            const { error } = await db('cartones').insert({
                evento_id: eventoId,
                numero_carton: numeroCarton,
                // Se guarda igual que los generados: JSON serializado dentro del JSONB.
                matriz: JSON.stringify(validacion.matriz),
                matriz_hash: matrizHash,
                codigo_qr: codigoQr,
                origen: 'ocr',
                estado_confianza_ocr: carton.estado,
                confianza_ocr_porcentaje: carton.confianza,
            });

            if (!error) {
                resultado.insertados += 1;
                numero = numeroCarton + 1;
                terminado = true;
                continue;
            }

            const mensaje = String(error.message ?? '');

            if (error.code === '23505' && mensaje.includes('unique_evento_matriz')) {
                resultado.duplicados += 1;
                terminado = true;
                continue;
            }

            if (error.code === '23505') {
                // Choque de número de cartón: se prueba con el siguiente.
                numero = numeroCarton + 1;
                continue;
            }

            resultado.errores.push(mensaje || 'No se pudo guardar el cartón');
            terminado = true;
        }

        if (!terminado) {
            resultado.errores.push(
                `No se pudo asignar número al cartón con hash ${matrizHash.slice(0, 8)}…`
            );
        }
    }

    return resultado;
}
