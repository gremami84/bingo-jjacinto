import { EmptyState, ErrorState, Skeleton, SkeletonPanel } from '../components/ui';
import * as React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import {
    EventIcon,
    GeneratorIcon,
    SorteoIcon,
    ValidatorIcon,
    PlayersIcon,
} from '../components/icons';
import { GamePanel } from '../components/game/GamePanel';
import { StatTile } from '../components/game/StatTile';

// Helper para mantener contexto de this
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

export function Dashboard() {
    const { user } = useAuth();
    // Fuente única de verdad del evento activo (la elige el selector del header).
    const { eventoActivo, eventos } = useEventoActivo();

    const [stats, setStats] = React.useState({
        totalEventos: 0,
        eventosActivos: 0,
        totalCartones: 0,
        bolillasSorteadas: 0,
        ganadoresLinea: 0,
        ganadoresBingo: 0,
    });
    const [cargandoStats, setCargandoStats] = React.useState(true);
    const [errorStats, setErrorStats] = React.useState<string | null>(null);

    // Cargar estadísticas reales
    const cargarEstadisticas = React.useCallback(async () => {
        if (!user) return;

        try {
            setCargandoStats(true);
            setErrorStats(null);

            // Total eventos
            const { count: totalEventos } = await db('eventos')
                .select('*', { count: 'exact', head: true });

            // Eventos activos
            const { count: eventosActivos } = await db('eventos')
                .select('*', { count: 'exact', head: true })
                .eq('estado', 'activo');

            let totalCartones = 0;
            let bolillasSorteadas = 0;
            let ganadoresLinea = 0;
            let ganadoresBingo = 0;

            if (eventoActivo) {
                const [{ count: tc }, { count: bs }, { count: gl }, { count: gb }] =
                    await Promise.all([
                        db('cartones')
                            .select('*', { count: 'exact', head: true })
                            .eq('evento_id', eventoActivo.id),
                        db('sorteo_bolillas')
                            .select('*', { count: 'exact', head: true })
                            .eq('evento_id', eventoActivo.id),
                        db('ganadores')
                            .select('*', { count: 'exact', head: true })
                            .eq('evento_id', eventoActivo.id)
                            .eq('tipo_premio', 'linea'),
                        db('ganadores')
                            .select('*', { count: 'exact', head: true })
                            .eq('evento_id', eventoActivo.id)
                            .eq('tipo_premio', 'bingo'),
                    ]);

                totalCartones = tc || 0;
                bolillasSorteadas = bs || 0;
                ganadoresLinea = gl || 0;
                ganadoresBingo = gb || 0;
            }

            setStats({
                totalEventos: totalEventos || 0,
                eventosActivos: eventosActivos || 0,
                totalCartones,
                bolillasSorteadas,
                ganadoresLinea,
                ganadoresBingo,
            });
        } catch (e) {
            console.error('Error cargando estadísticas:', e);
            setErrorStats('No se pudieron cargar las estadísticas del panel.');
        } finally {
            setCargandoStats(false);
        }
    }, [user, eventoActivo]);

    React.useEffect(() => {
        void cargarEstadisticas();
    }, [cargarEstadisticas]);

    if (cargandoStats) {
        return (
            <div className="space-y-6">
                <div className="space-y-2">
                    <Skeleton className="h-7 w-56" />
                    <Skeleton className="h-4 w-72" />
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {Array.from({ length: 6 }, (_, indice) => (
                        <div key={indice} className="panel p-4">
                            <Skeleton className="h-3 w-16" />
                            <Skeleton className="mt-2 h-7 w-12" />
                        </div>
                    ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <SkeletonPanel lineas={2} />
                    <SkeletonPanel lineas={2} />
                </div>
            </div>
        );
    }

    if (errorStats) {
        return (
            <div className="space-y-4">
                <ErrorState
                    title="No se pudo cargar el panel"
                    message={errorStats}
                    onRetry={() => void cargarEstadisticas()}
                />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header de bienvenida */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        Panel del Organizador
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Bienvenido,{' '}
                        {user?.user_metadata?.full_name ||
                            user?.email?.split('@')[0] ||
                            'Organizador'}
                        .
                    </p>
                </div>
                {eventoActivo && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg">
                        <span className="text-xs font-medium text-primary uppercase tracking-wide">
                            Evento Activo
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {eventoActivo.nombre_evento}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">|</span>
                        <span className="font-mono text-sm text-primary">{eventoActivo.serie}</span>
                    </div>
                )}
            </div>

            {/* Métricas principales */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
                <StatTile
                    label="Total Eventos"
                    value={stats.totalEventos}
                    icon={<EventIcon className="h-5 w-5" />}
                    tono="primary"
                    href="/eventos"
                />
                <StatTile
                    label="Eventos Activos"
                    value={stats.eventosActivos}
                    icon={<ActiveIcon className="h-5 w-5" />}
                    tono="success"
                    href="/eventos"
                />
                <StatTile
                    label="Cartones"
                    value={stats.totalCartones}
                    icon={<CartonIcon className="h-5 w-5" />}
                    tono="gold"
                    href="/generador"
                />
                <StatTile
                    label="Bolillas"
                    value={stats.bolillasSorteadas}
                    icon={<BallIcon className="h-5 w-5" />}
                    tono="secondary"
                    href="/sorteo"
                />
                <StatTile
                    label="Líneas"
                    value={stats.ganadoresLinea}
                    icon={<LineIcon className="h-5 w-5" />}
                    tono="warning"
                    href="/historial"
                />
                <StatTile
                    label="Bingos"
                    value={stats.ganadoresBingo}
                    icon={<BingoIcon className="h-5 w-5" />}
                    tono="danger"
                    href="/historial"
                />
            </div>

            {/* Accesos rápidos */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <QuickActionCard
                    title="Gestionar Eventos"
                    description="Crear, editar, activar o eliminar eventos de bingo"
                    icon={<EventIcon className="w-5 h-5" />}
                    href="/eventos"
                    color="primary"
                />
                <QuickActionCard
                    title="Generar Cartones"
                    description="Crear series de cartones 90 bolas y exportar PDF A4"
                    icon={<GeneratorIcon className="w-5 h-5" />}
                    href="/generador"
                    color="gold"
                />
                <QuickActionCard
                    title="Sorteo en Vivo"
                    description="Bolillero virtual, detección automática de ganadores, modo proyección TV"
                    icon={<SorteoIcon className="w-5 h-5" />}
                    href="/sorteo"
                    color="secondary"
                />
                <QuickActionCard
                    title="Validar Cartones"
                    description="Verificar cartones por número o QR, ver aciertos y faltantes"
                    icon={<ValidatorIcon className="w-5 h-5" />}
                    href="/validador"
                    color="info"
                />
            </div>

            {/* Evento activo - acciones contextuales */}
            {eventoActivo && (
                <GamePanel
                    title={`Acciones para: ${eventoActivo.nombre_evento} (${eventoActivo.serie})`}
                    description="Atajos del evento activo"
                >
                    <div className="flex flex-wrap gap-2">
                        <Link
                            to="/generador"
                            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-gold px-4 py-2 font-medium text-slate-900 transition-colors hover:bg-gold-light"
                        >
                            <GeneratorIcon className="h-4 w-4" />
                            Generar cartones
                        </Link>
                        <Link
                            to="/sorteo"
                            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-secondary px-4 py-2 font-medium text-white transition-colors hover:bg-secondary-hover"
                        >
                            <SorteoIcon className="h-4 w-4" />
                            Iniciar sorteo
                        </Link>
                        <Link
                            to="/validador"
                            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary-hover"
                        >
                            <ValidatorIcon className="h-4 w-4" />
                            Validar cartones
                        </Link>
                        <Link
                            to="/jugadores"
                            className="inline-flex min-h-touch items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                            <PlayersIcon className="h-4 w-4" />
                            Gestionar jugadores
                        </Link>
                    </div>
                </GamePanel>
            )}

            {/* Sin evento activo, pero hay eventos */}
            {!eventoActivo && eventos.length > 0 && (
                <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/30 sm:p-6">
                    <div className="flex items-start gap-3">
                        <svg
                            className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                        <div>
                            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">
                                No hay evento activo seleccionado
                            </h3>
                            <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                                Seleccioná un evento en el selector del header o andá a{' '}
                                <Link
                                    to="/eventos"
                                    className="underline hover:text-yellow-900 dark:hover:text-yellow-100 font-medium"
                                >
                                    Eventos
                                </Link>{' '}
                                para activar uno.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Sin eventos */}
            {!eventoActivo && eventos.length === 0 && (
                <EmptyState
                    icon={<EventIcon className="h-12 w-12" />}
                    title="No tenés eventos creados"
                    description="Creá tu primer evento para empezar a generar cartones y organizar sorteos."
                    action={
                        <Link
                            to="/eventos"
                            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary-hover"
                        >
                            <EventIcon className="h-5 w-5" />
                            Crear primer evento
                        </Link>
                    }
                />
            )}
        </div>
    );
}

// ============================================================
// Componentes auxiliares del Dashboard
// ============================================================


interface QuickActionCardProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    href: string;
    color: 'primary' | 'gold' | 'secondary' | 'info';
}

function QuickActionCard({ title, description, icon, href, color }: QuickActionCardProps) {
    const colorClasses = {
        primary: 'border-primary/20 hover:border-primary/40',
        gold: 'border-yellow-500/20 hover:border-yellow-500/40',
        secondary: 'border-secondary/20 hover:border-secondary/40',
        info: 'border-blue-500/20 hover:border-blue-500/40',
    };

    const iconBgClasses = {
        primary: 'bg-primary/10 text-primary',
        gold: 'bg-gold/10 text-yellow-600 dark:text-yellow-400',
        secondary: 'bg-secondary/10 text-secondary',
        info: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    };

    return (
        <Link
            to={href}
            className={`panel panel-hover group flex items-start gap-3 border-l-4 p-4 ${colorClasses[color]} sm:gap-4 sm:p-5`}
        >
            <div
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${iconBgClasses[color]} transition-transform group-hover:scale-105`}
            >
                {icon}
            </div>
            <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900 transition-colors group-hover:text-primary dark:text-slate-100 sm:text-base">
                    {title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {description}
                </p>
            </div>
            <svg
                className="h-5 w-5 flex-none text-slate-400 transition-colors group-hover:text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
        </Link>
    );
}

// ============================================================
// Iconos exclusivos del Dashboard
// ============================================================

function ActiveIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </svg>
    );
}

function CartonIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
            <path d="M10 10v10h4" />
        </svg>
    );
}

function BallIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </svg>
    );
}

function LineIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12H3" />
            <path d="M17 8v8" />
            <path d="M7 8v8" />
        </svg>
    );
}

function BingoIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12H3" />
            <path d="M17 8v8" />
            <path d="M7 8v8" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}
