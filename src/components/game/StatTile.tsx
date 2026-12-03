/** Tarjeta de métrica de la plataforma (Dashboard, Historial, Sorteo). */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Tono = 'primary' | 'gold' | 'secondary' | 'success' | 'warning' | 'danger' | 'neutral';

interface StatTileProps {
    label: string;
    value: number | string;
    icon?: ReactNode;
    tono?: Tono;
    href?: string;
    className?: string;
}

const TONOS: Record<Tono, { borde: string; icono: string; valor: string }> = {
    primary: {
        borde: 'border-l-primary',
        icono: 'bg-primary/15 text-primary',
        valor: 'text-slate-900 dark:text-slate-100',
    },
    gold: {
        borde: 'border-l-gold',
        icono: 'bg-gold/15 text-gold',
        valor: 'text-gold',
    },
    secondary: {
        borde: 'border-l-secondary',
        icono: 'bg-secondary/15 text-secondary',
        valor: 'text-secondary',
    },
    success: {
        borde: 'border-l-green-500',
        icono: 'bg-green-500/15 text-green-600 dark:text-green-400',
        valor: 'text-green-600 dark:text-green-400',
    },
    warning: {
        borde: 'border-l-orange-500',
        icono: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
        valor: 'text-orange-600 dark:text-orange-400',
    },
    danger: {
        borde: 'border-l-red-500',
        icono: 'bg-red-500/15 text-red-600 dark:text-red-400',
        valor: 'text-red-600 dark:text-red-400',
    },
    neutral: {
        borde: 'border-l-slate-400',
        icono: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
        valor: 'text-slate-900 dark:text-slate-100',
    },
};

export function StatTile({ label, value, icon, tono = 'neutral', href, className }: StatTileProps) {
    const estilo = TONOS[tono];

    const contenido = (
        <div
            className={`panel panel-hover flex h-full items-start justify-between gap-3 border-l-4 p-4 ${estilo.borde} ${className ?? ''}`}
        >
            <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                    {label}
                </p>
                <p className={`num-bingo mt-1 text-2xl leading-none sm:text-3xl ${estilo.valor}`}>
                    {typeof value === 'number' ? value.toLocaleString() : value}
                </p>
            </div>
            {icon && (
                <div className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${estilo.icono}`}>
                    {icon}
                </div>
            )}
        </div>
    );

    if (href) {
        return (
            <Link to={href} className="block h-full rounded-xl focus-ring">
                {contenido}
            </Link>
        );
    }

    return contenido;
}
