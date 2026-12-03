import { useNavigate } from 'react-router-dom';
/** Página del generador de cartones y vista previa estilo papel */
import React from 'react';
import { useCartones, type ResultadoGeneracion } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { generarPDFBingo } from '../lib/pdf';
import { parseMatrizCarton } from '../lib/cartones';
import { PageHeader, Button, ClearableInput, Dialog, EmptyState, ErrorState, SkeletonPanel, useToast } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import { GamePanel } from '../components/game/GamePanel';
import { StatTile } from '../components/game/StatTile';
import type { CartonPagina, Hoja } from '../types';

export function GeneratorPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();
    const { cartones, cargando, error, generarLote, cargarPorEvento } = useCartones();
    const [cantidadHojas, setCantidadHojas] = React.useState(1);
    const [reiniciarConfirmado, setReiniciarConfirmado] = React.useState(false);
    const [mostrarReiniciarModal, setMostrarReiniciarModal] = React.useState(false);
    const [resumen, setResumen] = React.useState<ResultadoGeneracion | null>(null);
    const [avisoPdf, setAvisoPdf] = React.useState<string | null>(null);
    const [pdfProgreso, setPdfProgreso] = React.useState<{ hechos: number; total: number } | null>(
        null
    );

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

        setResumen(null);
        setAvisoPdf(null);

        const resultado = reiniciarConfirmado
            ? await generarLote(eventoActivo.id, cantidadHojas, true)
            : await generarLote(eventoActivo.id, cantidadHojas, false);

        if (reiniciarConfirmado) setReiniciarConfirmado(false);

        if (resultado.fallidos === 0) {
            // Todo bien: confirmación rápida, sin banner permanente.
            setResumen(null);
            toast({
                title: 'Cartones generados',
                description: `${resultado.insertados.toLocaleString()} cartones · sin errores`,
                tone: 'success',
            });
        } else {
            // Con fallidos: queda el detalle inline con los motivos.
            setResumen(resultado);
            toast({
                title: 'Generación con fallidos',
                description: `${resultado.fallidos.toLocaleString()} de ${resultado.solicitados.toLocaleString()} no se guardaron`,
                tone: 'warning',
            });
        }
    };

    const handleExportar = async () => {
        if (!eventoActivo || cartones.length === 0) return;

        setAvisoPdf(null);

        // Construir los cartones del PDF tolerando matrices guardadas como
        // string JSON o como JSONB array (y descartando las inválidas).
        const cartonesParaPdf: CartonPagina[] = [];
        let omitidos = 0;

        for (const carton of cartones) {
            const matriz = parseMatrizCarton(carton.matriz);
            if (!matriz) {
                omitidos += 1;
                continue;
            }

            cartonesParaPdf.push({
                numero_carton: carton.numero_carton,
                numeros: matriz.map((fila) => [...fila]),
                codigo_qr: carton.codigo_qr || '',
                serie: eventoActivo.serie,
                matriz_hash: carton.matriz_hash,
            });
        }

        if (cartonesParaPdf.length === 0) {
            setAvisoPdf('No hay cartones con una matriz válida para exportar.');
            return;
        }

        if (omitidos > 0) {
            setAvisoPdf(
                `${omitidos} cartón(es) se omitieron del PDF porque su matriz es inválida.`
            );
        }

        // Agrupar en hojas
        const hojas: Hoja[] = [];
        for (let h = 0; h < totalHojasCalculado; h++) {
            const inicio = h * cartonesPorHoja;
            hojas.push({
                hoja_numero: h + 1,
                cartones: cartonesParaPdf.slice(inicio, inicio + cartonesPorHoja)
            });
        }

        try {
            setPdfProgreso({ hechos: 0, total: cartonesParaPdf.length });

            const blob = await generarPDFBingo(hojas, {
                onProgreso: (hechos, total) => setPdfProgreso({ hechos, total }),
            });

            const url = URL.createObjectURL(blob);
            const enlace = document.createElement('a');
            enlace.href = url;
            enlace.download = `bingo-${eventoActivo.serie}-${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(enlace);
            enlace.click();
            enlace.remove();
            setTimeout(() => URL.revokeObjectURL(url), 0);

            toast({
                title: 'PDF generado',
                description: `${cartonesParaPdf.length.toLocaleString()} cartones en ${hojas.length} hoja(s).`,
                tone: 'success',
            });
        } catch (e) {
            console.error('Error generando el PDF:', e);
            setAvisoPdf('No se pudo generar el PDF. Probá con menos hojas.');
            toast({
                title: 'No se pudo generar el PDF',
                description: 'Probá con menos hojas o revisá los cartones.',
                tone: 'danger',
            });
        } finally {
            setPdfProgreso(null);
        }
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
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto">
            <PageHeader
                title="Generador de cartones"
                description="Series, numeración y exportación en PDF A4"
            />

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Crea un evento activo primero para generar cartones."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Crear Evento
                        </Button>
                    }
                />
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
                                disabled={cartones.length === 0 || pdfProgreso !== null}
                            >
                                {pdfProgreso
                                    ? `Generando… ${Math.round(
                                          (pdfProgreso.hechos / Math.max(1, pdfProgreso.total)) * 100
                                      )}%`
                                    : 'Exportar PDF'}
                            </Button>
                        </div>

                        {pdfProgreso && (
                            <div className="mt-3">
                                <div className="h-1.5 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                                    <div
                                        className="h-1.5 rounded bg-secondary transition-all"
                                        style={{
                                            width: `${Math.min(
                                                100,
                                                Math.round(
                                                    (pdfProgreso.hechos /
                                                        Math.max(1, pdfProgreso.total)) *
                                                        100
                                                )
                                            )}%`,
                                        }}
                                    />
                                </div>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Dibujando {pdfProgreso.hechos.toLocaleString()} de{' '}
                                    {pdfProgreso.total.toLocaleString()} cartones…
                                </p>
                            </div>
                        )}
                    </GamePanel>

                    {/* Resumen real de la generación */}
                    {resumen && (
                        <div
                            className={`mb-4 flex items-start justify-between gap-3 rounded-lg p-3 text-sm ${
                                resumen.fallidos > 0
                                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                                    : 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                            }`}
                            role="status"
                        >
                            <div className="min-w-0">
                                <p className="font-medium">
                                    Se guardaron {resumen.insertados.toLocaleString()} de{' '}
                                    {resumen.solicitados.toLocaleString()} cartones
                                    {resumen.fallidos > 0
                                        ? ` · ${resumen.fallidos.toLocaleString()} fallidos`
                                        : ' · sin errores'}
                                    .
                                </p>
                                {resumen.errores.length > 0 && (
                                    <ul className="mt-1 list-inside list-disc text-xs">
                                        {resumen.errores.map((motivo) => (
                                            <li key={motivo}>{motivo}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setResumen(null)}
                                className="flex h-8 w-8 flex-none items-center justify-center rounded-md hover:bg-black/10"
                                aria-label="Cerrar resumen"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {/* Aviso de exportación (matrices inválidas omitidas) */}
                    {avisoPdf && (
                        <div className="mb-4 flex items-start justify-between gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                            <p className="min-w-0">{avisoPdf}</p>
                            <button
                                type="button"
                                onClick={() => setAvisoPdf(null)}
                                className="flex h-8 w-8 flex-none items-center justify-center rounded-md hover:bg-black/10"
                                aria-label="Cerrar aviso"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {/* Mensajes de error */}
                    {error && (
                        <ErrorState
                            className="mb-4"
                            title="No se pudieron generar los cartones"
                            message={error}
                            onRetry={() => void handleGenerar()}
                        />
                    )}

                    {/* Vista previa estilo papel - solo cuando se genera algo */}
                    {cartones.length > 0 && (
                        <GamePanel
                            title="Vista previa del cartón"
                            description={`Total: ${totalCartones.toLocaleString()} cartones · Serie: ${eventoActivo.serie}`}
                        >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                                {cartones.slice(-3).map(c => {
                                    const matriz = parseMatrizCarton(c.matriz);
                                    if (!matriz) return null;
                                    return (
                                        <CartonPreview
                                            key={c.id ?? c.numero_carton}
                                            numero={c.numero_carton}
                                            matriz={matriz}
                                            qrCode={c.codigo_qr || ''}
                                            serie={eventoActivo.serie}
                                        />
                                    );
                                })}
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