/** Hook global para el Evento Activo - Context + Persistencia + Supabase sync */
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { Evento } from '../types';

// Helper para mantener contexto de this
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

// Tipo simplificado para el selector
export interface EventoSelector {
  id: string;
  nombre_evento: string;
  serie: string;
  estado: string;
}

interface EventoActivoContextValue {
  eventoActivo: Evento | null;
  eventos: EventoSelector[];
  loading: boolean;
  loadingEventos: boolean;
  error: string | null;
  setEventoActivo: (evento: EventoSelector | null) => Promise<void>;
  /** Activa un evento y desactiva los demás (un solo activo por organizador). */
  activarEvento: (eventoId: string) => Promise<void>;
  refrescar: () => Promise<void>;
  limpiarEventoActivo: () => Promise<void>;
}

const EventoActivoContext = createContext<EventoActivoContextValue | null>(null);

interface EventoActivoProviderProps {
  children: ReactNode;
}

export function EventoActivoProvider({ children }: EventoActivoProviderProps) {
  const [eventoActivo, setEventoActivoState] = useState<Evento | null>(null);
  const [eventos, setEventos] = useState<EventoSelector[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingEventos, setLoadingEventos] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar lista de eventos para el selector
  const cargarEventos = useCallback(async () => {
    try {
      setLoadingEventos(true);
      const { data, error: err } = await db('eventos')
        .select('id, nombre_evento, serie, estado')
        .order('creado_en', { ascending: false });
      
      if (!err && data) {
        setEventos(data as EventoSelector[]);
      }
    } catch (e) {
      console.error('Error cargando eventos:', e);
    } finally {
      setLoadingEventos(false);
    }
  }, []);

  // Cargar evento activo desde localStorage al montar, luego sincronizar con BD
  const cargarDesdeStorage = useCallback(async () => {
    try {
      setLoading(true);
      const stored = localStorage.getItem('bingo-evento-activo');
      if (stored) {
        const parsed = JSON.parse(stored) as Evento;
        // Verificar que el evento sigue existiendo y está activo en BD
        const { data, error: err } = await db('eventos')
          .select('*')
          .eq('id', parsed.id)
          .eq('estado', 'activo')
          .single();

        if (!err && data) {
          setEventoActivoState(data as Evento);
        } else {
          // Evento ya no existe o no está activo, limpiar
          localStorage.removeItem('bingo-evento-activo');
        }
      }
    } catch (e) {
      console.error('Error cargando evento activo:', e);
      localStorage.removeItem('bingo-evento-activo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDesdeStorage();
    cargarEventos();
  }, [cargarDesdeStorage, cargarEventos]);

  // Suscribirse a cambios en eventos para detectar si el activo cambia
  useEffect(() => {
    const channel = supabase
      .channel('eventos-activo-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'eventos',
          filter: 'estado=eq.activo',
        },
        async (payload) => {
          const nuevoActivo = payload.new as Evento;
          // Si hay un nuevo evento activo y no es el nuestro, actualizar
          if (nuevoActivo.estado === 'activo' && (!eventoActivo || nuevoActivo.id !== eventoActivo.id)) {
            setEventoActivoState(nuevoActivo);
            localStorage.setItem('bingo-evento-activo', JSON.stringify(nuevoActivo));
          }
          // Si nuestro evento activo fue desactivado
          if (eventoActivo && payload.old.id === eventoActivo.id && payload.new.estado !== 'activo') {
            setEventoActivoState(null);
            localStorage.removeItem('bingo-evento-activo');
          }
          // Recargar lista de eventos por si cambió algún estado
          cargarEventos();
        }
      )
      .on(
        'postgres_changes',
        {
          // Sin filtro: en DELETE el payload viejo no trae `estado`.
          event: 'DELETE',
          schema: 'public',
          table: 'eventos',
        },
        async (payload) => {
          const idBorrado = (payload.old as { id?: string } | null)?.id;

          if (idBorrado && eventoActivo?.id === idBorrado) {
            // Se borró justo el evento activo: limpiar de inmediato.
            setEventoActivoState(null);
            localStorage.removeItem('bingo-evento-activo');
          } else if (!idBorrado && eventoActivo) {
            // Sin replica identity completa: revalidar contra la base.
            const { data, error: err } = await db('eventos')
              .select('id')
              .eq('id', eventoActivo.id)
              .maybeSingle();

            if (!err && !data) {
              setEventoActivoState(null);
              localStorage.removeItem('bingo-evento-activo');
            }
          }

          await cargarEventos();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventoActivo, cargarEventos]);

  const setEventoActivo = useCallback(async (evento: EventoSelector | null) => {
    try {
      setError(null);
      if (evento) {
        // Verificar que el evento pertenece al usuario y está activo
        const { data, error: err } = await db('eventos')
          .select('*')
          .eq('id', evento.id)
          .eq('estado', 'activo')
          .single();

        if (err || !data) {
          throw new Error('El evento no existe o no está activo');
        }

        setEventoActivoState(data as Evento);
        localStorage.setItem('bingo-evento-activo', JSON.stringify(data));
      } else {
        setEventoActivoState(null);
        localStorage.removeItem('bingo-evento-activo');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error estableciendo evento activo';
      setError(msg);
      throw e;
    }
  }, []);

  /**
   * Activa un evento y desactiva cualquier otro que estuviera activo.
   * Garantiza el invariante "un solo evento activo por organizador".
   */
  const activarEvento = useCallback(async (eventoId: string) => {
    setError(null);

    // 1) Desactivar los demás activos (RLS ya limita a los eventos propios).
    const { data: activos, error: errActivos } = await db('eventos')
      .select('id')
      .eq('estado', 'activo');

    if (errActivos) {
      const msg = errActivos.message ?? 'No se pudieron leer los eventos activos';
      setError(msg);
      throw new Error(msg);
    }

    const otros = ((activos ?? []) as Array<{ id: string }>)
      .map((e) => e.id)
      .filter((id) => id !== eventoId);

    if (otros.length > 0) {
      const { error: errDesactivar } = await db('eventos')
        .update({ estado: 'borrador' })
        .in('id', otros);

      if (errDesactivar) {
        const msg = errDesactivar.message ?? 'No se pudieron desactivar los otros eventos';
        setError(msg);
        throw new Error(msg);
      }
    }

    // 2) Activar el elegido.
    const { data, error: errActivar } = await db('eventos')
      .update({ estado: 'activo' })
      .eq('id', eventoId)
      .select('*')
      .single();

    if (errActivar || !data) {
      const msg = errActivar?.message ?? 'No se pudo activar el evento';
      setError(msg);
      throw new Error(msg);
    }

    setEventoActivoState(data as Evento);
    localStorage.setItem('bingo-evento-activo', JSON.stringify(data));

    // 3) Refrescar la lista para que todos los selectores vean el cambio.
    await cargarEventos();
  }, [cargarEventos]);

  const refrescar = useCallback(async () => {
    if (eventoActivo) {
      const { data, error: err } = await db('eventos')
        .select('*')
        .eq('id', eventoActivo.id)
        .single();

      if (!err && data) {
        setEventoActivoState(data as Evento);
        localStorage.setItem('bingo-evento-activo', JSON.stringify(data));
      } else if (err) {
        // Evento ya no existe
        setEventoActivoState(null);
        localStorage.removeItem('bingo-evento-activo');
      }
    }
    await cargarEventos();
  }, [eventoActivo, cargarEventos]);

  const limpiarEventoActivo = useCallback(async () => {
    setEventoActivoState(null);
    localStorage.removeItem('bingo-evento-activo');
  }, []);

  return (
    <EventoActivoContext.Provider value={{
      eventoActivo,
      eventos,
      loading,
      loadingEventos,
      error,
      setEventoActivo,
      activarEvento,
      refrescar,
      limpiarEventoActivo,
    }}>
      {children}
    </EventoActivoContext.Provider>
  );
}

export function useEventoActivo() {
  const ctx = useContext(EventoActivoContext);
  if (!ctx) {
    throw new Error('useEventoActivo debe usarse dentro de EventoActivoProvider');
  }
  return ctx;
}