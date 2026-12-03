import { useNavigate } from 'react-router-dom';
/** Historial de Sorteos y Estadísticas (P2: datos reales de Supabase) */
import React from 'react';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import { Badge, PageHeader, Button, Dialog, EmptyState, ErrorState, SkeletonPanel, useToast } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import { GamePanel } from '../components/game/GamePanel';
import { StatTile } from '../components/game/StatTile';
import { parseMatrizCarton } from '../lib/cartones';
import type { TipoPremio } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

interface BolillaRow {
    numero_bolilla: number;
    orden_salida: number;
    timestamp: string | null;
}

interface GanadorRow {
    id: string;
    evento_id: string;
    carton_id: string;
    tipo_premio: TipoPremio;
    orden_bolilla: number;
    timestamp: string | null;
}

interface CartonRow {
    id: string;
    numero_carton: number;
    matriz: unknown;
    matriz_hash: string;
    codigo_qr: string | null;
}

type GanadorVista = GanadorRow & { numero_carton: number | null };

/** Descarga un CSV con BOM (Excel abre bien los acentos). */
function descargarCSV(nombreArchivo: string, filas: Array<Array<string | number>>): void {
    const escapar = (valor: string | number) => `"${String(valor).replace(/"/g, '""')}"`;
    const contenido = filas.map((fila) => fila.map(escapar).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${contenido}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    enlace.rel = 'noopener';

    // Safari necesita el ancla en el DOM y el blob vivo al momento del click.
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

function fecha(ts: string | null): string {
    if (!ts) return '—';
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

export function SorteosPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();

    const [bolillas, setBolillas] = React.useState<BolillaRow[]>([]);
    const [ganadores, setGanadores] = React.useState<GanadorVista[]>([]);
    const [cartones, setCartones] = React.useState<CartonRow[]>([]);
    const [cargando, setCargando] = React.useState(true);
    const [refrescando, setRefrescando] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [detalle, setDetalle] = React.useState<GanadorVista | null>(null);

    /**
     * Carga el historial del evento activo.
     * `silencioso` evita tapar la pantalla con el spinner en refrescos manuales
     * o disparados por realtime.
     */
    const cargar = React.useCallback(
        async (silencioso = false) => {
            if (!eventoActivo?.id) {
                setBolillas([]);
                setGanadores([]);
                setCartones([]);
                setCargando(false);
                return;
            }

            if (silencioso) setRefrescando(true);
            else setCargando(true);

            setError(null);

            try {
                const [resBolillas, resCartones, resGanadores] = await Promise.all([
                    db('sorteo_bolillas')
                        .select('numero_bolilla, orden_salida, timestamp')
                        .eq('evento_id', eventoActivo.id)
                        .order('orden_salida', { ascending: true }),
                    db('cartones')
                        .select('id, numero_carton, matriz, matriz_hash, codigo_qr')
                        .eq('evento_id', eventoActivo.id)
                        .order('numero_carton', { ascending: true }),
                    db('ganadores')
                        .select('id, evento_id, carton_id, tipo_premio, orden_bolilla, timestamp')
                        .eq('evento_id', eventoActivo.id)
                        .order('orden_bolilla', { ascending: true }),
                ]);

                if (resBolillas.error) throw resBolillas.error;
                if (resCartones.error) throw resCartones.error;
                if (resGanadores.error) throw resGanadores.error;

                const listaCartones = (resCartones.data ?? []) as CartonRow[];
                const numeroPorCarton = new Map(listaCartones.map((c) => [c.id, c.numero_carton]));

                setCartones(listaCartones);
                setBolillas((resBolillas.data ?? []) as BolillaRow[]);
                setGanadores(
                    ((resGanadores.data ?? []) as GanadorRow[]).map((g) => ({
                        ...g,
                        numero_carton: numeroPorCarton.get(g.carton_id) ?? null,
                    }))
                );
            } catch (e) {
                console.error('Error cargando historial:', e);
                setError('No se pudo cargar el historial del evento.');
            } finally {
                if (silencioso) setRefrescando(false);
                else setCargando(false);
            }
        },
        [eventoActivo?.id]
    );

    React.useEffect(() => {
        void cargar();
    }, [cargar]);

    // Actualización en vivo: bolillas nuevas y ganadores del evento activo.
    React.useEffect(() => {
        const eventoId = eventoActivo?.id;
        if (!eventoId) return;

        const canal = supabase
            .channel(`historial-${eventoId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'sorteo_bolillas',
                    filter: `evento_id=eq.${eventoId}`,
                },
                () => {
                    void cargar(true);
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'ganadores',
                    filter: `evento_id=eq.${eventoId}`,
                },
                () => {
                    void cargar(true);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(canal);
        };
    }, [eventoActivo?.id, cargar]);

    const linea = ganadores.filter((g) => g.tipo_premio === 'linea').length;
    const bingos = ganadores.filter((g) => g.tipo_premio === 'bingo').length;
    const serie = eventoActivo?.serie ?? '';
    const nombreEvento = eventoActivo?.nombre_evento ?? '';

    const exportarGanadores = () => {
        descargarCSV(`ganadores-${serie || 'evento'}.csv`, [
            ['Serie', 'Evento', 'Premio', 'Cartón', 'Orden de bolilla', 'Fecha'],
            ...ganadores.map((g) => [
                serie,
                nombreEvento,
                g.tipo_premio,
                g.numero_carton ?? '',
                g.orden_bolilla,
                fecha(g.timestamp),
            ]),
        ]);

        toast({
            title: 'CSV de ganadores descargado',
            description: `${ganadores.length} registro(s) · Serie ${serie}`,
            tone: 'success',
        });
    };

    const exportarBolillas = () => {
        descargarCSV(`bolillas-${serie || 'evento'}.csv`, [
            ['Serie', 'Evento', 'Orden', 'Bolilla', 'Fecha'],
            ...bolillas.map((b) => [
                serie,
                nombreEvento,
                b.orden_salida,
                b.numero_bolilla,
                fecha(b.timestamp),
            ]),
        ]);

        toast({
            title: 'CSV de bolillas descargado',
            description: `${bolillas.length} bolilla(s) · Serie ${serie}`,
            tone: 'success',
        });
    };

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Historial de Sorteos</h1>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    const cartonDetalle = detalle
        ? cartones.find((c) => c.id === detalle.carton_id) ?? null
        : null;
    const matrizDetalle = cartonDetalle ? parseMatrizCarton(cartonDetalle.matriz) : null;

    return (
        <div className="w-full max-w-4xl mx-auto">
            <PageHeader
                title="Historial"
                description="Sorteos, ganadores y exportación del evento activo"
                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void cargar(true)}
                        disabled={refrescando}
                    >
                        {refrescando ? 'Actualizando…' : 'Refrescar'}
                    </Button>
                }
            />

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Selecciona un evento activo para ver su historial."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Ir a Eventos
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-6">
                    {error && (
                        <ErrorState
                            title="No se pudo cargar el historial"
                            message={error}
                            onRetry={() => void cargar(true)}
                        />
                    )}

                    {/* Estadísticas del evento */}
                    <GamePanel
                        title={`${nombreEvento} · Serie ${serie}`}
                        description="Resumen del sorteo del evento activo"
                        actions={
                            <>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={exportarGanadores}
                                    disabled={ganadores.length === 0}
                                >
                                    Exportar ganadores
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={exportarBolillas}
                                    disabled={bolillas.length === 0}
                                >
                                    Exportar bolillas
                                </Button>
                            </>
                        }
                    >
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                            <StatTile label="Bolillas" value={bolillas.length} tono="primary" />
                            <StatTile label="Líneas" value={linea} tono="success" />
                            <StatTile label="Bingos" value={bingos} tono="gold" />
                            <StatTile label="Cartones" value={cartones.length} tono="neutral" />
                        </div>
                    </GamePanel>

                    {/* Ganadores */}
                    <GamePanel title={`Ganadores (${ganadores.length})`}>
                        {ganadores.length === 0 ? (
                            <p className="py-6 text-center text-slate-500 dark:text-slate-400">
                                Todavía no hay líneas ni bingos registrados.
                            </p>
                        ) : (
                            <>
                                {/* Escritorio: tabla */}
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full min-w-[32rem] text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                                                <th className="py-2 pr-3 font-medium">Premio</th>
                                                <th className="py-2 pr-3 font-medium">Cartón</th>
                                                <th className="py-2 pr-3 font-medium">Orden</th>
                                                <th className="py-2 pr-3 font-medium">Fecha</th>
                                                <th className="py-2 text-right font-medium">Detalle</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {ganadores.map((g) => (
                                                <tr
                                                    key={g.id}
                                                    className="border-b border-slate-100 dark:border-slate-700/60"
                                                >
                                                    <td className="py-2 pr-3">
                                                        <Badge
                                                            tone={
                                                                g.tipo_premio === 'bingo'
                                                                    ? 'gold'
                                                                    : 'success'
                                                            }
                                                        >
                                                            {g.tipo_premio.toUpperCase()}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-2 pr-3 text-slate-700 dark:text-slate-200">
                                                        {g.numero_carton !== null
                                                            ? `#${g.numero_carton}`
                                                            : '(sin número)'}
                                                    </td>
                                                    <td className="py-2 pr-3 tabular-nums text-slate-700 dark:text-slate-200">
                                                        {g.orden_bolilla}
                                                    </td>
                                                    <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
                                                        {fecha(g.timestamp)}
                                                    </td>
                                                    <td className="py-2 text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setDetalle(g)}
                                                        >
                                                            Ver cartón
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Móvil: tarjetas */}
                                <ul className="space-y-2 md:hidden">
                                    {ganadores.map((g) => (
                                        <li
                                            key={g.id}
                                            className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <Badge
                                                    tone={
                                                        g.tipo_premio === 'bingo' ? 'gold' : 'success'
                                                    }
                                                >
                                                    {g.tipo_premio.toUpperCase()}
                                                </Badge>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setDetalle(g)}
                                                >
                                                    Ver cartón
                                                </Button>
                                            </div>
                                            <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                                                Cartón{' '}
                                                {g.numero_carton !== null
                                                    ? `#${g.numero_carton}`
                                                    : '(sin número)'}{' '}
                                                · Orden{' '}
                                                <span className="tabular-nums">{g.orden_bolilla}</span>
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {fecha(g.timestamp)}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </GamePanel>

                    {/* Bolillas */}
                    <GamePanel title={`Bolillas sorteadas (${bolillas.length})`}>
                        {bolillas.length === 0 ? (
                            <p className="py-6 text-center text-slate-500 dark:text-slate-400">
                                Este evento todavía no tiene bolillas sorteadas.
                            </p>
                        ) : (
                            <ol className="flex flex-wrap gap-1.5 sm:gap-2">
                                {bolillas.map((b) => (
                                    <li
                                        key={b.numero_bolilla}
                                        className="num-bingo rounded-full bg-primary px-2.5 py-1 text-sm font-medium text-white"
                                        title={`Orden ${b.orden_salida} · ${fecha(b.timestamp)}`}
                                    >
                                        {b.numero_bolilla.toString().padStart(2, '0')}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </GamePanel>
                </div>
            )}

            {/* Detalle del ganador */}
            <Dialog
                open={detalle !== null}
                onOpenChange={(abierto) => !abierto && setDetalle(null)}
                title="Detalle del ganador"
                description={
                    detalle
                        ? `${detalle.tipo_premio.toUpperCase()} · Cartón ${
                              detalle.numero_carton !== null ? `#${detalle.numero_carton}` : '(sin número)'
                          } · Bolilla de orden ${detalle.orden_bolilla}`
                        : ''
                }
            >
                {detalle && (
                    <div className="space-y-4">
                        {matrizDetalle && cartonDetalle ? (
                            <CartonPreview
                                numero={cartonDetalle.numero_carton}
                                matriz={matrizDetalle}
                                qrCode={cartonDetalle.codigo_qr ?? ''}
                                serie={serie}
                            />
                        ) : (
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                No se encontró la matriz del cartón asociado.
                            </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                            Hash: {cartonDetalle?.matriz_hash ?? '—'}
                        </p>
                    </div>
                )}
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setDetalle(null)}>
                        Cerrar
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}
