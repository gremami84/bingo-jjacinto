/** Página del Historial de Sorteos - FASE 5 */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { Button, Dialog } from '../components/ui';

// Tipo Ganador para el historial (más flexible que GanadorBD)
interface GanadorHistorial {
    id: string;
    evento_id: string;
    carton_id: string;
    numero_carton: number;
    tipo_premio: 'bingo' | 'linea';
    orden_bolilla: number;
    timestamp: string;
}

// Simulación de datos de sorteos (en producción vendría de Supabase)
interface SorteoHistorial {
    id: string;
    evento_id: string;
    evento: string;
    serie: string;
    bolillas: number[];
    orden_bolilla: number[];
    ganadores: GanadorHistorial[];
    duracion_segundos: number;
    creado_en: string;
    creado_por: string;
}

export function SorteosPage() {
    const { obtenerEventoActivo } = useEventos();
    const [sorteos, setSorteos] = React.useState<SorteoHistorial[]>([]);
    const [cargando, setCargando] = React.useState(true);
    
    const eventoActivo = obtenerEventoActivo();

    // Datos de ejemplo para el historial (en producción se cargaría de Supabase)
    React.useEffect(() => {
        const generarHistorialDemo = (): SorteoHistorial[] => {
            const eventos = eventoActivo ? [eventoActivo] : [];
            const historial: SorteoHistorial[] = [];
            
            eventos.forEach((evento, idx) => {
                // Generar 3 sorteos de ejemplo por evento
                for (let s = 0; s < 3; s++) {
                    const bolillas: number[] = [];
                    for (let i = 0; i < 75 + (s * 5); i++) {
                        const num = Math.floor(Math.random() * 90) + 1;
                        if (!bolillas.includes(num)) {
                            bolillas.push(num);
                        }
                    }
                    bolillas.sort((a, b) => a - b);
                    
                    // Determinar ganadores (simulado)
                    const ganadores: GanadorHistorial[] = [
                        {
                            id: `g${idx}-${s}-1`,
                            evento_id: evento.id,
                            carton_id: `c${Math.floor(Math.random() * 9000) + 1}`,
                            numero_carton: Math.floor(Math.random() * 9000) + 1,
                            tipo_premio: 'bingo',
                            orden_bolilla: bolillas.length,
                            timestamp: new Date(Date.now() - (s * 3600000)).toISOString()
                        },
                        {
                            id: `g${idx}-${s}-2`,
                            evento_id: evento.id,
                            carton_id: `c${Math.floor(Math.random() * 9000) + 2}`,
                            numero_carton: Math.floor(Math.random() * 9000) + 1,
                            tipo_premio: 'linea',
                            orden_bolilla: bolillas.length - 15,
                            timestamp: new Date(Date.now() - (s * 3600000)).toISOString()
                        }
                    ];
                    
                    historial.push({
                        id: `sorteo-${idx}-${s}`,
                        evento_id: evento.id,
                        evento: evento.nombre_evento,
                        serie: evento.serie,
                        bolillas,
                        orden_bolilla: bolillas.map((_, i) => i + 1),
                        ganadores,
                        duracion_segundos: bolillas.length * 3,
                        creado_en: new Date(Date.now() - (s * 3600000)).toISOString(),
                        creado_por: 'Usuario Ejemplo'
                    });
                }
            });
            
            historial.sort((a, b) => b.creado_en.localeCompare(a.creado_en));
            return historial;
        };
        
        setCargando(true);
        setTimeout(() => {
            setSorteos(generarHistorialDemo());
            setCargando(false);
        }, 100);
    }, [eventoActivo]);

    const [sorteoSeleccionado, setSorteoSeleccionado] = React.useState<SorteoHistorial | null>(null);
    const [mostrarDetalleModal, setMostrarDetalleModal] = React.useState(false);

    const handleVerDetalle = (sorteo: SorteoHistorial) => {
        setSorteoSeleccionado(sorteo);
        setMostrarDetalleModal(true);
    };

    const handleExportar = async (sorteo: SorteoHistorial) => {
        // Generar CSV de resultados
        const headers = ['Numero', 'Tipo', 'Orden', 'Carton'];
        const rows = sorteo.ganadores.map(g => [
            g.numero_carton,
            g.tipo_premio,
            g.orden_bolilla,
            g.carton_id
        ]);
        
        const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sorteo-${sorteo.serie}.csv`;
        a.click();
        URL.revokeObjectURL(url);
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

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Historial de Sorteos
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Crea un evento activo primero para ver el historial.
                    </p>
                    <Button variant="primary" onClick={() => window.location.href = '/eventos'}>
                        Crear Evento
                    </Button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Estadísticas del evento */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Estadísticas del Evento: {eventoActivo.nombre_evento}
                        </h3>
                        <div className="grid md:grid-cols-3 gap-4">
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Sorteos realizados</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {sorteos.filter(s => s.evento_id === eventoActivo.id).length}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Cartones ganadores</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {sorteos.reduce((sum, s) => sum + s.ganadores.length, 0)}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Bolillas totales</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {sorteos.reduce((sum, s) => sum + s.bolillas.length, 0)}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Lista de sorteos */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Sorteos recientes
                        </h3>
                        
                        {sorteos.length === 0 ? (
                            <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                                No hay sorteos registrados aún.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {sorteos.slice(0, 10).map(sorteo => (
                                    <div key={sorteo.id} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-sm transition-shadow">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                                                    Serie: {sorteo.serie}
                                                </h4>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {new Date(sorteo.creado_en).toLocaleString()} • {sorteo.bolillas.length} bolillas • {sorteo.ganadores.length} ganadores
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button 
                                                    variant="outline" 
                                                    size="sm"
                                                    onClick={() => handleVerDetalle(sorteo)}
                                                >
                                                    Ver detalle
                                                </Button>
                                                <Button 
                                                    variant="secondary" 
                                                    size="sm"
                                                    onClick={() => handleExportar(sorteo)}
                                                >
                                                    Exportar CSV
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modal detalle sorteo */}
            <Dialog
                open={mostrarDetalleModal}
                onOpenChange={setMostrarDetalleModal}
                title="Detalle del Sorteo"
                description={sorteoSeleccionado ? `Serie: ${sorteoSeleccionado.serie} • ${sorteoSeleccionado.bolillas.length} bolillas sorteadas` : ''}
            >
                {sorteoSeleccionado && (
                    <div className="space-y-4">
                        {/* Bolillas sorteadas */}
                        <div>
                            <h4 className="font-semibold mb-2 text-slate-900 dark:text-slate-100">
                                Bolillas Sorteadas ({sorteoSeleccionado.bolillas.length})
                            </h4>
                            <div className="flex flex-wrap gap-1 max-h-40 overflow-y-auto">
                                {sorteoSeleccionado.bolillas.map(b => (
                                    <span
                                        key={b}
                                        className="bg-primary text-white px-2 py-1 rounded-full text-xs font-medium"
                                    >
                                        {b.toString().padStart(2, '0')}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Ganadores */}
                        <div>
                            <h4 className="font-semibold mb-2 text-slate-900 dark:text-slate-100">
                                Ganadores
                            </h4>
                            {sorteoSeleccionado.ganadores.length === 0 ? (
                                <p className="text-slate-500 dark:text-slate-400 text-sm">
                                    No hay ganadores registrados aún.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {sorteoSeleccionado.ganadores.map(g => (
                                        <div key={g.id} className="bg-slate-50 dark:bg-slate-900 rounded p-3 border border-slate-200 dark:border-slate-700">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                                g.tipo_premio === 'bingo' 
                                                                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                                                                    : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                            }`}>
                                                        {g.tipo_premio?.toUpperCase()}
                                                    </span>
                                                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                                        Orden: {g.orden_bolilla}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <Button 
                            variant="gold" 
                            onClick={() => handleExportar(sorteoSeleccionado)}
                            className="w-full"
                        >
                            Exportar Resultados CSV
                        </Button>
                    </div>
                )}
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setMostrarDetalleModal(false)}>
                        Cerrar
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}