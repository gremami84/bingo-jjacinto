/** Banner de alerta de Línea / Bingo (compartido por el layout). */
interface AlertBannerProps {
    mensaje: string;
    tipo: 'linea' | 'bingo';
    onClose: () => void;
}

export function AlertBanner({ mensaje, tipo, onClose }: AlertBannerProps) {
    return (
        <div
            className={`alert-banner ${tipo} pointer-events-auto animate-slide-in-right`}
            role="alert"
            aria-live="assertive"
        >
            <div className="flex min-w-0 items-center gap-3">
                <span
                    aria-hidden="true"
                    className={`num-bingo text-2xl leading-none ${tipo === 'bingo' ? 'animate-wiggle' : 'animate-bounce-subtle'}`}
                >
                    {tipo === 'bingo' ? '★' : '━'}
                </span>
                <div className="min-w-0">
                    <p className="text-base font-bold leading-tight sm:text-lg">
                        {tipo === 'linea' ? '¡LÍNEA!' : '¡BINGO!'}
                    </p>
                    <p className="truncate text-xs opacity-90 sm:text-sm">{mensaje}</p>
                </div>
            </div>
            <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 flex-none items-center justify-center rounded-md transition-colors hover:bg-black/10"
                aria-label="Cerrar alerta"
            >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>
        </div>
    );
}
