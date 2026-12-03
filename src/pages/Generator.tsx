/** Página del generador de cartones y vista previa estilo papel */
import React from 'react';
import { useCartones } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { generarPDFBingo } from '../lib/pdf';
import { Button, ClearableInput, Dialog } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import type { CartonPagina, Hoja } from '../types';

export function GeneratorPage() {
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();
    const { cartones, cargando, error, generarLote, cargarPorEvento } = useCartones();
    const [cantidadHojas, setCantidadHojas] = React.useState(1);
    const [reiniciarConfirmado, setReiniciarConfirmado] = React.useState(false);
    const [mostrarReiniciarModal, setMostrarReiniciarModal] = React.useState(false);

    // Cargar los cartones del evento activo (antes no se cargaban al entrar).
    React.useEffect(() => {
        if (eventoActivo?.id) {
            void cargarPorEvento(eventoActivo.id);
        }
    }, [eventoActivo?.id, cargarPorEvento]);

    const totalCartones = cartones.length;
    const cartonesPorHoja = 6;
    const totalHojasCalculado = Math.ceil(totalCartones / cartonesPorHoja);

    const handleGenerar = async () => {
        if (!eventoActivo) return;
        
        if (reiniciarConfirmado) {
            // Generar reemplazando cartones anteriores
            await generarLote(eventoActivo.id, cantidadHojas, true);
            setReiniciarConfirmado(false);
        } else {
            // Generar acumulando (default)
            await generarLote(eventoActivo.id, cantidadHojas, false);
        }
    };

    const handleExportar = async () => {
        if (!eventoActivo || cartones.length === 0) return;

        // Preparar datos para el PDF
        const cartonesParaPdf: CartonPagina[] = cartones.map(c => ({
            numero_carton: c.numero_carton,
            numeros: c.matriz ? JSON.parse(c.matriz) : [],
            codigo_qr: c.codigo_qr || '',
            serie: eventoActivo.serie,
            matriz_hash: c.matriz_hash,
        }));

        // Agrupar en hojas
        const hojas: Hoja[] = [];
        for (let h = 0; h < totalHojasCalculado; h++) {
            const inicio = h * cartonesPorHoja;
            hojas.push({
                hoja_numero: h + 1,
                cartones: cartonesParaPdf.slice(inicio, inicio + cartonesPorHoja)
            });
        }

        const blob = await generarPDFBingo(hojas);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bingo-${eventoActivo.serie}-${new Date().toISOString().split('T')[0]}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleReiniciarSerie = () => {
        setMostrarReiniciarModal(true);
    };

    const handleConfirmarReiniciar = async () => {
        setMostrarReiniciarModal(false);
        setReiniciarConfirmado(true);
    };

    const handleCancelarReiniciar = () => {
        setMostrarReiniciarModal(false);
    };

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Generador de Cartones</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Generador de Cartones
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Crea un evento activo primero para generar cartones.
                    </p>
                    <Button variant="primary" onClick={() => window.location.href = '/eventos'}>
                        Crear Evento
                    </Button>
                </div>
            ) : (
                <>
                    {/* Header de evento y estadísticas */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 mb-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Evento activo</p>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                    {eventoActivo.nombre_evento}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Serie: <span className="font-mono">{eventoActivo.serie}</span> | Estado: {eventoActivo.estado}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Cartones generados</p>
                                <h2 className="text-3xl font-bold text-primary">
                                    {totalCartones.toLocaleString()}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {totalHojasCalculado} hojas A4 listas
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Formulario de generación */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 mb-6">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Generar nuevos cartones
                        </h3>
                        <div className="flex items-end gap-4">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                                    Cantidad de hojas (1-2000)
                                </label>
                                <ClearableInput
                                    type="number"
                                    min={1}
                                    max={2000}
                                    value={cantidadHojas}
                                    onChange={e => setCantidadHojas(Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="mt-4 flex gap-2">
                            <Button 
                                variant="default" 
                                onClick={handleGenerar}
                                disabled={eventoActivo.estado !== 'activo'}
                            >
                                Generar
                            </Button>
                            <Button 
                                variant="outline" 
                                onClick={handleReiniciarSerie}
                            >
                                Reiniciar Serie
                            </Button>
                            <Button 
                                variant="secondary" 
                                onClick={handleExportar}
                                disabled={cartones.length === 0}
                            >
                                Exportar PDF
                            </Button>
                        </div>
                    </div>

                    {/* Mensajes de error */}
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    {/* Vista previa estilo papel - solo cuando se genera algo */}
                    {cartones.length > 0 && (
                        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                                    Vista previa del cartón
                                </h3>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Total: {totalCartones.toLocaleString()} cartones • Serie: {eventoActivo.serie}
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {cartones.slice(-3).map(c => (
                                    <CartonPreview
                                        key={c.id ?? c.numero_carton}
                                        numero={c.numero_carton}
                                        matriz={c.matriz ? JSON.parse(c.matriz) : []}
                                        qrCode={c.codigo_qr || ''}
                                        serie={eventoActivo.serie}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Modal Reiniciar Serie */}
            <Dialog
                open={mostrarReiniciarModal}
                onOpenChange={setMostrarReiniciarModal}
                title="Reiniciar serie"
                description="¿Estás seguro? Al reiniciar se eliminarán TODOS los cartones generados anteriormente y la numeración comenzará desde el 1. Esta acción no se puede deshacer."
            >
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={handleCancelarReiniciar}>
                        Cancelar
                    </Button>
                    <Button variant="destructive" onClick={handleConfirmarReiniciar}>
                        ¡Sí, reiniciar!
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}