import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
/** Página de Carga + OCR de cartones (4 niveles). */
import { useEventoActivo } from '../hooks/useEventoActivo';
import { useOCR } from '../hooks/useOCR';
import { PageHeader, Button, ClearableInput, EmptyState, Stepper, useToast } from '../components/ui';
import { GrillaEditable } from '../components/ocr/GrillaEditable';
import { SemaforoConfianza } from '../components/ocr/SemaforoConfianza';
import { GamePanel } from '../components/game/GamePanel';

function ControlRango({
    etiqueta,
    valor,
    maximo,
    onCambio,
    deshabilitado,
}: {
    etiqueta: string;
    valor: number;
    maximo: number;
    onCambio: (valor: number) => void;
    deshabilitado: boolean;
}) {
    return (
        <label className="block text-xs">
            <span className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>{etiqueta}</span>
                <span className="tabular-nums">{Math.round(valor * 100)}%</span>
            </span>
            <input
                type="range"
                min={0}
                max={maximo}
                step={0.01}
                value={valor}
                disabled={deshabilitado}
                onChange={(e) => onCambio(Number(e.target.value))}
                className="mt-1 w-full accent-primary"
            />
        </label>
    );
}

export function CargaPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { eventoActivo } = useEventoActivo();
    const ocr = useOCR(eventoActivo?.id ?? null);

    // Confirmación al terminar de guardar (la fase 'listo' la setea el hook).
    const fasePrevia = useRef(ocr.fase);
    useEffect(() => {
        if (fasePrevia.current === ocr.fase) return;

        if (ocr.fase === 'listo' && ocr.resultado) {
            const { insertados, duplicados, errores } = ocr.resultado;
            toast({
                title: 'Cartones guardados',
                description: `${insertados} insertado(s) · ${duplicados} duplicado(s) · ${errores.length} error(es)`,
                tone: errores.length > 0 ? 'warning' : 'success',
            });
        }

        fasePrevia.current = ocr.fase;
    }, [ocr.fase, ocr.resultado, toast]);

    const validos = ocr.cartones.filter((carton) => carton.incluir && carton.errores.length === 0);
    const porcentaje =
        ocr.progreso.total > 0
            ? Math.min(100, Math.round((ocr.progreso.actual / ocr.progreso.total) * 100))
            : 0;

    return (
        <div className="page-stack mx-auto w-full max-w-5xl">
            <PageHeader
                title="Carga y OCR"
                description="Subí fotos o PDF de hojas A4: se segmentan en 6 cartones, se leen con OCR y se guardan en el evento activo con su nivel de confianza."
            />

            <Stepper
                pasos={['Cargar hojas', 'Revisar', 'Guardar']}
                actual={
                    ocr.fase === 'revision'
                        ? 2
                        : ocr.fase === 'guardando' || ocr.fase === 'listo'
                          ? 3
                          : 1
                }
            />

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Seleccioná un evento activo para cargar cartones."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Ir a Eventos
                        </Button>
                    }
                />
            ) : (
                <>
                    {/* ---------- N1: carga ---------- */}
                    <GamePanel
                        title="1 · Cargar hojas"
                        description={`Imágenes (JPG/PNG/WebP) o PDF de hasta 8 páginas · ${eventoActivo.nombre_evento} (${eventoActivo.serie})`}
                    >
                        <input
                            type="file"
                            accept="image/*,application/pdf"
                            multiple
                            disabled={ocr.procesando}
                            onChange={(e) => {
                                if (e.target.files) ocr.agregarArchivos(e.target.files);
                                e.currentTarget.value = '';
                            }}
                            className="block w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                            aria-label="Archivos de hojas para OCR"
                        />

                        {ocr.archivos.length > 0 && (
                            <ul className="mt-3 space-y-1">
                                {ocr.archivos.map((archivo, indice) => (
                                    <li
                                        key={`${archivo.name}-${archivo.size}-${indice}`}
                                        className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5 text-sm dark:bg-slate-900"
                                    >
                                        <span className="truncate text-slate-700 dark:text-slate-200">
                                            {archivo.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => ocr.quitarArchivo(indice)}
                                            disabled={ocr.procesando}
                                            className="ml-3 rounded px-2 py-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                                            aria-label={`Quitar ${archivo.name}`}
                                        >
                                            ✕
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <details className="mt-4 rounded-lg border border-slate-200 dark:border-slate-700">
                            <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                                Ajustes de segmentación
                            </summary>
                            <div className="grid grid-cols-2 gap-3 px-3 pb-3 md:grid-cols-4">
                                <ControlRango
                                    etiqueta="Margen lateral"
                                    valor={ocr.opciones.margenX ?? 0.06}
                                    maximo={0.3}
                                    onCambio={(valor) => ocr.setOpcion('margenX', valor)}
                                    deshabilitado={ocr.procesando}
                                />
                                <ControlRango
                                    etiqueta="Margen vertical"
                                    valor={ocr.opciones.margenY ?? 0.05}
                                    maximo={0.3}
                                    onCambio={(valor) => ocr.setOpcion('margenY', valor)}
                                    deshabilitado={ocr.procesando}
                                />
                                <ControlRango
                                    etiqueta="Separación horizontal"
                                    valor={ocr.opciones.separacionX ?? 0.06}
                                    maximo={0.3}
                                    onCambio={(valor) => ocr.setOpcion('separacionX', valor)}
                                    deshabilitado={ocr.procesando}
                                />
                                <ControlRango
                                    etiqueta="Separación vertical"
                                    valor={ocr.opciones.separacionY ?? 0.06}
                                    maximo={0.3}
                                    onCambio={(valor) => ocr.setOpcion('separacionY', valor)}
                                    deshabilitado={ocr.procesando}
                                />
                                <label className="col-span-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 md:col-span-4">
                                    <input
                                        type="checkbox"
                                        checked={ocr.binarizarActivo}
                                        onChange={ocr.alternarBinarizar}
                                        disabled={ocr.procesando}
                                        className="h-4 w-4 accent-primary"
                                    />
                                    Mejorar contraste (binarizado automático)
                                </label>
                            </div>
                        </details>

                        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-2 rounded-b-xl border-t border-slate-200 bg-[var(--color-bg-card)]/95 px-4 py-3 backdrop-blur dark:border-slate-700 sm:-mx-5 sm:px-5">
                            <Button
                                variant="primary"
                                onClick={() => void ocr.procesar()}
                                disabled={ocr.procesando || ocr.archivos.length === 0}
                            >
                                {ocr.procesando ? 'Procesando…' : 'Procesar hojas'}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={ocr.limpiar}
                                disabled={ocr.procesando}
                            >
                                Limpiar todo
                            </Button>
                        </div>

                        {ocr.procesando && (
                            <div className="mt-4">
                                <div className="h-2 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                                    <div
                                        className="h-2 rounded bg-primary transition-all"
                                        style={{ width: `${porcentaje}%` }}
                                    />
                                </div>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    {ocr.progreso.detalle || 'Procesando…'} ({porcentaje}%)
                                </p>
                                {ocr.motor && (
                                    <p className="mt-0.5 text-xs text-primary">{ocr.motor}</p>
                                )}
                            </div>
                        )}

                        {ocr.error && (
                            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                {ocr.error}
                            </p>
                        )}
                        {ocr.mensaje && (
                            <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                {ocr.mensaje}
                            </p>
                        )}
                    </GamePanel>

                    {/* ---------- N2/N3: revisión ---------- */}
                    {ocr.cartones.length > 0 && (
                        <GamePanel
                            title={`2 · Revisar (${ocr.cartones.length})`}
                            description="Verde ≥ 85 %, amarillo 65–84 %, rojo menor a 65 %. Las celdas editadas a mano quedan al 100 %."
                        >

                            <div className="grid gap-4 md:grid-cols-2">
                                {ocr.cartones.map((carton) => (
                                    <div
                                        key={carton.id}
                                        className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                                    >
                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                    Hoja {carton.hoja} · Cartón {carton.posicion}
                                                </span>
                                                <SemaforoConfianza
                                                    estado={carton.estado}
                                                    confianza={carton.confianza}
                                                />
                                            </div>
                                            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                                <input
                                                    type="checkbox"
                                                    checked={carton.incluir}
                                                    onChange={() => ocr.alternarIncluir(carton.id)}
                                                    className="h-3.5 w-3.5 accent-primary"
                                                />
                                                Incluir
                                            </label>
                                        </div>

                                        <GrillaEditable
                                            celdas={carton.celdas}
                                            onCambiar={(fila, columna, texto) =>
                                                ocr.editarCelda(carton.id, fila, columna, texto)
                                            }
                                        />

                                        <div className="mt-2 flex items-center justify-between gap-2">
                                            {carton.errores.length === 0 ? (
                                                <span className="text-xs text-green-600 dark:text-green-400">
                                                    Matriz válida, lista para guardar
                                                </span>
                                            ) : (
                                                <ul className="text-xs text-red-600 dark:text-red-400">
                                                    {carton.errores.slice(0, 3).map((mensaje) => (
                                                        <li key={mensaje}>• {mensaje}</li>
                                                    ))}
                                                    {carton.errores.length > 3 && (
                                                        <li>• +{carton.errores.length - 3} más…</li>
                                                    )}
                                                </ul>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => ocr.limpiarCarton(carton.id)}
                                            >
                                                Vaciar
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </GamePanel>
                    )}

                    {/* ---------- N4: guardar ---------- */}
                    {ocr.cartones.length > 0 && (
                        <GamePanel
                            title="3 · Guardar"
                            description={`Se agregan al evento sin borrar los existentes. La numeración arranca en ${ocr.numeroInicial} (podés cambiarla).`}
                        >

                            <div className="flex flex-wrap items-end gap-3">
                                <div className="w-40">
                                    <label
                                        htmlFor="numero-inicial"
                                        className="mb-1 block text-xs text-slate-600 dark:text-slate-300"
                                    >
                                        Número inicial
                                    </label>
                                    <ClearableInput
                                        type="number"
                                        min={1}
                                        value={String(ocr.numeroInicial)}
                                        onChange={(e) => ocr.cambiarNumeroInicial(e.target.value)}
                                        onClear={() => ocr.cambiarNumeroInicial('')}
                                        aria-label="Número inicial de cartón"
                                    />
                                </div>

                                <Button
                                    variant="gold"
                                    onClick={() => void ocr.guardar()}
                                    disabled={validos.length === 0 || ocr.procesando}
                                >
                                    {ocr.procesando
                                        ? 'Guardando…'
                                        : `Guardar ${validos.length} cartón(es)`}
                                </Button>
                            </div>

                            {ocr.resultado && (
                                <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900">
                                    <p className="text-slate-700 dark:text-slate-200">
                                        Insertados: <strong>{ocr.resultado.insertados}</strong> ·
                                        Duplicados: <strong>{ocr.resultado.duplicados}</strong> ·
                                        Errores: <strong>{ocr.resultado.errores.length}</strong>
                                    </p>
                                    {ocr.resultado.errores.length > 0 && (
                                        <ul className="mt-1 text-xs text-red-600 dark:text-red-400">
                                            {ocr.resultado.errores.slice(0, 5).map((mensaje) => (
                                                <li key={mensaje}>• {mensaje}</li>
                                            ))}
                                        </ul>
                                    )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="mt-2"
                                        onClick={ocr.descartarGuardados}
                                    >
                                        Cerrar resumen
                                    </Button>
                                </div>
                            )}
                        </GamePanel>
                    )}
                </>
            )}
        </div>
    );
}

export default CargaPage;
