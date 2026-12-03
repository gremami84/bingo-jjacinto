/** Vista previa de cartón estilo papel de bingo, con grilla fluida 3x9. */
import { CartonGrid } from './game/CartonGrid';
import { hashMatriz } from '../lib/math/matriz';
import type { MatrizCarton } from '../types/base';
import type { CeldaBingo } from '../types';

interface CartonPreviewProps {
    numero: number;
    matriz: (CeldaBingo | null)[][] | readonly (readonly (CeldaBingo | null)[])[];
    qrCode: string;
    serie: string;
    /** Números ya sorteados, para resaltarlos en el cartón. */
    marcados?: readonly number[];
}

export function CartonPreview({ numero, matriz, qrCode, serie, marcados }: CartonPreviewProps) {
    if (!matriz || matriz.length === 0) {
        return (
            <div className="panel p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Sin datos</p>
            </div>
        );
    }

    const marcadosSet = marcados ? new Set(marcados) : undefined;

    // Hash corto (mismo criterio que el PDF) + números completos en el tooltip.
    const numerosTexto = matriz
        .flat()
        .filter((n): n is number => n !== null && n !== undefined)
        .join(', ');
    const hashCorto = hashMatriz(matriz as unknown as MatrizCarton).slice(0, 16);

    return (
        <div className="panel panel-hover rounded-xl p-3 sm:p-4">
            {/* Cabecera del cartón */}
            <div className="mb-2 flex items-start justify-between gap-3 sm:mb-3">
                <div className="min-w-0">
                    <p className="num-bingo text-base leading-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                        Cartón #{numero}
                    </p>
                    <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        Serie: {serie}
                    </p>
                </div>
                {qrCode && (
                    <div className="h-12 w-12 flex-none overflow-hidden rounded border border-slate-300 bg-white p-0.5 dark:border-slate-600 sm:h-14 sm:w-14">
                        <img
                            src={qrCode}
                            alt={`Código QR del cartón ${numero}`}
                            className="h-full w-full object-contain"
                            loading="lazy"
                        />
                    </div>
                )}
            </div>

            {/* Grilla 3x9 */}
            <CartonGrid matriz={matriz} marcados={marcadosSet} tamano="sm" />

            {/* Pie con hash corto + marca (paridad con el PDF) */}
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                <p
                    className="truncate font-mono text-[0.6rem] text-slate-500 dark:text-slate-400"
                    title={numerosTexto}
                >
                    Hash: {hashCorto}
                </p>
                <p className="flex-none text-[0.55rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Bingo Jacinto
                </p>
            </div>
        </div>
    );
}

// Componente de vista previa de hoja A4 (6 cartones)
interface HojaPreviewProps {
    cartones: CartonPreviewProps[];
    hojaNumero: number;
}

export function HojaPreview({ cartones, hojaNumero }: HojaPreviewProps) {
    return (
        <div className="mb-4 rounded-xl border-2 border-dashed border-slate-200 p-3 dark:border-slate-700 sm:p-4">
            <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Hoja {hojaNumero} · {cartones.length} cartones
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {cartones.map((c, idx) => (
                    <CartonPreview
                        key={`${c.numero}-${idx}`}
                        numero={c.numero}
                        matriz={c.matriz}
                        qrCode={c.qrCode}
                        serie={c.serie}
                    />
                ))}
            </div>
        </div>
    );
}

export type { CartonPreviewProps, HojaPreviewProps };
