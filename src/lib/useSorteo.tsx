/** Hook de Sorteo con persistencia Supabase + localStorage - FASE 8 */
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { GanadorBD } from '../types';

const STORAGE_KEY = 'bingo-sorteo-en-vivo';

// Tipo de estado del sorteo
export interface SorteoEstado {
    bolillas: number[];
    bolillaActual: number | null;
    estaEnCurso: boolean;
    ganadores: GanadorBD[];
}

// Helper db
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

// Cargar desde localStorage
function cargarDesdeStorage(): SorteoEstado | null {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    } catch {
        return null;
    }
}

// Guardar en localStorage
function guardarEnStorage(estado: SorteoEstado) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

interface UseSorteoProps {
    eventoId: string | null;
}

export function useSorteo({ eventoId }: UseSorteoProps) {
    const [estado, setEstado] = useState<SorteoEstado>({
        bolillas: [],
        bolillaActual: null,
        estaEnCurso: false,
        ganadores: []
    });
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Cargar estado desde localStorage y Supabase al montar
    useEffect(() => {
        const cargarEstado = async () => {
            if (!eventoId) {
                setCargando(false);
                return;
            }

            setCargando(true);
            try {
                // Primero cargar desde localStorage (respaldo)
                const estadoLocal = cargarDesdeStorage();
                
                // Luego cargar desde Supabase
                const { data: bolillasData, error: bolillasError } = await db('sorteo_bolillas')
                    .select('*')
                    .eq('evento_id', eventoId)
                    .order('orden_salida', { ascending: true });

                if (!bolillasError && bolillasData) {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const bolillasOrder = bolillasData.map((b: any) => b.bolilla);
                    const bolillaActual = bolillasData.length > 0 
                        ? bolillasData[bolillasData.length - 1].bolilla 
                        : null;
                    
                    // Cargar ganadores
                    const { data: ganadoresData } = await db('ganadores')
                        .select('*')
                        .eq('evento_id', eventoId);
                    
                    setEstado({
                        bolillas: bolillasOrder,
                        bolillaActual,
                        estaEnCurso: true,
                        ganadores: ganadoresData || []
                    });
                    
                    // Sincronizar con localStorage
                    guardarEnStorage({
                        bolillas: bolillasOrder,
                        bolillaActual,
                        estaEnCurso: true,
                        ganadores: ganadoresData || []
                    });
                } else if (estadoLocal) {
                    // Fallback a localStorage si no hay datos en Supabase
                    setEstado(estadoLocal);
                }
            } catch (e) {
                console.error('Error cargando estado sorteo:', e);
                setError('Error al cargar el estado del sorteo');
            } finally {
                setCargando(false);
            }
        };

        cargarEstado();
    }, [eventoId]);

    // Guardar en localStorage y limpiar en cada cambio
    useEffect(() => {
        guardarEnStorage(estado);
    }, [estado]);

    // Generar bolilla aleatoria sin repetir
    const generarBolilla = useCallback(() => {
        let bolilla = 0;
        let intentos = 0;
        while (estado.bolillas.includes(bolilla) && intentos < 100) {
            bolilla = Math.floor(Math.random() * 90) + 1;
            intentos++;
        }
        return bolilla;
    }, [estado.bolillas]);

    // Sortear nueva bolilla
    const sortear = useCallback(async () => {
        if (!eventoId || !estado.estaEnCurso) return null;
        
        const nuevaBolilla = generarBolilla();
        const nuevoOrden = estado.bolillas.length + 1;
        
        try {
            // Guardar en Supabase
            const { error: insertError } = await db('sorteo_bolillas').insert({
                evento_id: eventoId,
                bolilla: nuevaBolilla,
                orden_salida: nuevoOrden,
                timestamp: new Date().toISOString()
            });

            if (insertError) {
                console.error('Error guardando bolilla:', insertError);
                return null;
            }

            // Actualizar estado local
            const nuevoEstado: SorteoEstado = {
                ...estado,
                bolillas: [...estado.bolillas, nuevaBolilla],
                bolillaActual: nuevaBolilla
            };
            
            setEstado(nuevoEstado);
            
            // Cruzar contra cartones para detectar ganadores
            await cruzarGanadores(nuevoEstado.bolillas, eventoId);
            
            return nuevaBolilla;
        } catch (e) {
            console.error('Error en sorteo:', e);
            return null;
        }
    }, [estado, eventoId, generarBolilla]);

    // Función para cargar cartones del evento (se implementa con useEventos o directamente)
    const cargarCartonesEvento = useCallback(async (id: string) => {
        const { data, error } = await db('cartones')
            .select('*')
            .eq('evento_id', id)
            .eq('activo', true);
        
        if (error) {
            console.error('Error cargando cartones:', error);
            return [];
        }
        
        return data || [];
    }, []);

    // Cruce automático de ganadores
    const cruzarGanadores = useCallback(async (
        bolillasSorteadas: number[],
        eventoId: string
    ) => {
        try {
            const cartones = await cargarCartonesEvento(eventoId);
            const nuevosGanadores: GanadorBD[] = [];
            
            for (const carton of cartones) {
                // Verificar bingo (24 marcas)
                const bolillasCarton = new Set(carton.bolillas || []);
                const coincidencias = bolillasSorteadas.filter(b => bolillasCarton.has(b));
                
                // Bingo: 24 marcas exactas
                if (coincidencias.length === 24) {
                    const ganador: GanadorBD = {
                        id: crypto.randomUUID(),
                        evento_id: eventoId,
                        carton_id: carton.id,
                        numero_carton: carton.numero_carton,
                        tipo_premio: 'bingo',
                        orden_bolilla: bolillasSorteadas.length,
                        timestamp: new Date().toISOString()
                    };
                    nuevosGanadores.push(ganador);
                }
                // Línea: 5 marcas en filas (simplificado)
                else if (coincidencias.length >= 5 && coincidencias.length < 24) {
                    // Verificar si ya existe como línea
                    const existeLinea = estado.ganadores.some(g => 
                        g.carton_id === carton.id && g.tipo_premio === 'linea'
                    );
                    
                    if (!existeLinea) {
                        const ganador: GanadorBD = {
                            id: crypto.randomUUID(),
                            evento_id: eventoId,
                            carton_id: carton.id,
                            numero_carton: carton.numero_carton,
                            tipo_premio: 'linea',
                            orden_bolilla: bolillasSorteadas.length,
                            timestamp: new Date().toISOString()
                        };
                        nuevosGanadores.push(ganador);
                    }
                }
            }
            
            // Guardar nuevos ganadores en Supabase
            if (nuevosGanadores.length > 0) {
                const { error: insertError } = await db('ganadores').insert(nuevosGanadores);
                if (insertError) {
                    console.error('Error guardando ganadores:', insertError);
                    return;
                }
                
                // Actualizar estado
                setEstado(prev => ({
                    ...prev,
                    ganadores: [...prev.ganadores, ...nuevosGanadores]
                }));
            }
        } catch (e) {
            console.error('Error cruzando ganadores:', e);
        }
    }, [estado.ganadores, cargarCartonesEvento]);

    // Iniciar sorteo
    const iniciarSorteo = useCallback(() => {
        if (!eventoId) return;
        
        setEstado({
            bolillas: [],
            bolillaActual: null,
            estaEnCurso: true,
            ganadores: []
        });
        
        localStorage.removeItem(STORAGE_KEY);
    }, [eventoId]);

    // Finalizar sorteo
    const finalizarSorteo = useCallback(() => {
        setEstado(prev => ({ ...prev, estaEnCurso: false }));
    }, []);

    // Reiniciar sorteo
    const reiniciarSorteo = useCallback(async () => {
        if (!eventoId) return;
        
        // Limpiar Supabase
        await db('sorteo_bolillas').delete().eq('evento_id', eventoId);
        await db('ganadores').delete().eq('evento_id', eventoId);
        
        setEstado({
            bolillas: [],
            bolillaActual: null,
            estaEnCurso: false,
            ganadores: []
        });
        
        localStorage.removeItem(STORAGE_KEY);
    }, [eventoId]);

    return {
        estado,
        cargando,
        error,
        sortear,
        iniciarSorteo,
        finalizarSorteo,
        reiniciarSorteo,
        bolillasRestantes: 90 - estado.bolillas.length
    };
}