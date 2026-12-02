/** Página del generador de cartones y vista previa */
import React from 'react';
import { useEventos, useCartones } from '../lib/hooks';
import { generarPDFBingo } from '../lib/pdf';
import { Button, Input } from '../components/ui';

export function GeneratorPage() {
    const { obtenerEventoActivo } = useEventos();
    const { cartones, cargando, error, generarLote } = useCartones();
    const [cantidadHojas, setCantidadHojas] = React.useState(1);

    const eventoActivo = obtenerEventoActivo();
    const totalCartones = cartones.length;
    const cartonesPorHoja = 6;
    const totalHojasCalculado = Math.ceil(totalCartones / cartonesPorHoja);

    const handleGenerar = async () => {
        if (!eventoActivo) return;
        await generarLote(eventoActivo.id, cantidadHojas);
    };

    const handleExportar = async () => {
        if (!eventoActivo || cartones.length === 0) return;

        // Preparar datos para el PDF
        const cartonesParaPdf = cartones.map(c => ({
            numero_carton: c.numero_carton,
            numeros: c.matriz ? JSON.parse(c.matriz) : [],
            codigo_qr: c.codigo_qr || '',
            serie: eventoActivo.serie,
        }));

        // Agrupar en hojas
        const hojas = [];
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
        a.download = `bingo-${eventoActivo.serie}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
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
        <div className="p-6 max-w-4xl mx-auto">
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
                    <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700 mb-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Evento activo</p>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                    {eventoActivo.nombre_evento}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Serie: {eventoActivo.serie} | Estado: {eventoActivo.estado}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Cartones generados</p>
                                <h2 className="text-2xl font-bold text-primary">
                                    {totalCartones}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {totalHojasCalculado} hojas A4
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700 mb-6">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Generar nuevos cartones
                        </h3>
                        <div className="flex items-end gap-4">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                                    Cantidad de hojas (1-2000)
                                </label>
                                <Input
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
                                onClick={handleExportar}
                                disabled={cartones.length === 0}
                            >
                                Exportar PDF
                            </Button>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    {cartones.length > 0 && (
                        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                            <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                                Vista previa (últimos 12 cartones)
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {cartones.slice(-12).map(c => (
                                    <div key={c.id ?? c.numero_carton} className="border border-slate-200 dark:border-slate-700 rounded p-3">
                                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                            Cartón #{c.numero_carton}
                                        </p>
                                        <p className="text-xs text-slate-400 dark:text-slate-500">
                                            Hash: {c.matriz_hash.substring(0, 12)}...
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}