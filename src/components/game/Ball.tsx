/** Bolilla de bingo: una sola implementación para sorteo y proyección TV. */
interface BallProps {
    numero: number | null;
    /** `tv` escala con vmin para Smart TV / pantalla completa. */
    tamano?: 'sm' | 'md' | 'lg' | 'tv';
    vacia?: boolean;
    className?: string;
}

const TAMANOS: Record<NonNullable<BallProps['tamano']>, string> = {
    sm: 'h-14 w-14 text-2xl',
    md: 'h-20 w-20 text-3xl',
    lg: 'h-28 w-28 text-5xl',
    tv: 'h-[clamp(5.5rem,18vmin,14rem)] w-[clamp(5.5rem,18vmin,14rem)] text-ball',
};

export function Ball({ numero, tamano = 'md', vacia = false, className }: BallProps) {
    const tieneNumero = numero !== null && numero !== undefined;

    return (
        <div
            className={`relative flex flex-none items-center justify-center rounded-full bg-gold shadow-xl ring-4 ring-gold/30 sm:ring-8 ${TAMANOS[tamano]} ${className ?? ''}`}
            role="img"
            aria-label={tieneNumero ? `Bolilla ${numero}` : 'Sin bolilla sorteada'}
        >
            <span
                className={`num-bingo leading-none ${tieneNumero ? 'text-slate-900' : 'text-slate-900/40'}`}
            >
                {tieneNumero ? String(numero).padStart(2, '0') : vacia ? '--' : '--'}
            </span>
            {/* Brillo superior para dar volumen de bolilla */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/4 top-1/5 h-1/4 w-1/4 rounded-full bg-white/40 blur-[2px]"
            />
        </div>
    );
}
