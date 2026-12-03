/** Página del generador de cartones y vista previa estilo papel */
import React from 'react';
import { useCartones } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { generarPDFBingo } from '../lib/pdf';
import { Button, ClearableInput, Dialog } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import { GamePanel } from '../components/game/GamePanel';
import { StatTile } from '../components/game/StatTile';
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
                    <GamePanel
                        className="mb-4 sm:mb-6"
                        title={`${eventoActivo.nombre_evento} · Serie ${eventoActivo.serie}`}
                        description={`Estado: ${eventoActivo.estado}`}
                    >
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <StatTile
                                label="Cartones generados"
                                value={totalCartones}
                                tono="primary"
                            />
                            <StatTile
                                label="Hojas A4 listas"
                                value={totalHojasCalculado}
                                tono="gold"
                            />
                        </div>
                    </GamePanel>

                    {/* Formulario de generación */}
                    <GamePanel
                        className="mb-4 sm:mb-6"
                        title="Generar nuevos cartones"
                        description="Se suman a los existentes (o se reemplazan al reiniciar la serie)"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="w-full sm:max-w-xs">
                                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                                    Cantidad de hojas (1-2000)
                                </label>
                                <ClearableInput
                                    type="number"
                                    min={1}
                                    max={2000}
                                    value={cantidadHojas}
                                    onChange={e => setCantidadHojas(Number(e.target.value))}
                                    onClear={() => setCantidadHojas(1)}
                                    aria-label="Cantidad de hojas a generar"
                                />
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <Button
                                variant="default"
                                onClick={handleGenerar}
                                disabled={eventoActivo.estado !== 'activo'}
                            >
                                Generar
                            </Button>
                            <Button variant="outline" onClick={handleReiniciarSerie}>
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
                    </GamePanel>

                    {/* Mensajes de error */}
                    {error && (
                        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    {/* Vista previa estilo papel - solo cuando se genera algo */}
                    {cartones.length > 0 && (
                        <GamePanel
                            title="Vista previa del cartón"
                            description={`Total: ${totalCartones.toLocaleString()} cartones · Serie: ${eventoActivo.serie}`}
                        >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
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
                        </GamePanel>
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