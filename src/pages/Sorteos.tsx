/** Historial de Sorteos y Estadísticas (P2: datos reales de Supabase) */
import React from 'react';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import { Button, Dialog } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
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
    enlace.click();
    URL.revokeObjectURL(url);
}

function fecha(ts: string | null): string {
    if (!ts) return '—';
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

export function SorteosPage() {
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();

    const [bolillas, setBolillas] = React.useState<BolillaRow[]>([]);
    const [ganadores, setGanadores] = React.useState<GanadorVista[]>([]);
    const [cartones, setCartones] = React.useState<CartonRow[]>([]);
    const [cargando, setCargando] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [detalle, setDetalle] = React.useState<GanadorVista | null>(null);

    React.useEffect(() => {
        let cancelado = false;

        const cargar = async () => {
            if (!eventoActivo?.id) {
                setBolillas([]);
                setGanadores([]);
                setCartones([]);
                setCargando(false);
                return;
            }

            setCargando(true);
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
                if (cancelado) return;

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
                if (cancelado) return;
                console.error('Error cargando historial:', e);
                setError('No se pudo cargar el historial del evento.');
            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        cargar();

        return () => {
            cancelado = true;
        };
    }, [eventoActivo?.id]);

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
    };

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Historial de Sorteos</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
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
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Historial de Sorteos
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Selecciona un evento activo para ver su historial.
                    </p>
                    <Button variant="primary" onClick={() => (window.location.href = '/eventos')}>
                        Ir a Eventos
                    </Button>
                </div>
            ) : (
                <div className="space-y-6">
                    {error && (
                        <div className="rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    {/* Estadísticas del evento */}
                    <section className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h2 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            {nombreEvento} · Serie {serie}
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Bolillas</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {bolillas.length}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Líneas</p>
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400 tabular-nums">
                                    {linea}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Bingos</p>
                                <p className="text-2xl font-bold text-gold tabular-nums">{bingos}</p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Cartones</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {cartones.length}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                                variant="secondary"
                                onClick={exportarGanadores}
                                disabled={ganadores.length === 0}
                            >
                                Exportar ganadores (CSV)
                            </Button>
                            <Button
                                variant="outline"
                                onClick={exportarBolillas}
                                disabled={bolillas.length === 0}
                            >
                                Exportar bolillas (CSV)
                            </Button>
                        </div>
                    </section>

                    {/* Ganadores */}
                    <section className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h2 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Ganadores ({ganadores.length})
                        </h2>

                        {ganadores.length === 0 ? (
                            <p className="text-center py-6 text-slate-500 dark:text-slate-400">
                                Todavía no hay líneas ni bingos registrados.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                            <th className="py-2 pr-3 font-medium">Premio</th>
                                            <th className="py-2 pr-3 font-medium">Cartón</th>
                                            <th className="py-2 pr-3 font-medium">Orden</th>
                                            <th className="py-2 pr-3 font-medium">Fecha</th>
                                            <th className="py-2 font-medium text-right">Detalle</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ganadores.map((g) => (
                                            <tr
                                                key={g.id}
                                                className="border-b border-slate-100 dark:border-slate-700/60"
                                            >
                                                <td className="py-2 pr-3">
                                                    <span
                                                        className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                                                            g.tipo_premio === 'bingo'
                                                                ? 'bg-gold text-black'
                                                                : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                        }`}
                                                    >
                                                        {g.tipo_premio.toUpperCase()}
                                                    </span>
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
                        )}
                    </section>

                    {/* Bolillas */}
                    <section className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h2 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Bolillas sorteadas ({bolillas.length})
                        </h2>
                        {bolillas.length === 0 ? (
                            <p className="text-center py-6 text-slate-500 dark:text-slate-400">
                                Este evento todavía no tiene bolillas sorteadas.
                            </p>
                        ) : (
                            <ol className="flex flex-wrap gap-2">
                                {bolillas.map((b) => (
                                    <li
                                        key={b.numero_bolilla}
                                        className="px-2.5 py-1 rounded-full bg-primary text-white text-sm font-medium tabular-nums"
                                        title={`Orden ${b.orden_salida} · ${fecha(b.timestamp)}`}
                                    >
                                        {b.numero_bolilla.toString().padStart(2, '0')}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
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
