/** Hooks principales para gestión de eventos y cartones - versión compatible con Supabase JS v2 */
import * as React from 'react';
import { supabase } from '../lib/supabaseClient';
import type { Evento, Carton, Organizador } from '../types';

// ============================================
// useEventos - CRUD de eventos
// ============================================

interface UseEventosResult {
    eventos: Evento[];
    cargando: boolean;
    error: string | null;
    refrescar: () => Promise<void>;
    crearEvento: (nombre: string, serie: string) => Promise<Evento>;
    actualizarEvento: (id: string, nombre: string, serie: string) => Promise<void>;
    actualizarEstado: (id: string, estado: 'borrador' | 'activo' | 'finalizado') => Promise<void>;
    eliminarEvento: (id: string) => Promise<void>;
    obtenerEventoActivo: () => Evento | undefined;
}

// Helper que mantiene el contexto de this de supabase
// Usamos una función factory para asegurar que 'this' apunte a supabase
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

export function useEventos(): UseEventosResult {
    const [eventos, setEventos] = React.useState<Evento[]>([]);
    const [cargando, setCargando] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    /**
     * Obtiene el organizador_id del usuario autenticado.
     */
    const obtenerOrganizadorId = React.useCallback(async (): Promise<string | null> => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user?.id) return null;
        
        const { data, error: err } = await db('organizadores')
            .select('id')
            .eq('user_id', user.id)
            .single();
        
        if (err || !data) {
            console.error('Error obteniendo organizador_id:', err);
            return null;
        }
        return (data as Organizador).id;
    }, []);

    const cargarEventos = React.useCallback(async () => {
        setCargando(true);
        setError(null);
        try {
            const { data, error: err } = await db('eventos')
                .select('*')
                .order('creado_en', { ascending: false });
            if (err) throw err;
            setEventos((data as Evento[]) ?? []);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error cargando eventos');
        } finally {
            setCargando(false);
        }
    }, []);

    React.useEffect(() => {
        cargarEventos();
    }, [cargarEventos]);

    const crearEvento = React.useCallback(async (nombre: string, serie: string): Promise<Evento> => {
        // Obtener el organizador_id del usuario actual
        const organizadorId = await obtenerOrganizadorId();
        if (!organizadorId) {
            throw new Error('No se encontró el perfil de organizador. Inicia sesión nuevamente.');
        }

        const { data, error: err } = await db('eventos')
            .insert({ 
                nombre_evento: nombre, 
                serie,
                organizador_id: organizadorId
            })
            .select('*');
        if (err) throw err;
        await cargarEventos();
        return ((data as Evento[]) ?? [])[0];
    }, [cargarEventos, obtenerOrganizadorId]);

    const actualizarEvento = React.useCallback(async (id: string, nombre: string, serie: string): Promise<void> => {
        const { error: err } = await db('eventos')
            .update({ nombre_evento: nombre, serie })
            .eq('id', id);
        if (err) throw err;
        await cargarEventos();
    }, [cargarEventos]);

    const actualizarEstado = React.useCallback(async (id: string, estado: 'borrador' | 'activo' | 'finalizado'): Promise<void> => {
        const { error: err } = await db('eventos')
            .update({ estado })
            .eq('id', id);
        if (err) throw err;
        await cargarEventos();
    }, [cargarEventos]);

    const eliminarEvento = React.useCallback(async (id: string): Promise<void> => {
        const { error: err } = await db('eventos')
            .delete()
            .eq('id', id);
        if (err) throw err;
        await cargarEventos();
    }, [cargarEventos]);

    const obtenerEventoActivo = React.useCallback(() => eventos.find(e => e.estado === 'activo'), [eventos]);

    return {
        eventos,
        cargando,
        error,
        refrescar: cargarEventos,
        crearEvento,
        actualizarEvento,
        actualizarEstado,
        eliminarEvento,
        obtenerEventoActivo,
    };
}

// ============================================
// useCartones - Generación y persistencia de cartones
// ============================================

interface UseCartonesResult {
    cartones: Carton[];
    cargando: boolean;
    error: string | null;
    generarLote: (eventoId: string, hojas: number, borrarAnteriores?: boolean) => Promise<void>;
    refrescar: (eventoId: string) => Promise<Carton[]>;
    cargarPorEvento: (eventoId: string) => Promise<Carton[]>;
}

export function useCartones(): UseCartonesResult {
    const [cartones, setCartones] = React.useState<Carton[]>([]);
    const [cargando, setCargando] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const cargarPorEvento = React.useCallback(async (eventoId: string): Promise<Carton[]> => {
        setCargando(true);
        setError(null);
        try {
            const { data, error: err } = await db('cartones')
                .select('*')
                .eq('evento_id', eventoId)
                .order('numero_carton', { ascending: true });
            if (err) throw err;
            const cartonesData = (data as Carton[]) ?? [];
            setCartones(cartonesData);
            return cartonesData;
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error cargando cartones');
            return [];
        } finally {
            setCargando(false);
        }
    }, []);

    const generarLote = React.useCallback(async (eventoId: string, hojas: number, borrarAnteriores = false): Promise<void> => {
        const cartonesPorHoja = 6;
        const totalCartones = hojas * cartonesPorHoja;
        
        setCargando(true);
        setError(null);

        try {
            if (borrarAnteriores) {
                await db('cartones').delete().eq('evento_id', eventoId);
            }

            // Calcular próximo número de cartón disponible
            let proximoNumero = 1;
            if (!borrarAnteriores) {
                const { data: datosActuales, error: err } = await db('cartones')
                    .select('numero_carton')
                    .eq('evento_id', eventoId)
                    .order('numero_carton', { ascending: false })
                    .limit(1);
                if (!err && datosActuales && datosActuales.length) {
                    proximoNumero = datosActuales[0].numero_carton + 1;
                }
            }

            // Importar generador local (evita circular)
            const { generarCartonesBatch } = await import('./generatorLocal');
            const cartonesGenerados = await generarCartonesBatch(totalCartones, proximoNumero);

            // Transformar para insertar
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const inserts = (cartonesGenerados as any).map((c: any) => ({
                evento_id: eventoId,
                numero_carton: c.numero_carton,
                matriz: c.matriz,
                matriz_hash: c.matriz_hash,
                codigo_qr: c.codigo_qr,
                origen: 'generado' as const,
                estado_confianza_ocr: null,
                confianza_ocr_porcentaje: null,
            }));

            // Insertar en lotes de 100 para no saturar
            const tamañoLote = 100;
            for (let i = 0; i < inserts.length; i += tamañoLote) {
                const batch = inserts.slice(i, i + tamañoLote);
                await db('cartones').insert(batch);
            }

            await cargarPorEvento(eventoId);

        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error generando cartones');
        } finally {
            setCargando(false);
        }
    }, []);

    return {
        cartones,
        cargando,
        error,
        generarLote,
        refrescar: cargarPorEvento,
        cargarPorEvento,
    };
}

// Exportar useSorteo desde el archivo separado
export { useSorteo } from './useSorteo';