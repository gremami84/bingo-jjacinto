import { useAuth } from '../lib/auth';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { useEventos } from '../lib/hooks';
import { useCartones } from '../lib/hooks';
import { supabase } from '../lib/supabaseClient';
import { Link } from 'react-router-dom';

// Helper para mantener contexto de this
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

export function Dashboard() {
    const { user } = useAuth();
    const { eventoActivo } = useEventoActivo();
    const { eventos } = useEventos();
    // useCartones ya se usa internamente para stats, no necesitamos la variable directa
    useCartones();
    const [stats, setStats] = React.useState({
        totalEventos: 0,
        eventosActivos: 0,
        totalCartones: 0,
        bolillasSorteadas: 0,
        ganadoresLinea: 0,
        ganadoresBingo: 0,
    });
    const [cargandoStats, setCargandoStats] = React.useState(true);

    // Cargar estadísticas reales
    React.useEffect(() => {
        const cargarEstadisticas = async () => {
            try {
                setCargandoStats(true);
                
                // Total eventos
                const { count: totalEventos } = await db('eventos')
                    .select('*', { count: 'exact', head: true });
                
                // Eventos activos
                const { count: eventosActivos } = await db('eventos')
                    .select('*', { count: 'exact', head: true })
                    .eq('estado', 'activo');
                
                // Total cartones del evento activo (si hay)
                let totalCartones = 0;
                let bolillasSorteadas = 0;
                let ganadoresLinea = 0;
                let ganadoresBingo = 0;

                if (eventoActivo) {
                    const [{ count: tc }, { count: bs }, { count: gl }, { count: gb }] = await Promise.all([
                        db('cartones').select('*', { count: 'exact', head: true }).eq('evento_id', eventoActivo.id),
                        db('sorteo_bolillas').select('*', { count: 'exact', head: true }).eq('evento_id', eventoActivo.id),
                        db('ganadores').select('*', { count: 'exact', head: true }).eq('evento_id', eventoActivo.id).eq('tipo_premio', 'linea'),
                        db('ganadores').select('*', { count: 'exact', head: true }).eq('evento_id', eventoActivo.id).eq('tipo_premio', 'bingo'),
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
            } finally {
                setCargandoStats(false);
            }
        };

        if (user) {
            cargarEstadisticas();
        }
    }, [user, eventoActivo]);

    if (cargandoStats) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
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
                        Bienvenido, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Organizador'}.
                    </p>
                </div>
                {eventoActivo && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg">
                        <span className="text-xs font-medium text-primary uppercase tracking-wide">Evento Activo</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{eventoActivo.nombre_evento}</span>
                        <span className="text-slate-500 dark:text-slate-400">|</span>
                        <span className="font-mono text-sm text-primary">{eventoActivo.serie}</span>
                    </div>
                )}
            </div>

            {/* Métricas principales */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <MetricCard
                    label="Total Eventos"
                    value={stats.totalEventos}
                    icon={<EventIcon />}
                    color="primary"
                    href="/eventos"
                />
                <MetricCard
                    label="Eventos Activos"
                    value={stats.eventosActivos}
                    icon={<ActiveIcon />}
                    color="success"
                    href="/eventos"
                />
                <MetricCard
                    label="Cartones Generados"
                    value={stats.totalCartones}
                    icon={<CartonIcon />}
                    color="gold"
                    href="/generador"
                />
                <MetricCard
                    label="Bolillas Sorteadas"
                    value={stats.bolillasSorteadas}
                    icon={<BallIcon />}
                    color="secondary"
                    href="/sorteo"
                />
                <MetricCard
                    label="Líneas Cantadas"
                    value={stats.ganadoresLinea}
                    icon={<LineIcon />}
                    color="warning"
                    href="/sorteo"
                />
                <MetricCard
                    label="Bingos Cantados"
                    value={stats.ganadoresBingo}
                    icon={<BingoIcon />}
                    color="danger"
                    href="/sorteo"
                />
            </div>

            {/* Accesos rápidos */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <QuickActionCard
                    title="Gestionar Eventos"
                    description="Crear, editar, activar o eliminar eventos de bingo"
                    icon={<EventIcon />}
                    href="/eventos"
                    color="primary"
                />
                <QuickActionCard
                    title="Generar Cartones"
                    description="Crear series de cartones 90 bolas y exportar PDF A4"
                    icon={<GeneratorIcon />}
                    href="/generador"
                    color="gold"
                />
                <QuickActionCard
                    title="Sorteo en Vivo"
                    description="Bolillero virtual, detección automática de ganadores, modo proyección TV"
                    icon={<SorteoIcon />}
                    href="/sorteo"
                    color="secondary"
                />
                <QuickActionCard
                    title="Validar Cartones"
                    description="Verificar cartones por número o QR, ver aciertos y faltantes"
                    icon={<ValidatorIcon />}
                    href="/validador"
                    color="info"
                />
            </div>

            {/* Evento activo - acciones contextuales */}
            {eventoActivo && (
                <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                        <ActiveIcon className="w-5 h-5 text-green-500" />
                        Acciones para: {eventoActivo.nombre_evento} ({eventoActivo.serie})
                    </h2>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/generador"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gold text-slate-900 rounded-lg font-medium hover:bg-gold-light transition-colors"
                        >
                            <GeneratorIcon className="w-4 h-4" />
                            Generar cartones
                        </Link>
                        <Link
                            to="/sorteo"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-white rounded-lg font-medium hover:bg-secondary-hover transition-colors"
                        >
                            <SorteoIcon className="w-4 h-4" />
                            Iniciar sorteo
                        </Link>
                        <Link
                            to="/validador"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors"
                        >
                            <ValidatorIcon className="w-4 h-4" />
                            Validar cartones
                        </Link>
                        <Link
                            to="/jugadores"
                            className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 rounded-lg font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                            <PlayersIcon className="w-4 h-4" />
                            Gestionar jugadores
                        </Link>
                    </div>
                </div>
            )}

            {/* Sin evento activo */}
            {!eventoActivo && eventos.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
                    <div className="flex items-start gap-3">
                        <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200">No hay evento activo seleccionado</h3>
                            <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                                Selecciona un evento en el selector del header o ve a <Link to="/eventos" className="underline hover:text-yellow-900 dark:hover:text-yellow-100 font-medium">Eventos</Link> para activar uno.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {!eventoActivo && eventos.length === 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-xl p-12 text-center border border-slate-200 dark:border-slate-700">
                    <EventIcon className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">No tienes eventos creados</h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto">
                        Crea tu primer evento para empezar a generar cartones y organizar sorteos.
                    </p>
                    <Link
                        to="/eventos"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors"
                    >
                        <EventIcon className="w-5 h-5" />
                        Crear primer evento
                    </Link>
                </div>
            )}
        </div>
    );
}

// ============================================================
// Componentes auxiliares del Dashboard
// ============================================================

interface MetricCardProps {
    label: string;
    value: number;
    icon: React.ReactNode;
    color: 'primary' | 'success' | 'gold' | 'secondary' | 'warning' | 'danger' | 'info';
    href?: string;
}

function MetricCard({ label, value, icon, color, href }: MetricCardProps) {
    const colorClasses = {
        primary: 'bg-primary/10 border-primary/20 text-primary',
        success: 'bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400',
        gold: 'bg-gold/10 border-gold/20 text-yellow-600 dark:text-yellow-400',
        secondary: 'bg-secondary/10 border-secondary/20 text-secondary',
        warning: 'bg-orange-500/10 border-orange-500/20 text-orange-600 dark:text-orange-400',
        danger: 'bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400',
        info: 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400',
    };

    const bgClasses = {
        primary: 'bg-primary',
        success: 'bg-green-500',
        gold: 'bg-gold',
        secondary: 'bg-secondary',
        warning: 'bg-orange-500',
        danger: 'bg-red-500',
        info: 'bg-blue-500',
    };

    const content = (
        <div className={`card p-5 hover:shadow-card-hover transition-all duration-300 border-l-4 ${colorClasses[color]}`}>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
                    <p className="text-3xl font-bold mt-1">{value.toLocaleString()}</p>
                </div>
                <div className={`p-3 rounded-xl ${bgClasses[color]} text-white`}>
                    {icon}
                </div>
            </div>
        </div>
    );

    if (href) {
        return (
            <a href={href} className="block h-full">
                {content}
            </a>
        );
    }

    return <div className="h-full">{content}</div>;
}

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
            className={`card p-6 hover:shadow-card-hover transition-all duration-300 border-l-4 ${colorClasses[color]} group`}
        >
            <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl ${iconBgClasses[color]} group-hover:scale-110 transition-transform`}>
                    {icon}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors">
                        {title}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
                </div>
                <svg className="w-5 h-5 text-slate-400 group-hover:text-primary transition-colors flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
            </div>
        </Link>
    );
}

// Iconos para métricas
function EventIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
    );
}

function ActiveIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </svg>
    );
}

function CartonIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </svg>
    );
}

function LineIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12H3" />
            <path d="M17 8v8" />
            <path d="M7 8v8" />
        </svg>
    );
}

function BingoIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12H3" />
            <path d="M17 8v8" />
            <path d="M7 8v8" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function GeneratorIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
            <path d="M10 10v10h4" />
        </svg>
    );
}

function SorteoIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </svg>
    );
}

function ValidatorIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
    );
}

function PlayersIcon({ className = 'w-6 h-6' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    );
}

import * as React from 'react';