/** Flashboard 1-90: una sola grilla responsive para sorteo y proyección. */
interface FlashboardProps {
    /** Números ya sorteados. */
    bolillas: readonly number[];
    /** Bolilla recién salida (se resalta con ring). */
    actual?: number | null;
    /** Estilo para pantalla completa (TV). */
    proyeccion?: boolean;
    className?: string;
}

export function Flashboard({ bolillas, actual = null, proyeccion = false, className }: FlashboardProps) {
    const salidas = new Set(bolillas);

    return (
        <div
            className={`grid grid-cols-9 gap-1 sm:grid-cols-10 sm:gap-1.5 lg:grid-cols-15 ${className ?? ''}`}
            role="list"
            aria-label="Flashboard de bolillas del 1 al 90"
        >
            {Array.from({ length: 90 }, (_, indice) => indice + 1).map((numero) => {
                const salio = salidas.has(numero);
                const esActual = actual === numero;

                const estado = esActual
                    ? 'bg-gold text-slate-900 ring-2 ring-white scale-105'
                    : salio
                      ? 'bg-gold/70 text-slate-900'
                      : proyeccion
                        ? 'bg-white/15 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';

                return (
                    <div
                        key={numero}
                        role="listitem"
                        aria-label={`${numero}${salio ? ' sorteada' : ''}`}
                        className={`flashboard-tile num-bingo text-tile font-bold ${estado}`}
                    >
                        {String(numero).padStart(2, '0')}
                    </div>
                );
            })}
        </div>
    );
}
