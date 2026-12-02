/** Página del Sorteo en Vivo con Modo Proyección Smart TV - FASE 8 con persistencia Supabase */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { useSorteo } from '../lib/useSorteo';
import { Button, ClearableInput, Dialog } from '../components/ui';

export function SorteoPage() {
    const { obtenerEventoActivo } = useEventos();
    const eventoActivo = obtenerEventoActivo();
    
    const [modoProyeccion, setModoProyeccion] = React.useState(false);

    // Usar el hook de sorteo con persistencia
    const {
        estado,
        cargando,
        sortear,
        iniciarSorteo,
        reiniciarSorteo,
        bolillasRestantes
    } = useSorteo({
        eventoId: eventoActivo?.id || null
    });

    // Manejar sorteo manual con bolilla ingresada
    const [bolillaManual, setBolillaManual] = React.useState('');
    const [mostrarReiniciarModal, setMostrarReiniciarModal] = React.useState(false);

    const handleSortear = async () => {
        if (!eventoActivo) return;
        
        if (bolillaManual) {
            // Sorteo manual
            const num = parseInt(bolillaManual, 10);
            if (num >= 1 && num <= 90 && !estado.bolillas.includes(num)) {
                await sortear();
                setBolillaManual('');
            }
        } else {
            // Sorteo aleatorio
            await sortear();
        }
    };

    // Toggle modo proyección
    const toggleModoProyeccion = () => {
        setModoProyeccion(prev => !prev);
    };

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

    if (modoProyeccion) {
        // Vista de proyección - pantalla completa
        return (
            <div className="fixed inset-0 z-50 bg-black text-white">
                <div className="flex flex-col items-center justify-center h-full p-6">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <h1 className="text-4xl font-bold text-white mb-2">
                            {eventoActivo?.nombre_evento || 'BINGO'}
                        </h1>
                        <p className="text-xl text-yellow-400">
                            Serie: {eventoActivo?.serie || '---'}
                        </p>
                    </div>

                    {/* Bolilla actual - Muy grande */}
                    <div className="mb-12">
                        <div className="w-48 h-48 bg-yellow-500 rounded-full flex items-center justify-center shadow-2xl">
                            {estado.bolillaActual ? (
                                <span className="text-6xl font-bold text-black">
                                    {estado.bolillaActual.toString().padStart(2, '0')}
                                </span>
                            ) : (
                                <span className="text-4xl font-bold text-gray-400">---</span>
                            )}
                        </div>
                        <p className="text-center mt-4 text-xl text-yellow-300">
                            BOLILLA ACTUAL
                        </p>
                    </div>

                    {/* Flashboard 1-90 */}
                    <div className="w-full max-w-4xl bg-white/10 rounded-xl p-4 mb-8">
                        <h2 className="text-2xl font-bold text-center mb-4 text-white">
                            FLAPPEDOR 1-90
                        </h2>
                        <div className="grid grid-cols-15 gap-1">
                            {Array.from({ length: 90 }, (_, i) => i + 1).map(num => (
                                <div
                                    key={num}
                                    className={`w-6 h-10 flex items-center justify-center text-sm font-medium rounded transition-all
                                        ${estado.bolillas.includes(num)
                                            ? 'bg-yellow-400 text-black font-bold'
                                            : 'bg-white/20 text-white hover:bg-white/30'
                                        }`}
                                >
                                    {num.toString().padStart(2, '0')}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Contadores */}
                    <div className="w-full max-w-4xl grid md:grid-cols-3 gap-4 mb-8">
                        <div className="bg-yellow-500/20 rounded-lg p-4 text-center">
                            <p className="text-sm text-yellow-300 mb-1">Sorteadas</p>
                            <p className="text-3xl font-bold text-white">{estado.bolillas.length}</p>
                        </div>
                        <div className="bg-blue-500/20 rounded-lg p-4 text-center">
                            <p className="text-sm text-blue-300 mb-1">Restantes</p>
                            <p className="text-3xl font-bold text-white">{bolillasRestantes}</p>
                        </div>
                        <div className="bg-green-500/20 rounded-lg p-4 text-center">
                            <p className="text-sm text-green-300 mb-1">Ganadores</p>
                            <p className="text-3xl font-bold text-white">
                                {estado.ganadores.filter(g => g.tipo_premio === 'bingo').length}
                            </p>
                        </div>
                    </div>

                    {/* Botones de control */}
                    <div className="flex gap-4">
                        {!estado.estaEnCurso ? (
                            <Button 
                                variant="primary" 
                                onClick={iniciarSorteo}
                                className="text-xl px-6 py-3"
                            >
                                Iniciar Sorteo
                            </Button>
                        ) : (
                            <>
                                <Button 
                                    variant="gold" 
                                    onClick={handleSortear}
                                    disabled={bolillasRestantes <= 0 || estado.bolillas.length === 0}
                                    className="text-xl px-6 py-3"
                                >
                                    Sortear
                                </Button>
                                <ClearableInput
                                    type="number"
                                    min={1}
                                    max={90}
                                    placeholder="Bolilla manual (1-90)"
                                    value={bolillaManual}
                                    onChange={e => setBolillaManual(e.target.value)}
                                    onClear={() => setBolillaManual('')}
                                />
                            </>
                        )}
                        <Button 
                            variant="destructive"
                            onClick={toggleModoProyeccion}
                            className="text-xl px-6 py-3"
                        >
                            Salir Proyección
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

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
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {eventoActivo.nombre_evento} - Serie: {eventoActivo.serie}
                        </h3>
                        <Button 
                            variant="gold" 
                            onClick={toggleModoProyeccion}
                        >
                            Modo Proyección TV
                        </Button>
                    </div>

                    {/* Estado del sorteo */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Sorteadas</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                    {estado.bolillas.length}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Restantes</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                    {bolillasRestantes}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Ganadores</p>
                                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                    {estado.ganadores.length}
                                </p>
                            </div>
                        </div>

                        {/* Estado */}
                        <div className="text-center mb-4">
                            <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                                estado.estaEnCurso 
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                    : 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-300'
                            }`}>
                                {estado.estaEnCurso ? 'EN CURSO' : 'DETENIDO'}
                            </span>
                        </div>

                        {/* Controles */}
                        <div className="flex flex-col md:flex-row gap-3">
                            {!estado.estaEnCurso ? (
                                <Button 
                                    variant="primary" 
                                    onClick={iniciarSorteo}
                                >
                                    Iniciar Sorteo
                                </Button>
                            ) : (
                                <>
                                    <Button 
                                        variant="gold" 
                                        onClick={handleSortear}
                                        disabled={bolillasRestantes <= 0 || estado.bolillas.length === 0}
                                    >
                                        Sortear
                                    </Button>
                                    <ClearableInput
                                        type="number"
                                        min={1}
                                        max={90}
                                        placeholder="Bolilla manual (1-90)"
                                        value={bolillaManual}
                                        onChange={e => setBolillaManual(e.target.value)}
                                        onClear={() => setBolillaManual('')}
                                    />
                                </>
                            )}
                            <Button 
                                variant="outline"
                                onClick={() => setMostrarReiniciarModal(true)}
                            >
                                Reiniciar
                            </Button>
                        </div>
                    </div>

                    {/* Lista de bolillas sorteadas */}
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
                                {estado.bolillas.map(b => (
                                    <span
                                        key={b}
                                        className="bg-primary text-white px-3 py-1 rounded-full text-sm font-medium"
                                    >
                                        {b.toString().padStart(2, '0')}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Ganadores detectados */}
                    {estado.ganadores.length > 0 && (
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Ganadores Detectados
                        </h3>
                        <div className="space-y-3">
                            {estado.ganadores.map(g => (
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
                                                Cartón #{g.numero_carton} - Orden: {g.orden_bolilla}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    )}

                    {/* Modal reiniciar */}
                    <Dialog
                        open={mostrarReiniciarModal}
                        onOpenChange={setMostrarReiniciarModal}
                        title="Reiniciar Sorteo"
                        description="¿Estás seguro? Se perderán todos los números sorteados y los ganadores registrados."
                    >
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setMostrarReiniciarModal(false)}>
                                Cancelar
                            </Button>
                            <Button variant="destructive" onClick={reiniciarSorteo}>
                                ¡Sí, reiniciar!
                            </Button>
                        </div>
                    </Dialog>
                </div>
            )}
        </div>
    );
}

export default SorteoPage;