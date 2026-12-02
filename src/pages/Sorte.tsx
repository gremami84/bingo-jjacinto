/** Página del Sorteo en Vivo con Modo Proyección Smart TV - FASE 6 */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { Button, ClearableInput, Dialog } from '../components/ui';

type SorteoEstado = {
    bolillas: number[];
    bolillaActual: number | null;
    estaEnCurso: boolean;
    ganadores: Array<{ numero_carton: number; tipo_premio: 'linea' | 'bingo'; orden_bolilla: number }>;
};

// Clave para localStorage
const STORAGE_KEY = 'bingo-sorteo-en-vivo';

// Generar bolilla aleatoria sin repetir
function generarBolilla(bolillasSorteadas: number[]): number {
    let bolilla = 0;
    let intentos = 0;
    while (bolillasSorteadas.includes(bolilla) && intentos < 100) {
        bolilla = Math.floor(Math.random() * 90) + 1;
        intentos++;
    }
    return bolilla;
}

// Guardar estado en localStorage
function guardarSorteo(estado: SorteoEstado) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

// Cargar estado desde localStorage
function cargarSorteo(): SorteoEstado | null {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    } catch {
        return null;
    }
}

export function SorteoPage() {
    const { obtenerEventoActivo } = useEventos();
    const eventoActivo = obtenerEventoActivo();
    
    const [estado, setEstado] = React.useState<SorteoEstado>({
        bolillas: [],
        bolillaActual: null,
        estaEnCurso: false,
        ganadores: []
    });
    
    const [modoProyeccion, setModoProyeccion] = React.useState(false);
    const [mostrarReiniciarModal, setMostrarReiniciarModal] = React.useState(false);

    // Cargar estado desde localStorage al montar
    React.useEffect(() => {
        const estadoGuardado = cargarSorteo();
        if (estadoGuardado) {
            setEstado(estadoGuardado);
        }
    }, []);

    // Guardar estado cada vez que cambie
    React.useEffect(() => {
        guardarSorteo(estado);
    }, [estado]);

    // Número de bolillas restantes
    const bolillasRestantes = 90 - estado.bolillas.length;

    const handleIniciarSorteo = () => {
        if (!eventoActivo) return;
        
        setEstado({
            bolillas: [],
            bolillaActual: null,
            estaEnCurso: true,
            ganadores: []
        });
    };

    const handleSortear = () => {
        if (!estado.estaEnCurso) return;
        
        const nuevaBolilla = generarBolilla(estado.bolillas);
        const nuevoEstado: SorteoEstado = {
            ...estado,
            bolillas: [...estado.bolillas, nuevaBolilla],
            bolillaActual: nuevaBolilla,
            ganadores: estado.ganadores // Se actualizará con detección línea/bingo
        };
        setEstado(nuevoEstado);
    };

    const handleFinalizarSorteo = () => {
        setEstado(prev => ({ ...prev, estaEnCurso: false }));
    };

    const handleReiniciarSorteo = () => {
        setMostrarReiniciarModal(false);
        setEstado({
            bolillas: [],
            bolillaActual: null,
            estaEnCurso: false,
            ganadores: []
        });
        localStorage.removeItem(STORAGE_KEY);
    };

    // Toggle modo proyección
    const toggleModoProyeccion = () => {
        setModoProyeccion(prev => !prev);
    };

    // Botón X para resetear bolilla actual
    const handleResetearBolillaActual = () => {
        setEstado(prev => ({ ...prev, bolillaActual: null }));
    };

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
                                    className={`w-6 h-10 flex items-center justify-center text-sm font-bold rounded transition-all
                                        ${estado.bolillas.includes(num)
                                            ? 'bg-yellow-400 text-black'
                                            : 'bg-white/20 text-white hover:bg-white/30'
                                        }`}
                                >
                                    {num.toString().padStart(2, '0')}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Botones de control */}
                    <div className="flex gap-4">
                        <Button 
                            variant={estado.estaEnCurso ? 'destructive' : 'primary'} 
                            onClick={estado.estaEnCurso ? handleFinalizarSorteo : handleSortear}
                            className="text-xl px-6 py-3"
                        >
                            {estado.estaEnCurso ? 'Finalizar' : 'Sortear'}
                        </Button>
                        <Button 
                            variant="secondary"
                            onClick={handleResetearBolillaActual}
                            className="text-xl px-6 py-3"
                        >
                            Reiniciar Bolilla
                        </Button>
                        <Button 
                            variant="outline"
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
                    {/* Estado del sorteo */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                                Estado del Sorteo
                            </h3>
                            <Button 
                                variant="gold" 
                                onClick={toggleModoProyeccion}
                            >
                                Modo Proyección TV
                            </Button>
                        </div>
                        
                        <div className="grid md:grid-cols-3 gap-4 mb-4">
                            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 text-center">
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Bolillas sorteadas</p>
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
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Estado</p>
                                <p className={`text-lg font-semibold ${
                                    estado.estaEnCurso 
                                        ? 'text-green-600 dark:text-green-400'
                                        : 'text-slate-600 dark:text-slate-300'
                                }`}>
                                    {estado.estaEnCurso ? 'En curso' : 'Detenido'}
                                </p>
                            </div>
                        </div>

                        {/* Bolilla actual con botón X */}
                        <div className="flex items-center gap-4 mb-4">
                            <div className="bg-yellow-100 dark:bg-yellow-900/30 rounded-full w-20 h-20 flex items-center justify-center">
                                <span className="text-3xl font-bold text-yellow-800 dark:text-yellow-200">
                                    {estado.bolillaActual 
                                        ? estado.bolillaActual.toString().padStart(2, '0') 
                                        : '--'
                                    }
                                </span>
                            </div>
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={handleResetearBolillaActual}
                                disabled={!estado.bolillaActual}
                            >
                                X Limpiar
                            </Button>
                        </div>

                        {/* Controles */}
                        <div className="flex gap-2">
                            {!estado.estaEnCurso ? (
                                <Button 
                                    variant="primary" 
                                    onClick={handleIniciarSorteo}
                                >
                                    Iniciar Sorteo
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
                                    <ClearableInput
                                        type="number"
                                        min={1}
                                        max={90}
                                        placeholder="Bolilla manual (1-90)"
                                        value={estado.bolillaActual?.toString() || ''}
                                        onChange={(e) => {
                                            const num = parseInt(e.target.value, 10);
                                            if (!isNaN(num) && num >= 1 && num <= 90 && !estado.bolillas.includes(num)) {
                                                setEstado(prev => ({
                                                    ...prev,
                                                    bolillas: [...prev.bolillas, num],
                                                    bolillaActual: num
                                                }));
                                            }
                                        }}
                                        onClear={() => handleResetearBolillaActual()}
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

                    {/* Modal reiniciar */}
                    <Dialog
                        open={mostrarReiniciarModal}
                        onOpenChange={setMostrarReiniciarModal}
                        title="Reiniciar Sorteo"
                        description="¿Estás seguro? Se perderán todos los números sorteados."
                    >
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setMostrarReiniciarModal(false)}>
                                Cancelar
                            </Button>
                            <Button variant="destructive" onClick={handleReiniciarSorteo}>
                                ¡Sí, reiniciar!
                            </Button>
                        </div>
                    </Dialog>
                </div>
            )}
        </div>
    );
}

// Exportar también como default para compatibilidad
export default SorteoPage;