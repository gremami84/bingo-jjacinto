/** Sorteo en vivo + Modo Proyección Smart TV (P1: persistencia real en Supabase) */
import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { useSorteo } from '../lib/useSorteo';
import { PageHeader, Button, ClearableInput, Dialog, EmptyState, Skeleton, SkeletonPanel, useToast } from '../components/ui';
import { Ball } from '../components/game/Ball';
import { Flashboard } from '../components/game/Flashboard';

export function SorteoPage() {
    const navigate = useNavigate();
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();

    const [searchParams, setSearchParams] = useSearchParams();
    const [modoProyeccion, setModoProyeccion] = React.useState(
        searchParams.get('projection') === 'true'
    );

    const {
        estado,
        cargando,
        error,
        sortear,
        iniciarSorteo,
        detenerSorteo,
        reiniciarSorteo,
        bolillasRestantes,
    } = useSorteo({ eventoId: eventoActivo?.id || null });

    const [bolillaManual, setBolillaManual] = React.useState('');
    const [mostrarReiniciarModal, setMostrarReiniciarModal] = React.useState(false);
    const { toast } = useToast();

    // La URL manda: /sorteo?projection=true abre el modo TV (botón del header).
    React.useEffect(() => {
        setModoProyeccion(searchParams.get('projection') === 'true');
    }, [searchParams]);

    const cambiarProyeccion = React.useCallback(
        (activo: boolean) => {
            setModoProyeccion(activo);
            const siguiente = new URLSearchParams(searchParams);
            if (activo) {
                siguiente.set('projection', 'true');
            } else {
                siguiente.delete('projection');
            }
            setSearchParams(siguiente, { replace: true });
        },
        [searchParams, setSearchParams]
    );

    // Escape sale del modo proyección.
    React.useEffect(() => {
        if (!modoProyeccion) return;
        const alPresionar = (e: KeyboardEvent) => {
            if (e.key === 'Escape') cambiarProyeccion(false);
        };
        window.addEventListener('keydown', alPresionar);
        return () => window.removeEventListener('keydown', alPresionar);
    }, [modoProyeccion, cambiarProyeccion]);

    const handleSortear = React.useCallback(async () => {
        if (!eventoActivo || !estado.estaEnCurso) return;

        if (bolillaManual.trim() !== '') {
            const numero = Number.parseInt(bolillaManual, 10);
            if (Number.isNaN(numero) || numero < 1 || numero > 90) {
                toast({
                    title: 'Bolilla inválida',
                    description: 'Ingresá un número entre 1 y 90.',
                    tone: 'warning',
                });
                return;
            }
            const sorteada = await sortear(numero);
            if (sorteada !== null) setBolillaManual('');
            return;
        }

        await sortear();
    }, [eventoActivo, estado.estaEnCurso, bolillaManual, sortear, toast]);

    const confirmarReiniciar = React.useCallback(() => {
        reiniciarSorteo();
        setMostrarReiniciarModal(false);
        toast({
            title: 'Sorteo detenido',
            description: 'El historial de bolillas queda guardado (es inmutable).',
            tone: 'info',
        });
    }, [reiniciarSorteo, toast]);

    const handleIniciar = React.useCallback(() => {
        iniciarSorteo();
        toast({ title: 'Sorteo iniciado', description: 'Ya podés sortear bolillas.', tone: 'success' });
    }, [iniciarSorteo, toast]);

    const handleDetener = React.useCallback(() => {
        detenerSorteo();
        toast({
            title: 'Sorteo detenido',
            description: 'Reanudalo cuando quieras; las bolillas quedan guardadas.',
            tone: 'info',
        });
    }, [detenerSorteo, toast]);

    // Foco inicial del overlay de proyección (hooks antes de cualquier return)
    const proyeccionRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (modoProyeccion) proyeccionRef.current?.focus();
    }, [modoProyeccion]);

    // ---------- Cargando ----------
    if (cargando) {
        return (
            <div className="p-6">
                <Skeleton className="h-7 w-48" />
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    // ---------- Modo Proyección (Smart TV) ----------
    if (modoProyeccion) {
        const totalBingos = estado.ganadores.filter((g) => g.tipo_premio === 'bingo').length;

        return (
            <div
                ref={proyeccionRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label="Proyección del sorteo"
                className="fixed inset-0 z-[80] overflow-y-auto bg-[#070B16] text-white outline-none"
            >
                <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4 sm:gap-6 sm:p-6">
                    {/* Cabecera */}
                    <div className="text-center">
                        <h1 className="num-bingo text-display leading-none text-white">
                            {eventoActivo?.nombre_evento || 'BINGO'}
                        </h1>
                        <p className="mt-1 text-base text-gold sm:text-xl">
                            Serie: {eventoActivo?.serie || '---'}
                        </p>
                    </div>

                    {/* Bolilla actual */}
                    <div className="flex flex-col items-center">
                        <Ball numero={estado.bolillaActual} tamano="tv" />
                        <p className="mt-2 text-sm font-semibold tracking-widest text-gold sm:text-lg">
                            BOLILLA ACTUAL
                        </p>
                    </div>

                    {/* Flashboard 1-90 */}
                    <section className="w-full max-w-5xl rounded-xl bg-white/10 p-3 sm:p-4">
                        <h2 className="num-bingo mb-2 text-center text-lg text-white sm:mb-3 sm:text-xl">
                            FLASHBOARD 1–90
                        </h2>
                        <Flashboard
                            bolillas={estado.bolillas}
                            actual={estado.bolillaActual}
                            proyeccion
                        />
                    </section>

                    {/* Contadores */}
                    <div className="grid w-full max-w-5xl grid-cols-3 gap-2 sm:gap-3">
                        <div className="rounded-lg bg-gold/20 p-2 text-center sm:p-3">
                            <p className="text-[0.65rem] uppercase tracking-wide text-gold sm:text-xs">
                                Sorteadas
                            </p>
                            <p className="num-bingo text-2xl leading-none text-white sm:text-3xl">
                                {estado.bolillas.length}
                            </p>
                        </div>
                        <div className="rounded-lg bg-white/10 p-2 text-center sm:p-3">
                            <p className="text-[0.65rem] uppercase tracking-wide text-slate-300 sm:text-xs">
                                Restantes
                            </p>
                            <p className="num-bingo text-2xl leading-none text-white sm:text-3xl">
                                {bolillasRestantes}
                            </p>
                        </div>
                        <div className="rounded-lg bg-green-500/20 p-2 text-center sm:p-3">
                            <p className="text-[0.65rem] uppercase tracking-wide text-green-300 sm:text-xs">
                                Bingos
                            </p>
                            <p className="num-bingo text-2xl leading-none text-white sm:text-3xl">
                                {totalBingos}
                            </p>
                        </div>
                    </div>

                    {/* Controles */}
                    <div className="flex w-full max-w-5xl flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center sm:gap-3">
                        {estado.estaEnCurso ? (
                            <>
                                <Button
                                    variant="gold"
                                    onClick={handleSortear}
                                    disabled={bolillasRestantes <= 0}
                                    size="lg"
                                    className="w-full sm:w-auto"
                                >
                                    Sortear
                                </Button>
                                <div className="w-full sm:w-48">
                                    <ClearableInput
                                        type="number"
                                        min={1}
                                        max={90}
                                        placeholder="Bolilla manual"
                                        value={bolillaManual}
                                        onChange={(e) => setBolillaManual(e.target.value)}
                                        onClear={() => setBolillaManual('')}
                                        aria-label="Bolilla manual"
                                    />
                                </div>
                            </>
                        ) : (
                            <Button
                                variant="primary"
                                onClick={handleIniciar}
                                size="lg"
                                className="w-full sm:w-auto"
                            >
                                {estado.bolillas.length > 0 ? 'Reanudar sorteo' : 'Iniciar sorteo'}
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={() => cambiarProyeccion(false)}
                            size="lg"
                            className="w-full border-slate-600 text-white hover:bg-white/10 sm:w-auto"
                        >
                            Salir (Esc)
                        </Button>
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-500/20 px-4 py-2 text-sm text-red-200">
                            {error}
                        </p>
                    )}
                </div>
            </div>
        );
    }

    // ---------- Vista normal ----------
    return (
        <div className="w-full max-w-4xl mx-auto">
            <PageHeader
                title="Sorteo en vivo"
                description="Bolillero, extracción y cruce automático de premios"
                actions={
                    <Button variant="gold" onClick={() => cambiarProyeccion(true)}>
                        Modo Proyección TV
                    </Button>
                }
            />

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Crea un evento activo primero para realizar sorteos."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Crear Evento
                        </Button>
                    }
                />
            ) : (
                <div className="page-stack">
                    {/* Evento activo */}
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {eventoActivo.nombre_evento} · Serie {eventoActivo.serie}
                    </p>

                    {/* Estado */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Sorteadas</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {estado.bolillas.length}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Restantes</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {bolillasRestantes}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Ganadores</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {estado.ganadores.length}
                                </p>
                            </div>
                        </div>

                        <div className="text-center mb-4">
                            <span
                                className={`px-3 py-1 text-sm font-medium rounded-full ${
                                    estado.estaEnCurso
                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                        : 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                                }`}
                            >
                                {estado.estaEnCurso ? 'EN CURSO' : 'DETENIDO'}
                            </span>
                        </div>

                        {/* Bolilla actual */}
                        <div className="mb-4 flex items-center justify-center">
                            <Ball numero={estado.bolillaActual} tamano="md" />
                        </div>

                        {/* Controles */}
                        <div className="flex flex-col md:flex-row gap-3">
                            {!estado.estaEnCurso ? (
                                <Button variant="primary" onClick={handleIniciar}>
                                    {estado.bolillas.length > 0 ? 'Reanudar sorteo' : 'Iniciar sorteo'}
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        variant="gold"
                                        onClick={handleSortear}
                                        disabled={bolillasRestantes <= 0}
                                    >
                                        Sortear
                                    </Button>
                                    <div className="md:w-48">
                                        <ClearableInput
                                            type="number"
                                            min={1}
                                            max={90}
                                            placeholder="Bolilla manual (1-90)"
                                            value={bolillaManual}
                                            onChange={(e) => setBolillaManual(e.target.value)}
                                            onClear={() => setBolillaManual('')}
                                            aria-label="Bolilla manual"
                                        />
                                    </div>
                                    <Button variant="outline" onClick={handleDetener}>
                                        Detener
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="outline"
                                onClick={() => setMostrarReiniciarModal(true)}
                            >
                                Reiniciar
                            </Button>
                        </div>

                        {error && (
                            <p className="mt-3 rounded-lg bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                                {error}
                            </p>
                        )}
                    </div>

                    {/* Bolillas sorteadas */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Bolillas Sorteadas ({estado.bolillas.length})
                        </h3>
                        {estado.bolillas.length === 0 ? (
                            <p className="text-slate-500 dark:text-slate-400 text-center py-4">
                                Aún no se han sorteado bolillas.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {estado.bolillas.map((b, indice) => (
                                    <span
                                        key={`${b}-${indice}`}
                                        className={`px-3 py-1 rounded-full text-sm font-medium tabular-nums ${
                                            b === estado.bolillaActual
                                                ? 'bg-gold text-black'
                                                : 'bg-primary text-white'
                                        }`}
                                    >
                                        {b.toString().padStart(2, '0')}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Ganadores */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Ganadores Detectados ({estado.ganadores.length})
                        </h3>
                        {estado.ganadores.length === 0 ? (
                            <p className="text-slate-500 dark:text-slate-400 text-center py-4">
                                Todavía no hay líneas ni bingos.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {estado.ganadores.map((g) => (
                                    <li
                                        key={g.id}
                                        className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                                                    g.tipo_premio === 'bingo'
                                                        ? 'bg-gold text-black'
                                                        : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                }`}
                                            >
                                                {g.tipo_premio.toUpperCase()}
                                            </span>
                                            <span className="text-sm text-slate-700 dark:text-slate-200">
                                                Cartón{' '}
                                                {g.numero_carton !== null
                                                    ? `#${g.numero_carton}`
                                                    : '(sin número)'}
                                            </span>
                                        </div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                            Bolilla de orden {g.orden_bolilla}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Modal reiniciar */}
                    <Dialog
                        open={mostrarReiniciarModal}
                        onOpenChange={setMostrarReiniciarModal}
                        title="Detener y reiniciar el panel"
                        description="El historial de bolillas y ganadores es inmutable (RLS no permite borrarlo). Se detiene el sorteo y se limpia la bolilla en pantalla; las bolillas ya extraídas siguen contando para el evento."
                    >
                        <div className="flex justify-end gap-2 mt-6">
                            <Button
                                variant="outline"
                                onClick={() => setMostrarReiniciarModal(false)}
                            >
                                Cancelar
                            </Button>
                            <Button variant="destructive" onClick={confirmarReiniciar}>
                                Sí, reiniciar
                            </Button>
                        </div>
                    </Dialog>
                </div>
            )}
        </div>
    );
}

export default SorteoPage;
