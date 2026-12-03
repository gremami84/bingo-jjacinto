/** Panel canónico de la plataforma de juegos. */
import type { ReactNode } from 'react';

interface GamePanelProps {
    title?: string;
    description?: string;
    actions?: ReactNode;
    children: ReactNode;
    className?: string;
    /** Quita el padding interno (útil para tablas o grillas a sangre). */
    sinPadding?: boolean;
}

export function GamePanel({
    title,
    description,
    actions,
    children,
    className,
    sinPadding = false,
}: GamePanelProps) {
    const tieneCabecera = Boolean(title || description || actions);

    return (
        <section className={`panel ${className ?? ''}`}>
            {tieneCabecera && (
                <header className="flex flex-col gap-2 border-b border-[var(--color-border-light)] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
                    <div className="min-w-0">
                        {title && (
                            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 sm:text-base">
                                {title}
                            </h2>
                        )}
                        {description && (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                                {description}
                            </p>
                        )}
                    </div>
                    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                </header>
            )}
            <div className={`rounded-b-xl ${sinPadding ? '' : 'p-4 sm:p-5'}`}>{children}</div>
        </section>
    );
}
