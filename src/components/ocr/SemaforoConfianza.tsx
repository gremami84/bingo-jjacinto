/** Semáforo de confianza del OCR (alta / media / baja). */
import type { NivelConfianzaOCR } from '../../types/ocr';

const ESTILOS: Record<NivelConfianzaOCR, string> = {
    alta: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    media: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    baja: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const ETIQUETAS: Record<NivelConfianzaOCR, string> = {
    alta: 'Alta',
    media: 'Media',
    baja: 'Baja',
};

export function SemaforoConfianza({
    estado,
    confianza,
}: {
    estado: NivelConfianzaOCR;
    confianza: number;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILOS[estado]}`}
            title={`Confianza promedio: ${Math.round(confianza)}%`}
        >
            <span aria-hidden="true">●</span>
            {ETIQUETAS[estado]} · {Math.round(confianza)}%
        </span>
    );
}
