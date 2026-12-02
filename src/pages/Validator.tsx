/** Página del Validador de Cartones - FASE 4 */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { useCartones } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { Button, ClearableInput, Dialog } from '../components/ui';
import { CartonPreview } from '../components/CartonPreview';
import { tieneLinea, tieneBingo, obtenerFaltantes } from '../lib/math/validator';
import type { EstadoCarton, MatrizCarton, NumeroBingo } from '../types';

// Helper para parsear QR
function parseQRData(dataUrl: string): { numero: number; hash: string } | null {
    try {
        // Extraer el JSON del data URL
        const json = atob(dataUrl.split(',')[1]);
        return JSON.parse(json);
    } catch {
        return null;
    }
}

// Helper para convertir matriz mutable a readonly
function aMatrizCarton(matriz: (number | null)[][]): MatrizCarton {
    return [
        Object.freeze(matriz[0] as ReadonlyArray<number | null>) as [CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo],
        Object.freeze(matriz[1] as ReadonlyArray<number | null>) as [CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo],
        Object.freeze(matriz[2] as ReadonlyArray<number | null>) as [CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo, CeldaBingo],
    ] as MatrizCarton;
}

// Import CeldaBingo type
type CeldaBingo = number | null;

export function ValidatorPage() {
    const { obtenerEventoActivo } = useEventos();
    const { cartones, cargando, error, refrescar } = useCartones();
    const { eventoActivo } = useEventoActivo();
    
    const [busquedaTipo, setBusquedaTipo] = React.useState<'numero' | 'qr'>('numero');
    const [valorBusqueda, setValorBusqueda] = React.useState('');
    const [cartonEncontrado, setCartonEncontrado] = React.useState<EstadoCarton | null>(null);
    const [matrizCarton, setMatrizCarton] = React.useState<MatrizCarton | null>(null);
    const [serieCarton, setSerieCarton] = React.useState('');
    
    // Estado del sorteo
    const [bolillasSorteadas, setBolillasSorteadas] = React.useState<NumeroBingo[]>([]);
    const [nuevaBolilla, setNuevaBolilla] = React.useState('');
    
    // Modal agregar ganador
    const [mostrarGanadorModal, setMostrarGanadorModal] = React.useState(false);
    const [tipoPremio, setTipoPremio] = React.useState<'linea' | 'bingo' | null>(null);

    const evento = obtenerEventoActivo();

    // Buscar cartón por número o QR
    const buscarCarton = React.useCallback(() => {
        if (!eventoActivo) return;
        
        if (busquedaTipo === 'numero') {
            const num = parseInt(valorBusqueda, 10);
            const carton = cartones.find(c => c.numero_carton === num);
            if (carton) {
                const matriz = JSON.parse(carton.matriz) as number[][];
                const m = aMatrizCarton(matriz);
                const faltantes = obtenerFaltantes(m, bolillasSorteadas);
                const linea = tieneLinea(m, bolillasSorteadas);
                const bingo = tieneBingo(m, bolillasSorteadas);
                const aciertos = matriz.flat().filter(n => n !== null && bolillasSorteadas.includes(n)).length;
                
                setCartonEncontrado({
                    numero_carton: carton.numero_carton,
                    aciertos,
                    faltantes_bingo: faltantes.bingo,
                    linea,
                    bingo,
                });
                setMatrizCarton(m);
                setSerieCarton(eventoActivo.serie);
            } else {
                setCartonEncontrado(null);
                setMatrizCarton(null);
            }
        } else {
            // Búsqueda por QR
            // En una app móvil, aquí leeríamos el QR
            // Por ahora, simulamos con un input
            const parsed = parseQRData(valorBusqueda);
            if (parsed) {
                const carton = cartones.find(c => c.numero_carton === parsed.numero && c.matriz_hash === parsed.hash);
                if (carton) {
                    const matriz = JSON.parse(carton.matriz) as number[][];
                    const m = aMatrizCarton(matriz);
                    const faltantes = obtenerFaltantes(m, bolillasSorteadas);
                    const linea = tieneLinea(m, bolillasSorteadas);
                    const bingo = tieneBingo(m, bolillasSorteadas);
                    const aciertos = matriz.flat().filter(n => n !== null && bolillasSorteadas.includes(n)).length;
                    
                    setCartonEncontrado({
                        numero_carton: carton.numero_carton,
                        aciertos,
                        faltantes_bingo: faltantes.bingo,
                        linea,
                        bingo,
                    });
                    setMatrizCarton(m);
                    setSerieCarton(eventoActivo.serie);
                }
            }
        }
    }, [valorBusqueda, busquedaTipo, cartones, bolillasSorteadas, eventoActivo]);

    const handleAgregarBolilla = () => {
        const num = parseInt(nuevaBolilla, 10);
        if (!isNaN(num) && num >= 1 && num <= 90 && !bolillasSorteadas.includes(num)) {
            setBolillasSorteadas(prev => [...prev.sort((a, b) => a - b), num]);
            setNuevaBolilla('');
        }
    };

    const handleMarcarGanador = async () => {
        if (!eventoActivo || !cartonEncontrado || !tipoPremio) return;
        
        // En una implementación real, guardaríamos en Supabase
        // El componente usaría useGanadores o similar
        console.log('Marcar ganador:', tipoPremio);
        
        setMostrarGanadorModal(false);
        setTipoPremio(null);
    };

    const handleResetearSorteo = () => {
        if (window.confirm('¿Estás seguro de reiniciar el sorteo? Se perderán todos los números sorteados.')) {
            setBolillasSorteadas([]);
        }
    };

    const handleBuscar = () => {
        buscarCarton();
    };

    React.useEffect(() => {
        if (eventoActivo?.id && !evento) {
            refrescar(eventoActivo.id);
        }
    }, [eventoActivo]);

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Validador de Cartones</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Validador de Cartones
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Crea un evento activo primero para validar cartones.
                    </p>
                    <Button variant="primary" onClick={() => window.location.href = '/eventos'}>
                        Crear Evento
                    </Button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Búsqueda de cartón */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Buscar Cartón
                        </h3>
                        <div className="flex gap-2 mb-4">
                            <button
                                onClick={() => setBusquedaTipo('numero')}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                                    ${busquedaTipo === 'numero' 
                                        ? 'bg-primary text-white' 
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
                                    }`}
                            >
                                Por número
                            </button>
                            <button
                                onClick={() => setBusquedaTipo('qr')}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                                    ${busquedaTipo === 'qr' 
                                        ? 'bg-primary text-white' 
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
                                    }`}
                            >
                                Por QR
                            </button>
                        </div>
                        <div className="flex gap-2">
                            <ClearableInput
                                type="number"
                                placeholder={busquedaTipo === 'numero' ? "Número de cartón (1-90000)" : "Pega el código QR aquí"}
                                value={valorBusqueda}
                                onChange={e => setValorBusqueda(e.target.value)}
                                onClear={() => setValorBusqueda('')}
                                className="flex-1"
                            />
                            <Button variant="primary" onClick={handleBuscar}>
                                Buscar
                            </Button>
                        </div>
                    </div>

                    {/* Estado del sorteo */}
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                                Sorteo en Curso
                            </h3>
                            <Button variant="outline" size="sm" onClick={handleResetearSorteo}>
                                Reiniciar
                            </Button>
                        </div>
                        
                        <div className="flex gap-2 mb-4">
                            <ClearableInput
                                type="number"
                                min={1}
                                max={90}
                                placeholder="Número (1-90)"
                                value={nuevaBolilla}
                                onChange={e => setNuevaBolilla(e.target.value)}
                                onClear={() => setNuevaBolilla('')}
                            />
                            <Button variant="primary" onClick={handleAgregarBolilla} disabled={bolillasSorteadas.length >= 90}>
                                Agregar
                            </Button>
                        </div>
                        
                        <div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                                Bolillas sorteadas ({bolillasSorteadas.length}/90)
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {bolillasSorteadas.map(num => (
                                    <span
                                        key={num}
                                        className="bg-primary text-white px-3 py-1 rounded-full text-sm font-medium"
                                    >
                                        {num.toString().padStart(2, '0')}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Resultado de validación */}
                    {cartonEncontrado && matrizCarton && (
                        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                            <h3 className="font-semibold mb-4 text-slate-900 dark:text-slate-100">
                                Resultado del Validación
                            </h3>
                            
                            <div className="grid md:grid-cols-2 gap-6">
                                {/* Cartón visual */}
                                <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                    <CartonPreview
                                        numero={cartonEncontrado.numero_carton}
                                        matriz={matrizCarton}
                                        qrCode={`data:image/png;base64,${btoa(JSON.stringify({numero: cartonEncontrado.numero_carton, serie: serieCarton}))}`}
                                        serie={serieCarton}
                                    />
                                </div>

                                {/* Estadísticas */}
                                <div className="space-y-4">
                                    <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Acertados</p>
                                        <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                            {cartonEncontrado.aciertos}
                                        </p>
                                    </div>
                                    
                                    <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4">
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Faltantes para Bingo</p>
                                        <p className="font-mono text-lg text-slate-800 dark:text-slate-200">
                                            [{cartonEncontrado.faltantes_bingo.join(', ')}]
                                        </p>
                                    </div>

                                    {cartonEncontrado.linea !== null && (
                                        <div className="bg-green-50 dark:bg-green-900/30 rounded-lg p-4 border border-green-200 dark:border-green-800">
                                            <p className="text-sm text-green-600 dark:text-green-400 mb-1">¡Línea detectada!</p>
                                            <p className="font-semibold text-green-800 dark:text-green-200">
                                                Fila {cartonEncontrado.linea + 1} completa
                                            </p>
                                        </div>
                                    )}

                                    {cartonEncontrado.bingo && (
                                        <div className="bg-yellow-50 dark:bg-yellow-900/30 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
                                            <p className="text-sm text-yellow-600 dark:text-yellow-400 mb-1">¡BINGO!</p>
                                            <p className="font-semibold text-yellow-800 dark:text-yellow-200">
                                                Cartón ganador
                                            </p>
                                        </div>
                                    )}

                                    <Button 
                                        variant="gold" 
                                        onClick={() => {
                                            if (cartonEncontrado.bingo || cartonEncontrado.linea !== null) {
                                                setTipoPremio(cartonEncontrado.bingo ? 'bingo' : 'linea');
                                                setMostrarGanadorModal(true);
                                            }
                                        }}
                                        disabled={!cartonEncontrado.bingo && cartonEncontrado.linea === null}
                                    >
                                        Marcar Ganador
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                            {error}
                        </div>
                    )}
                </div>
            )}

            {/* Modal ganador */}
            <Dialog
                open={mostrarGanadorModal}
                onOpenChange={setMostrarGanadorModal}
                title="Confirmar Ganador"
                description={tipoPremio ? `Registrar como ganador: ${tipoPremio === 'bingo' ? 'BINGO' : 'LINEA'}` : ''}
            >
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setMostrarGanadorModal(false)}>
                        Cancelar
                    </Button>
                    <Button 
                        variant={tipoPremio === 'bingo' ? 'destructive' : 'primary'} 
                        onClick={handleMarcarGanador}
                    >
                        Confirmar
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}