/** Tipos del flujo de carga + OCR de cartones. */
import type { CeldaBingo } from './base';

export type NivelConfianzaOCR = 'alta' | 'media' | 'baja';

export interface CeldaRevision {
    valor: CeldaBingo;
    /** Confianza 0..100. Las celdas editadas a mano valen 100. */
    confianza: number;
}

export interface CartonRevision {
    id: string;
    /** Número de hoja (1-based) de donde salió. */
    hoja: number;
    /** Posición dentro de la hoja (1..6). */
    posicion: number;
    celdas: CeldaRevision[][];
    confianza: number;
    estado: NivelConfianzaOCR;
    errores: string[];
    incluir: boolean;
}

export type FaseOCR =
    | 'idle'
    | 'preparando'
    | 'segmentando'
    | 'ocr'
    | 'revision'
    | 'guardando'
    | 'listo';

export interface ProgresoOCR {
    actual: number;
    total: number;
    detalle: string;
}

export interface ResultadoGuardado {
    insertados: number;
    duplicados: number;
    errores: string[];
}
