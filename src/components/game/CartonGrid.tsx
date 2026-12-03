/**
 * Grilla 3x9 del cartón, fluida y compartida por la vista previa,
 * el validador, el historial y la carga OCR.
 */
import type { CSSProperties } from 'react';
import type { CeldaBingo } from '../../types';

type MatrizGrid = readonly (readonly CeldaBingo[])[] | CeldaBingo[][];

interface CartonGridProps {
    matriz: MatrizGrid;
    /** Números ya sorteados (se resaltan en dorado). */
    marcados?: ReadonlySet<number>;
    tamano?: 'sm' | 'md' | 'lg';
    className?: string;
}

const ESTILO: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
    gap: '2px',
};

const TEXTO: Record<NonNullable<CartonGridProps['tamano']>, string> = {
    sm: 'text-[0.7rem] sm:text-xs',
    md: 'text-num',
    lg: 'text-tile',
};

export function CartonGrid({ matriz, marcados, tamano = 'md', className }: CartonGridProps) {
    return (
        <div style={ESTILO} className={className} role="group" aria-label="Cartón 3 por 9">
            {matriz.map((fila, indiceFila) =>
                fila.map((celda, indiceColumna) => {
                    const vacia = celda === null || celda === undefined;
                    const marcada = !vacia && marcados?.has(celda as number);

                    return (
                        <div
                            key={`${indiceFila}-${indiceColumna}`}
                            className={`num-bingo flex aspect-[1/1.2] min-w-0 items-center justify-center rounded border ${TEXTO[tamano]} ${
                                vacia
                                    ? 'border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60'
                                    : marcada
                                      ? 'border-gold bg-gold text-slate-900'
                                      : 'border-slate-300 bg-white text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100'
                            }`}
                        >
                            {vacia ? '' : celda}
                        </div>
                    );
                })
            )}
        </div>
    );
}
