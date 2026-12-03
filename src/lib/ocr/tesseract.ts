/**
 * Worker de Tesseract.js (singleton) + reconocimiento de palabras con bbox.
 *
 * El idioma, el worker y el core se descargan del CDN de Tesseract la primera
 * vez (decisión del bloque: sin binarios locales en el repo).
 */
import type { PalabraOCR } from './mapeo';

type Progreso = (mensaje: string, avance: number) => void;

// El tipo del worker se infiere del import dinámico; se guarda como promesa.
type WorkerTesseract = Awaited<ReturnType<typeof crearWorkerTesseract>>;

let workerPromesa: Promise<WorkerTesseract> | null = null;
let progresoActual: Progreso | undefined;

/** Enum PSM de tesseract.js, capturado junto al import dinámico. */
type ValoresPSM = typeof import('tesseract.js').PSM;
let psmValores: ValoresPSM | null = null;

async function crearWorkerTesseract() {
    const modulo = await import('tesseract.js');
    psmValores = modulo.PSM;

    return modulo.createWorker('eng', 1, {
        logger: (mensaje: { status?: string; progress?: number }) => {
            if (mensaje.status) {
                progresoActual?.(mensaje.status, mensaje.progress ?? 0);
            }
        },
    });
}

async function obtenerWorker(): Promise<WorkerTesseract> {
    if (!workerPromesa) {
        workerPromesa = crearWorkerTesseract();
    }
    return workerPromesa;
}

export interface OpcionesReconocimiento {
    /** Modo de segmentación de página de Tesseract (6 = bloque, 11 = disperso). */
    psm?: '6' | '11';
    onProgreso?: Progreso;
}

const ETIQUETAS_MOTOR: Array<[RegExp, string]> = [
    [/loading tesseract|loading core|tesseract core/i, 'Descargando motor OCR'],
    [/loading language|traineddata|language data/i, 'Descargando modelo de idioma'],
    [/initializing api|initializing tesseract|initializing/i, 'Inicializando motor'],
    [/recognizing text/i, 'Reconociendo texto'],
];

/**
 * Traduce el estado crudo de Tesseract a un mensaje en español, con porcentaje
 * cuando el motor lo informa. Sirve para el feedback del primer uso (descarga).
 */
export function describirEstadoMotor(estado: string, avance = 0): string {
    const etiqueta =
        ETIQUETAS_MOTOR.find(([patron]) => patron.test(estado))?.[1] ?? estado;

    const porcentaje = Math.round(Math.min(1, Math.max(0, avance)) * 100);
    return porcentaje > 0 && porcentaje < 100 ? `${etiqueta}… ${porcentaje}%` : `${etiqueta}…`;
}

/**
 * Reconoce el cartón completo y devuelve las palabras con su caja y confianza.
 * Se usa el cartón entero (no celda por celda) porque es mucho más rápido y
 * permite mapear cada número a su celda con el `bbox`.
 */
export async function reconocerPalabras(
    canvas: HTMLCanvasElement,
    opciones: OpcionesReconocimiento = {}
): Promise<PalabraOCR[]> {
    progresoActual = opciones.onProgreso;

    const worker = await obtenerWorker();

    const modoPagina =
        opciones.psm === '11' ? psmValores?.SPARSE_TEXT : psmValores?.SINGLE_BLOCK;

    await worker.setParameters({
        tessedit_char_whitelist: '0123456789',
        ...(modoPagina ? { tessedit_pageseg_mode: modoPagina } : {}),
    });

    const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });

    const palabras: PalabraOCR[] = [];

    for (const bloque of data.blocks ?? []) {
        for (const parrafo of bloque.paragraphs ?? []) {
            for (const linea of parrafo.lines ?? []) {
                for (const palabra of linea.words ?? []) {
                    palabras.push({
                        texto: palabra.text,
                        confianza: palabra.confidence,
                        bbox: {
                            x0: palabra.bbox.x0,
                            y0: palabra.bbox.y0,
                            x1: palabra.bbox.x1,
                            y1: palabra.bbox.y1,
                        },
                    });
                }
            }
        }
    }

    return palabras;
}

/** Libera el worker (por ejemplo al desmontar la página de carga). */
export async function liberarWorker(): Promise<void> {
    if (!workerPromesa) return;
    const worker = await workerPromesa;
    workerPromesa = null;
    progresoActual = undefined;
    await worker.terminate();
}
