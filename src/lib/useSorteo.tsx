/**
 * Sorteo en vivo.
 *
 * - Fuente de verdad: tablas `sorteo_bolillas` y `ganadores` (RLS por organizador).
 * - Persistencia local: solo el flag "en curso" (el historial NO se puede borrar
 *   porque las políticas RLS no permiten DELETE sobre esas tablas).
 * - Detección de premios: motor matemático de `src/lib/math/validator`
 *   (línea = 5 números de una fila horizontal; bingo = los 15 del cartón).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { parseMatrizCarton } from './cartones';
import { evaluarCartonesContraSorteo } from './math/validator';
import type { GanadorBD, MatrizCarton, NumeroBingo, TipoPremio } from '../types';

const STORAGE_KEY = 'bingo-sorteo-en-vivo';
const TOTAL_BOLILLAS = 90;

// ---------------------------------------------
// Tipos
// ---------------------------------------------

/** Ganador listo para mostrar: resuelve `numero_carton` desde `cartones`. */
export interface GanadorVista extends GanadorBD {
    numero_carton: number | null;
}

export interface SorteoEstado {
    bolillas: NumeroBingo[];
    bolillaActual: NumeroBingo | null;
    estaEnCurso: boolean;
    ganadores: GanadorVista[];
}

interface UseSorteoProps {
    eventoId: string | null;
}

interface BolillaRow {
    numero_bolilla: number;
    orden_salida: number;
}

interface CartonRow {
    id: string;
    numero_carton: number;
    matriz: unknown;
}

interface GanadorRow {
    id: string;
    evento_id: string;
    carton_id: string;
    tipo_premio: TipoPremio;
    orden_bolilla: number;
    timestamp: string;
}

interface CacheSorteo {
    eventoId: string;
    estaEnCurso: boolean;
}

interface NuevoGanador {
    carton_id: string;
    tipo_premio: TipoPremio;
    orden_bolilla: number;
}

// ---------------------------------------------
// Helpers
// ---------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

const ESTADO_VACIO: SorteoEstado = {
    bolillas: [],
    bolillaActual: null,
    estaEnCurso: false,
    ganadores: [],
};

function leerCache(eventoId: string): boolean | null {
    try {
        const crudo = localStorage.getItem(STORAGE_KEY);
        if (!crudo) return null;
        const cache = JSON.parse(crudo) as CacheSorteo;
        return cache.eventoId === eventoId ? cache.estaEnCurso : null;
    } catch {
        return null;
    }
}

function escribirCache(eventoId: string, estaEnCurso: boolean): void {
    try {
        const cache: CacheSorteo = { eventoId, estaEnCurso };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch {
        // localStorage puede fallar (modo privado / cuota); no es crítico.
    }
}

/** Elige una bolilla al azar entre las que todavía no salieron. */
function elegirBolilla(sorteadas: readonly NumeroBingo[]): NumeroBingo | null {
    const salidas = new Set(sorteadas);
    const libres: NumeroBingo[] = [];
    for (let n = 1; n <= TOTAL_BOLILLAS; n += 1) {
        if (!salidas.has(n)) libres.push(n);
    }
    if (libres.length === 0) return null;
    return libres[Math.floor(Math.random() * libres.length)];
}

/** Traduce el error de Supabase a un mensaje accionable. */
function mensajeDeError(error: { code?: string; message?: string } | null): string {
    if (!error) return 'Error desconocido';
    if (error.code === '23505') {
        return 'Esa bolilla ya estaba registrada para este evento. Se recargó el estado.';
    }
    if (error.code === '42501' || error.message?.includes('row-level security')) {
        return 'RLS rechazó la operación: el evento no pertenece a tu usuario.';
    }
    return error.message ?? 'No se pudo guardar la bolilla.';
}

// ---------------------------------------------
// Hook
// ---------------------------------------------

export function useSorteo({ eventoId }: UseSorteoProps) {
    const [estado, setEstado] = useState<SorteoEstado>(ESTADO_VACIO);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Próximo `orden_salida` libre (evita chocar con unique_evento_orden).
    const proximoOrdenRef = useRef(1);
    // Evita dobles extracciones por doble click.
    const sorteandoRef = useRef(false);

    // --- Lecturas ---

    const cargarBolillas = useCallback(async (id: string): Promise<BolillaRow[]> => {
        const { data, error: err } = await db('sorteo_bolillas')
            .select('numero_bolilla, orden_salida')
            .eq('evento_id', id)
            .order('orden_salida', { ascending: true });

        if (err) {
            console.error('Error cargando bolillas:', err);
            return [];
        }
        return (data ?? []) as BolillaRow[];
    }, []);

    const cargarCartones = useCallback(async (id: string): Promise<CartonRow[]> => {
        // Sin filtro `activo`: esa columna no existe en el esquema.
        const { data, error: err } = await db('cartones')
            .select('id, numero_carton, matriz')
            .eq('evento_id', id)
            .order('numero_carton', { ascending: true });

        if (err) {
            console.error('Error cargando cartones:', err);
            return [];
        }
        return (data ?? []) as CartonRow[];
    }, []);

    const cargarGanadores = useCallback(
        async (id: string, cartones: CartonRow[]): Promise<GanadorVista[]> => {
            const { data, error: err } = await db('ganadores')
                .select('*')
                .eq('evento_id', id)
                .order('orden_bolilla', { ascending: true });

            if (err) {
                console.error('Error cargando ganadores:', err);
                return [];
            }

            const numeroPorCarton = new Map(cartones.map((c) => [c.id, c.numero_carton]));
            return ((data ?? []) as GanadorRow[]).map((g) => ({
                ...g,
                numero_carton: numeroPorCarton.get(g.carton_id) ?? null,
            }));
        },
        []
    );

    // --- Recarga completa (DB -> estado) ---

    const recargar = useCallback(async (): Promise<void> => {
        if (!eventoId) {
            setEstado(ESTADO_VACIO);
            proximoOrdenRef.current = 1;
            return;
        }

        const [bolillasRows, cartonesRows] = await Promise.all([
            cargarBolillas(eventoId),
            cargarCartones(eventoId),
        ]);

        const ganadores = await cargarGanadores(eventoId, cartonesRows);

        const bolillas = bolillasRows.map((b) => b.numero_bolilla);
        const ultimoOrden = bolillasRows.reduce(
            (maximo, b) => Math.max(maximo, b.orden_salida),
            0
        );
        proximoOrdenRef.current = ultimoOrden + 1;

        // El flag local manda: permite "detener" sin borrar el historial.
        const cache = leerCache(eventoId);
        const estaEnCurso = cache ?? bolillas.length > 0;

        setEstado({
            bolillas,
            bolillaActual: bolillas.length > 0 ? bolillas[bolillas.length - 1] : null,
            estaEnCurso,
            ganadores,
        });
    }, [eventoId, cargarBolillas, cargarCartones, cargarGanadores]);

    useEffect(() => {
        let cancelado = false;

        const iniciar = async () => {
            setCargando(true);
            setError(null);
            try {
                await recargar();
            } catch (e) {
                console.error('Error cargando estado del sorteo:', e);
                if (!cancelado) setError('No se pudo cargar el estado del sorteo.');
            } finally {
                if (!cancelado) setCargando(false);
            }
        };

        iniciar();

        return () => {
            cancelado = true;
        };
    }, [recargar]);

    // --- Sincronización en vivo (otras pestañas / otros operadores) ---

    /** Recarga solo los ganadores (los inserta otro dispositivo o el validador). */
    const refrescarGanadores = useCallback(async (): Promise<void> => {
        if (!eventoId) return;
        const filas = await cargarCartones(eventoId);
        const ganadores = await cargarGanadores(eventoId, filas);
        setEstado((prev) => ({ ...prev, ganadores }));
    }, [eventoId, cargarCartones, cargarGanadores]);

    /**
     * Aplica una bolilla sorteada en otro dispositivo.
     * - Deduplica por número (el eco del propio INSERT también llega).
     * - Nunca retrocede `proximoOrdenRef` (protege `unique_evento_orden`).
     * - No toca `estaEnCurso`: es una intención por dispositivo.
     */
    const aplicarBolillaRemota = useCallback((numero: NumeroBingo, orden: number): void => {
        proximoOrdenRef.current = Math.max(proximoOrdenRef.current, orden + 1);

        setEstado((prev) => {
            if (prev.bolillas.includes(numero)) return prev;
            return {
                ...prev,
                bolillas: [...prev.bolillas, numero],
                bolillaActual: numero,
            };
        });
    }, []);

    useEffect(() => {
        if (!eventoId) return;

        const canal = supabase
            .channel(`sorteo-vivo-${eventoId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'sorteo_bolillas',
                    filter: `evento_id=eq.${eventoId}`,
                },
                (payload) => {
                    const fila = payload.new as { numero_bolilla: number; orden_salida: number };
                    aplicarBolillaRemota(fila.numero_bolilla, fila.orden_salida);
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'ganadores',
                    filter: `evento_id=eq.${eventoId}`,
                },
                () => {
                    void refrescarGanadores();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(canal);
        };
    }, [eventoId, aplicarBolillaRemota, refrescarGanadores]);

    // --- Cruce de premios con el motor matemático ---

    const registrarGanadores = useCallback(
        async (bolillas: readonly NumeroBingo[]): Promise<void> => {
            if (!eventoId || bolillas.length === 0) return;

            const filas = await cargarCartones(eventoId);

            const cartones: Array<{ id: string; numero_carton: number; matriz: MatrizCarton }> = [];
            for (const fila of filas) {
                const matriz = parseMatrizCarton(fila.matriz);
                if (matriz) {
                    cartones.push({ id: fila.id, numero_carton: fila.numero_carton, matriz });
                }
            }
            if (cartones.length === 0) return;

            // El motor calcula línea (5 de una fila) y bingo (los 15) con el
            // orden exacto de bolilla en que se completó cada premio.
            const resultado = evaluarCartonesContraSorteo(
                cartones.map(({ numero_carton, matriz }) => ({ numero_carton, matriz })),
                bolillas
            );
            if (resultado.ganadores.length === 0) return;

            const idPorNumero = new Map(cartones.map((c) => [c.numero_carton, c.id]));

            const yaRegistrados = await db('ganadores')
                .select('carton_id, tipo_premio')
                .eq('evento_id', eventoId);

            const existentes = new Set<string>(
                ((yaRegistrados?.data ?? []) as Array<{ carton_id: string; tipo_premio: TipoPremio }>).map(
                    (g) => `${g.carton_id}:${g.tipo_premio}`
                )
            );

            const nuevos: NuevoGanador[] = [];
            for (const ganador of resultado.ganadores) {
                const cartonId = idPorNumero.get(ganador.numero_carton);
                if (!cartonId) continue;
                const clave = `${cartonId}:${ganador.tipo_premio}`;
                if (existentes.has(clave)) continue;
                existentes.add(clave);
                nuevos.push({
                    carton_id: cartonId,
                    tipo_premio: ganador.tipo_premio,
                    orden_bolilla: ganador.orden_bolilla,
                });
            }
            if (nuevos.length === 0) return;

            const { error: insertError } = await db('ganadores').insert(
                nuevos.map((g) => ({ evento_id: eventoId, ...g }))
            );

            // 23505 = unique_ganador: otro operador ya lo registró, no es un fallo.
            if (insertError && insertError.code !== '23505') {
                console.error('Error guardando ganadores:', insertError);
                setError('No se pudieron registrar los ganadores.');
                return;
            }

            const ganadores = await cargarGanadores(eventoId, filas);
            setEstado((prev) => ({ ...prev, ganadores }));
        },
        [eventoId, cargarCartones, cargarGanadores]
    );

    // --- Acciones ---

    const sortear = useCallback(
        async (numeroManual?: number): Promise<NumeroBingo | null> => {
            if (!eventoId || !estado.estaEnCurso || sorteandoRef.current) return null;
            if (estado.bolillas.length >= TOTAL_BOLILLAS) return null;

            const bolilla = numeroManual ?? elegirBolilla(estado.bolillas);
            if (bolilla === null) return null;

            if (bolilla < 1 || bolilla > TOTAL_BOLILLAS) {
                setError(`La bolilla debe estar entre 1 y ${TOTAL_BOLILLAS}.`);
                return null;
            }
            if (estado.bolillas.includes(bolilla)) {
                setError(`La bolilla ${bolilla} ya salió en este evento.`);
                return null;
            }

            setError(null);
            sorteandoRef.current = true;

            try {
                const orden = proximoOrdenRef.current;

                const { error: insertError } = await db('sorteo_bolillas').insert({
                    evento_id: eventoId,
                    numero_bolilla: bolilla,
                    orden_salida: orden,
                });

                if (insertError) {
                    setError(mensajeDeError(insertError));
                    // Resincronizar: puede haber otra pestaña sorteando.
                    await recargar();
                    return null;
                }

                proximoOrdenRef.current = orden + 1;

                const bolillas = [...estado.bolillas, bolilla];
                setEstado((prev) => ({ ...prev, bolillas, bolillaActual: bolilla }));

                await registrarGanadores(bolillas);
                return bolilla;
            } catch (e) {
                console.error('Error en sorteo:', e);
                setError('Error inesperado al sortear.');
                return null;
            } finally {
                sorteandoRef.current = false;
            }
        },
        [eventoId, estado.estaEnCurso, estado.bolillas, recargar, registrarGanadores]
    );

    const iniciarSorteo = useCallback(() => {
        if (!eventoId) return;
        escribirCache(eventoId, true);
        setError(null);
        setEstado((prev) => ({ ...prev, estaEnCurso: true }));
    }, [eventoId]);

    const detenerSorteo = useCallback(() => {
        if (!eventoId) return;
        escribirCache(eventoId, false);
        setEstado((prev) => ({ ...prev, estaEnCurso: false }));
    }, [eventoId]);

    /**
     * "Reiniciar" no borra el historial: RLS no permite DELETE sobre
     * `sorteo_bolillas` ni `ganadores`. Detiene el sorteo y deja el panel limpio,
     * conservando el registro inmutable para el historial y las auditorías.
     */
    const reiniciarSorteo = useCallback(() => {
        if (!eventoId) return;
        escribirCache(eventoId, false);
        setError(null);
        setEstado((prev) => ({
            ...prev,
            estaEnCurso: false,
            bolillaActual: null,
        }));
    }, [eventoId]);

    const limpiarError = useCallback(() => setError(null), []);

    return {
        estado,
        cargando,
        error,
        sortear,
        iniciarSorteo,
        detenerSorteo,
        reiniciarSorteo,
        limpiarError,
        recargar,
        bolillasRestantes: TOTAL_BOLILLAS - estado.bolillas.length,
        historialInmutable: true,
    };
}
