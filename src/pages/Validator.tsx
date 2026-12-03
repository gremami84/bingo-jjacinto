import { useNavigate } from 'react-router-dom';
/** Validador de Cartones (P2: bolillas reales y persistencia de ganadores) */
import React from 'react';
import { useCartones } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import { Button, ClearableInput, Dialog, EmptyState, SkeletonPanel, useToast } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import { ScannerQR } from '../components/ScannerQR';
import { GamePanel } from '../components/game/GamePanel';
import { parseMatrizCarton } from '../lib/cartones';
import { tieneLinea, tieneBingo, obtenerFaltantes, evaluarCartonesContraSorteo } from '../lib/math/validator';
import type { Carton, EstadoCarton, MatrizCarton, NumeroBingo, TipoPremio } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

/**
 * Lee el contenido de un QR generado por `generatorLocal`:
 * payload JSON `{ n: numero_carton, h: matriz_hash, s: 'BINGO_JACINTO' }`.
 * También acepta solo el número de cartón pegado a mano.
 */
function parseQRPayload(texto: string): { numero: number; hash?: string } | null {
    const limpio = texto.trim();
    if (!limpio) return null;

    try {
        const json = JSON.parse(limpio) as { n?: unknown; h?: unknown };
        if (typeof json.n === 'number') {
            return { numero: json.n, hash: typeof json.h === 'string' ? json.h : undefined };
        }
    } catch {
        // No era JSON: probamos como número suelto.
    }

    const numero = Number.parseInt(limpio, 10);
    return Number.isNaN(numero) ? null : { numero };
}

interface ResultadoValidacion {
    carton: Carton;
    matriz: MatrizCarton;
    estado: EstadoCarton;
}

export function ValidatorPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();
    const { cartones, cargando: cargandoCartones, cargarPorEvento } = useCartones();

    const [bolillas, setBolillas] = React.useState<NumeroBingo[]>([]);
    const [cargandoBolillas, setCargandoBolillas] = React.useState(false);

    const [busquedaTipo, setBusquedaTipo] = React.useState<'numero' | 'qr'>('numero');
    const [valorBusqueda, setValorBusqueda] = React.useState('');
    const [resultado, setResultado] = React.useState<ResultadoValidacion | null>(null);

    const [mensaje, setMensaje] = React.useState<string | null>(null);
    const [escanerAbierto, setEscanerAbierto] = React.useState(false);
    const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

    const [mostrarGanadorModal, setMostrarGanadorModal] = React.useState(false);
    const [tipoPremio, setTipoPremio] = React.useState<TipoPremio | null>(null);
    const [guardando, setGuardando] = React.useState(false);

    // --- Bolillas reales del evento ---
    const cargarBolillas = React.useCallback(async (eventoId: string) => {
        setCargandoBolillas(true);
        try {
            const { data, error } = await db('sorteo_bolillas')
                .select('numero_bolilla')
                .eq('evento_id', eventoId)
                .order('orden_salida', { ascending: true });

            if (error) throw error;
            setBolillas(
                ((data ?? []) as Array<{ numero_bolilla: number }>).map((b) => b.numero_bolilla)
            );
        } catch (e) {
            console.error('Error cargando bolillas:', e);
            setErrorMsg('No se pudieron cargar las bolillas del sorteo.');
        } finally {
            setCargandoBolillas(false);
        }
    }, []);

    React.useEffect(() => {
        if (!eventoActivo?.id) {
            setBolillas([]);
            return;
        }
        void cargarPorEvento(eventoActivo.id);
        void cargarBolillas(eventoActivo.id);
    }, [eventoActivo?.id, cargarPorEvento, cargarBolillas]);

    /** Recarga cartones y bolillas del evento activo (botón "Refrescar"). */
    const refrescarTodo = React.useCallback(async () => {
        if (!eventoActivo?.id) return;
        await Promise.all([
            cargarPorEvento(eventoActivo.id),
            cargarBolillas(eventoActivo.id),
        ]);
    }, [eventoActivo?.id, cargarPorEvento, cargarBolillas]);

    // --- Búsqueda y evaluación ---
    const buscarPorTexto = React.useCallback(
        (tipo: 'numero' | 'qr', texto: string) => {
            setMensaje(null);
            setErrorMsg(null);

            if (!eventoActivo) return;
            if (!texto.trim()) {
                setMensaje('Ingresá un número de cartón o el contenido del QR.');
                return;
            }

            let carton: Carton | undefined;

            if (tipo === 'numero') {
                const numero = Number.parseInt(texto, 10);
                carton = cartones.find((c) => c.numero_carton === numero);
            } else {
                const payload = parseQRPayload(texto);
                if (!payload) {
                    setMensaje('El contenido del QR no es válido.');
                    return;
                }
                carton = cartones.find(
                    (c) =>
                        c.numero_carton === payload.numero &&
                        (payload.hash === undefined || c.matriz_hash === payload.hash)
                );
            }

            if (!carton) {
                setResultado(null);
                setMensaje('No se encontró ese cartón en el evento activo.');
                return;
            }

            const matriz = parseMatrizCarton(carton.matriz);
            if (!matriz) {
                setResultado(null);
                setErrorMsg('La matriz guardada de ese cartón es inválida.');
                return;
            }

            const faltantes = obtenerFaltantes(matriz, bolillas);
            const linea = tieneLinea(matriz, bolillas);
            const bingo = tieneBingo(matriz, bolillas);
            const aciertos = matriz
                .flat()
                .filter((n): n is NumeroBingo => n !== null && bolillas.includes(n)).length;

            setResultado({
                carton,
                matriz,
                estado: {
                    numero_carton: carton.numero_carton,
                    aciertos,
                    faltantes_bingo: faltantes.bingo,
                    linea,
                    bingo,
                },
            });
        },
        [eventoActivo, cartones, bolillas]
    );

    const buscarCarton = React.useCallback(() => {
        buscarPorTexto(busquedaTipo, valorBusqueda);
    }, [buscarPorTexto, busquedaTipo, valorBusqueda]);

    /** Al leer un QR real: cierra el escáner y busca directo. */
    const alDetectarQR = React.useCallback(
        (texto: string) => {
            setEscanerAbierto(false);
            setBusquedaTipo('qr');
            setValorBusqueda(texto);
            buscarPorTexto('qr', texto);
        },
        [buscarPorTexto]
    );

    const cerrarEscaner = React.useCallback(() => setEscanerAbierto(false), []);

    // --- Persistir ganador ---
    const registrarGanador = async () => {
        if (!eventoActivo || !resultado || !tipoPremio) return;

        setGuardando(true);
        setErrorMsg(null);
        setMensaje(null);

        try {
            // El motor devuelve el orden exacto de bolilla en que se completó el premio.
            const evaluacion = evaluarCartonesContraSorteo(
                [{ numero_carton: resultado.carton.numero_carton, matriz: resultado.matriz }],
                bolillas
            );
            const premio = evaluacion.ganadores.find((g) => g.tipo_premio === tipoPremio);
            const ordenBolilla = premio?.orden_bolilla ?? bolillas.length;

            const { error } = await db('ganadores').insert({
                evento_id: eventoActivo.id,
                carton_id: resultado.carton.id,
                tipo_premio: tipoPremio,
                orden_bolilla: ordenBolilla,
            });

            if (error) {
                if (error.code === '23505') {
                    setMensaje(null);
                    toast({
                        title: 'Premio ya registrado',
                        description: `El cartón #${resultado.carton.numero_carton} ya tiene ${tipoPremio} para este evento.`,
                        tone: 'warning',
                    });
                } else if (error.code === '42501') {
                    setErrorMsg('RLS rechazó el registro: el evento no te pertenece.');
                } else {
                    throw error;
                }
            } else {
                setMensaje(null);
                toast({
                    title: `${tipoPremio === 'bingo' ? 'BINGO' : 'LÍNEA'} registrado`,
                    description: `Cartón #${resultado.carton.numero_carton} · bolilla de orden ${ordenBolilla}.`,
                    tone: tipoPremio === 'bingo' ? 'success' : 'info',
                });
            }
        } catch (e) {
            console.error('Error registrando ganador:', e);
            setErrorMsg('No se pudo registrar el ganador.');
        } finally {
            setGuardando(false);
            setMostrarGanadorModal(false);
            setTipoPremio(null);
        }
    };

    const cargando = cargandoCartones || cargandoBolillas;

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Validador de Cartones</h1>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    // Premios que el cartón tiene disponibles (pueden ser línea y bingo a la vez).
    const premiosDisponibles: TipoPremio[] = resultado
        ? [
              ...(resultado.estado.linea !== null ? (['linea'] as TipoPremio[]) : []),
              ...(resultado.estado.bingo ? (['bingo'] as TipoPremio[]) : []),
          ]
        : [];

    return (
        <div className="w-full max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Validador de Cartones
            </h1>

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Selecciona un evento activo para validar cartones."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Ir a Eventos
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-6">
                    {/* Bolillas reales del sorteo */}
                    <GamePanel
                        title={`Sorteo en curso (${bolillas.length}/90)`}
                        description="Bolillas reales registradas para el evento activo"
                        actions={
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void refrescarTodo()}
                                disabled={cargandoCartones || cargandoBolillas}
                            >
                                {cargandoCartones || cargandoBolillas ? 'Actualizando…' : 'Refrescar'}
                            </Button>
                        }
                    >
                        {bolillas.length === 0 ? (
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                El evento todavía no tiene bolillas. Iniciá el sorteo en{' '}
                                <a href="/sorteo" className="underline text-primary">
                                    Sorteo en Vivo
                                </a>
                                .
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                {bolillas.map((numero, indice) => (
                                    <span
                                        key={`${numero}-${indice}`}
                                        className="num-bingo rounded-full bg-primary px-2.5 py-1 text-sm font-medium text-white"
                                    >
                                        {numero.toString().padStart(2, '0')}
                                    </span>
                                ))}
                            </div>
                        )}
                    </GamePanel>

                    {/* Buscador */}
                    <GamePanel title="Buscar cartón" description="Por número o por contenido del QR">
                        <div className="mb-4 flex flex-wrap gap-2">
                            <button
                                onClick={() => setBusquedaTipo('numero')}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                    busquedaTipo === 'numero'
                                        ? 'bg-primary text-white'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                }`}
                                aria-pressed={busquedaTipo === 'numero'}
                            >
                                Por número
                            </button>
                            <button
                                onClick={() => setBusquedaTipo('qr')}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                    busquedaTipo === 'qr'
                                        ? 'bg-primary text-white'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                }`}
                                aria-pressed={busquedaTipo === 'qr'}
                            >
                                Por QR
                            </button>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="flex-1">
                                <ClearableInput
                                    type={busquedaTipo === 'numero' ? 'number' : 'text'}
                                    placeholder={
                                        busquedaTipo === 'numero'
                                            ? 'Número de cartón'
                                            : 'Pegá el contenido del QR ({"n":123,...})'
                                    }
                                    value={valorBusqueda}
                                    onChange={(e) => setValorBusqueda(e.target.value)}
                                    onClear={() => setValorBusqueda('')}
                                    aria-label={
                                        busquedaTipo === 'numero' ? 'Número de cartón' : 'Contenido del QR'
                                    }
                                />
                            </div>
                            <Button variant="primary" onClick={buscarCarton}>
                                Buscar
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => setEscanerAbierto(true)}
                                disabled={!eventoActivo}
                            >
                                Escanear QR
                            </Button>
                        </div>

                        {mensaje && (
                            <p className="mt-3 rounded-lg bg-blue-50 dark:bg-blue-900/30 px-3 py-2 text-sm text-blue-700 dark:text-blue-300">
                                {mensaje}
                            </p>
                        )}
                        {errorMsg && (
                            <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                                {errorMsg}
                            </p>
                        )}
                    </GamePanel>

                    {/* Resultado */}
                    {resultado && (
                        <GamePanel title="Resultado de la validación">
                            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4">
                                    <CartonPreview
                                        numero={resultado.carton.numero_carton}
                                        matriz={resultado.matriz}
                                        qrCode={resultado.carton.codigo_qr ?? ''}
                                        serie={eventoActivo.serie}
                                        marcados={bolillas}
                                    />
                                    <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                                        <span className="inline-block h-2 w-2 rounded-full bg-gold align-middle" />{' '}
                                        Dorado = número sorteado
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4">
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                                            Aciertos
                                        </p>
                                        <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                            {resultado.estado.aciertos} / 15
                                        </p>
                                    </div>

                                    <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-4">
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                                            Faltantes para bingo
                                        </p>
                                        <p className="font-mono text-lg text-slate-800 dark:text-slate-200">
                                            [{resultado.estado.faltantes_bingo.join(', ')}]
                                        </p>
                                    </div>

                                    {resultado.estado.linea !== null && (
                                        <div className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/30 p-4">
                                            <p className="text-sm text-green-600 dark:text-green-400 mb-1">
                                                ¡Línea detectada!
                                            </p>
                                            <p className="font-semibold text-green-800 dark:text-green-200">
                                                Fila {resultado.estado.linea + 1} completa
                                            </p>
                                        </div>
                                    )}

                                    {resultado.estado.bingo && (
                                        <div className="rounded-lg border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/30 p-4">
                                            <p className="text-sm text-yellow-600 dark:text-yellow-400 mb-1">
                                                ¡BINGO!
                                            </p>
                                            <p className="font-semibold text-yellow-800 dark:text-yellow-200">
                                                Cartón ganador
                                            </p>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        {premiosDisponibles.map((premio) => (
                                            <Button
                                                key={premio}
                                                variant={premio === 'bingo' ? 'gold' : 'secondary'}
                                                onClick={() => {
                                                    setTipoPremio(premio);
                                                    setMostrarGanadorModal(true);
                                                }}
                                            >
                                                {premio === 'bingo' ? 'Marcar BINGO' : 'Marcar LÍNEA'}
                                            </Button>
                                        ))}
                                        {premiosDisponibles.length === 0 && (
                                            <Button variant="outline" disabled>
                                                Sin premios para cantar
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </GamePanel>
                    )}
                </div>
            )}

            {/* Modal confirmar ganador */}
            <Dialog
                open={mostrarGanadorModal}
                onOpenChange={(abierto) => {
                    setMostrarGanadorModal(abierto);
                    if (!abierto) setTipoPremio(null);
                }}
                title="Confirmar ganador"
                description={
                    tipoPremio && resultado
                        ? `Registrar ${tipoPremio.toUpperCase()} del cartón #${resultado.carton.numero_carton}`
                        : ''
                }
            >
                <div className="flex justify-end gap-2 mt-6">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setMostrarGanadorModal(false);
                            setTipoPremio(null);
                        }}
                    >
                        Cancelar
                    </Button>
                    <Button
                        variant={tipoPremio === 'bingo' ? 'destructive' : 'primary'}
                        onClick={registrarGanador}
                        disabled={guardando || !tipoPremio}
                    >
                        {guardando ? 'Guardando…' : 'Confirmar'}
                    </Button>
                </div>
            </Dialog>

            {/* Escáner QR real (cámara) */}
            <ScannerQR
                abierto={escanerAbierto}
                onCerrar={cerrarEscaner}
                onDetectado={alDetectarQR}
            />
        </div>
    );
}
