/** Grilla 3x9 editable con semáforo de confianza por celda. */
import type { CSSProperties } from 'react';
import type { CeldaRevision } from '../../types/ocr';

const ESTILO_GRILLA: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
    gap: '0.25rem',
};

function claseCelda(celda: CeldaRevision, deshabilitado: boolean): string {
    const base =
        'h-9 w-full rounded border text-center text-sm font-bold tabular-nums bg-white dark:bg-slate-900 ' +
        'focus:outline-none focus:ring-2 focus:ring-primary';

    if (deshabilitado) return `${base} border-slate-200 dark:border-slate-700 opacity-70`;

    if (celda.valor === null) {
        return `${base} border-dashed border-slate-300 text-slate-400 dark:border-slate-600`;
    }
    if (celda.confianza >= 85) {
        return `${base} border-green-500 text-slate-900 dark:text-slate-100`;
    }
    if (celda.confianza >= 65) {
        return `${base} border-yellow-500 text-slate-900 dark:text-slate-100`;
    }
    return `${base} border-red-500 text-slate-900 dark:text-slate-100`;
}

interface GrillaEditableProps {
    celdas: CeldaRevision[][];
    deshabilitado?: boolean;
    onCambiar: (fila: number, columna: number, texto: string) => void;
}

export function GrillaEditable({ celdas, deshabilitado = false, onCambiar }: GrillaEditableProps) {
    return (
        <div style={ESTILO_GRILLA} role="group" aria-label="Grilla del cartón 3 por 9">
            {celdas.map((fila, indiceFila) =>
                fila.map((celda, indiceColumna) => (
                    <input
                        key={`${indiceFila}-${indiceColumna}`}
                        value={celda.valor ?? ''}
                        onChange={(e) => onCambiar(indiceFila, indiceColumna, e.target.value)}
                        disabled={deshabilitado}
                        inputMode="numeric"
                        maxLength={2}
                        className={claseCelda(celda, deshabilitado)}
                        aria-label={`Fila ${indiceFila + 1}, columna ${indiceColumna + 1}`}
                    />
                ))
            )}
        </div>
    );
}
