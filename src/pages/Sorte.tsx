/** Sorteo en vivo + Modo Proyección Smart TV (P1: persistencia real en Supabase) */
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { useSorteo } from '../lib/useSorteo';
import { Button, ClearableInput, Dialog } from '../components/ui';

/** Estilo del Flashboard: 15 columnas x 6 filas = 90 bolillas. */
const FLAPPEDOR_ESTILO: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
    gap: '0.25rem',
};

export function SorteoPage() {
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
    const [aviso, setAviso] = React.useState<string | null>(null);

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

        setAviso(null);

        if (bolillaManual.trim() !== '') {
            const numero = Number.parseInt(bolillaManual, 10);
            if (Number.isNaN(numero) || numero < 1 || numero > 90) {
                setAviso('Ingresá un número entre 1 y 90.');
                return;
            }
            const sorteada = await sortear(numero);
            if (sorteada !== null) setBolillaManual('');
            return;
        }

        await sortear();
    }, [eventoActivo, estado.estaEnCurso, bolillaManual, sortear]);

    const confirmarReiniciar = React.useCallback(() => {
        reiniciarSorteo();
        setMostrarReiniciarModal(false);
        setAviso('Sorteo detenido. El historial de bolillas queda guardado (es inmutable).');
    }, [reiniciarSorteo]);

    // ---------- Cargando ----------
    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Sorteo en Vivo</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </div>
        );
    }

    // ---------- Modo Proyección (Smart TV) ----------
    if (modoProyeccion) {
        const totalBingos = estado.ganadores.filter((g) => g.tipo_premio === 'bingo').length;

        return (
            <div className="fixed inset-0 z-[80] bg-black text-white overflow-auto">
                <div className="min-h-full flex flex-col items-center justify-center gap-6 p-6">
                    {/* Cabecera */}
                    <div className="text-center">
                        <h1 className="text-4xl font-bold text-white">
                            {eventoActivo?.nombre_evento || 'BINGO'}
                        </h1>
                        <p className="text-xl text-gold mt-1">
                            Serie: {eventoActivo?.serie || '---'}
                        </p>
                    </div>

                    {/* Bolilla actual */}
                    <div className="flex flex-col items-center">
                        <div className="w-44 h-44 rounded-full bg-gold flex items-center justify-center shadow-2xl ring-8 ring-gold/30">
                            {estado.bolillaActual !== null ? (
                                <span className="text-7xl font-bold text-black tabular-nums">
                                    {estado.bolillaActual.toString().padStart(2, '0')}
                                </span>
                            ) : (
                                <span className="text-5xl font-bold text-black/40">--</span>
                            )}
                        </div>
                        <p className="mt-3 text-lg font-semibold tracking-widest text-gold">
                            BOLILLA ACTUAL
                        </p>
                    </div>

                    {/* Flashboard 1-90 */}
                    <section className="w-full max-w-5xl rounded-xl bg-white/10 p-4">
                        <h2 className="mb-3 text-center text-xl font-bold tracking-wide text-white">
                            FLASHBOARD 1–90
                        </h2>
                        <div style={FLAPPEDOR_ESTILO}>
                            {Array.from({ length: 90 }, (_, i) => i + 1).map((num) => {
                                const salio = estado.bolillas.includes(num);
                                const esActual = estado.bolillaActual === num;
                                return (
                                    <div
                                        key={num}
                                        className={`flex h-9 items-center justify-center rounded text-sm font-bold tabular-nums transition-colors ${
                                            esActual
                                                ? 'bg-gold text-black ring-2 ring-white'
                                                : salio
                                                  ? 'bg-gold/70 text-black'
                                                  : 'bg-white/15 text-white'
                                        }`}
                                    >
                                        {num.toString().padStart(2, '0')}
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Contadores */}
                    <div className="grid w-full max-w-5xl grid-cols-3 gap-3">
                        <div className="rounded-lg bg-gold/20 p-3 text-center">
                            <p className="text-xs uppercase tracking-wide text-gold">Sorteadas</p>
                            <p className="text-3xl font-bold text-white tabular-nums">
                                {estado.bolillas.length}
                            </p>
                        </div>
                        <div className="rounded-lg bg-white/10 p-3 text-center">
                            <p className="text-xs uppercase tracking-wide text-slate-300">Restantes</p>
                            <p className="text-3xl font-bold text-white tabular-nums">
                                {bolillasRestantes}
                            </p>
                        </div>
                        <div className="rounded-lg bg-green-500/20 p-3 text-center">
                            <p className="text-xs uppercase tracking-wide text-green-300">Bingos</p>
                            <p className="text-3xl font-bold text-white tabular-nums">{totalBingos}</p>
                        </div>
                    </div>

                    {/* Controles */}
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        {estado.estaEnCurso ? (
                            <>
                                <Button
                                    variant="gold"
                                    onClick={handleSortear}
                                    disabled={bolillasRestantes <= 0}
                                    className="px-6 py-3 text-lg"
                                >
                                    Sortear
                                </Button>
                                <div className="w-48">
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
                                onClick={iniciarSorteo}
                                className="px-6 py-3 text-lg"
                            >
                                {estado.bolillas.length > 0 ? 'Reanudar sorteo' : 'Iniciar sorteo'}
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={() => cambiarProyeccion(false)}
                            className="px-6 py-3 text-lg"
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
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Sorteo en Vivo
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Crea un evento activo primero para realizar sorteos.
                    </p>
                    <Button variant="primary" onClick={() => window.location.href = '/eventos'}>
                        Crear Evento
                    </Button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Encabezado */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {eventoActivo.nombre_evento} · Serie: {eventoActivo.serie}
                        </h3>
                        <Button variant="gold" onClick={() => cambiarProyeccion(true)}>
                            Modo Proyección TV
                        </Button>
                    </div>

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
                        <div className="flex items-center justify-center gap-4 mb-4">
                            <div className="w-20 h-20 rounded-full bg-gold flex items-center justify-center">
                                <span className="text-3xl font-bold text-black tabular-nums">
                                    {estado.bolillaActual !== null
                                        ? estado.bolillaActual.toString().padStart(2, '0')
                                        : '--'}
                                </span>
                            </div>
                        </div>

                        {/* Controles */}
                        <div className="flex flex-col md:flex-row gap-3">
                            {!estado.estaEnCurso ? (
                                <Button variant="primary" onClick={iniciarSorteo}>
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
                                    <Button variant="outline" onClick={detenerSorteo}>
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

                        {aviso && (
                            <p className="mt-3 rounded-lg bg-blue-50 dark:bg-blue-900/30 px-3 py-2 text-sm text-blue-700 dark:text-blue-300">
                                {aviso}
                            </p>
                        )}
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
