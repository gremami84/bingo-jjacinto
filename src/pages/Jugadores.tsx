/** Página del Directorio de Jugadores - FASE 7 */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { Button, ClearableInput, Dialog } from '../components/ui';
import type { Jugador } from '../types';
import { supabase } from '../lib/supabaseClient';

// Helper db para mantener contexto
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

export function JugadoresPage() {
    const { obtenerEventoActivo } = useEventos();
    const eventoActivo = obtenerEventoActivo();
    
    const [jugadores, setJugadores] = React.useState<Jugador[]>([]);
    const [cargando, setCargando] = React.useState(true);
    
    // Estado para creación/edición
    const [mostrarModalCrear, setMostrarModalCrear] = React.useState(false);
    const [nuevoNombre, setNuevoNombre] = React.useState('');
    const [nuevoContacto, setNuevoContacto] = React.useState('');
    
    // Estado para edición
    const [jugadorEditando, setJugadorEditando] = React.useState<Jugador | null>(null);
    
    // Estado para eliminación
    const [jugadorEliminar, setJugadorEliminar] = React.useState<Jugador | null>(null);

    // Cargar jugadores del evento activo
    React.useEffect(() => {
        const cargarJugadores = async () => {
            if (!eventoActivo) return;
            
            setCargando(true);
            try {
                const { data, error } = await db('jugadores')
                    .select('*')
                    .eq('evento_id', eventoActivo.id)
                    .order('nombre');
                
                if (!error && data) {
                    setJugadores(data as Jugador[]);
                }
            } catch (e) {
                console.error('Error cargando jugadores:', e);
            } finally {
                setCargando(false);
            }
        };
        
        cargarJugadores();
    }, [eventoActivo?.id]);

    const handleCrear = async () => {
        if (!eventoActivo || !nuevoNombre.trim()) return;
        
        try {
            const { data, error } = await db('jugadores')
                .insert({
                    evento_id: eventoActivo.id,
                    nombre: nuevoNombre.trim(),
                    contacto: nuevoContacto.trim() || null,
                    carton_id: null
                })
                .select('*');
            
            if (!error && data) {
                setJugadores(prev => [...prev, data[0]]);
                setMostrarModalCrear(false);
                setNuevoNombre('');
                setNuevoContacto('');
            }
        } catch (e) {
            console.error('Error creando jugador:', e);
        }
    };

    const handleEditar = async (jugador: Jugador) => {
        setJugadorEditando(jugador);
    };

    const handleGuardarEdicion = async () => {
        if (!jugadorEditando || !eventoActivo) return;
        
        try {
            const { data, error } = await db('jugadores')
                .update({
                    nombre: jugadorEditando.nombre,
                    contacto: jugadorEditando.contacto
                })
                .eq('id', jugadorEditando.id)
                .select('*');
            
            if (!error && data) {
                setJugadores(prev => prev.map(j => 
                    j.id === data[0].id ? data[0] : j
                ));
                setJugadorEditando(null);
            }
        } catch (e) {
            console.error('Error editando jugador:', e);
        }
    };

    const handleEliminar = async () => {
        if (!jugadorEliminar || !eventoActivo) return;
        
        try {
            await db('jugadores')
                .delete()
                .eq('id', jugadorEliminar.id);
            
            setJugadores(prev => prev.filter(j => j.id !== jugadorEliminar.id));
            setJugadorEliminar(null);
        } catch (e) {
            console.error('Error eliminando jugador:', e);
        }
    };

    // Nota: Estas funciones serán implementadas cuando sea necesario asignar/quitar cartones
    // const handleAsignarCarton = async (jugadorId: string, cartonId: string) => { ... };
    // const handleQuitarCarton = async (jugadorId: string) => { ... };

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Directorio de Jugadores</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6">
                Directorio de Jugadores
            </h1>

            {!eventoActivo ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        Crea un evento activo primero para gestionar jugadores.
                    </p>
                    <Button variant="primary" onClick={() => window.location.href = '/eventos'}>
                        Crear Evento
                    </Button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            Evento: {eventoActivo.nombre_evento}
                        </h2>
                        <Button 
                            variant="primary" 
                            onClick={() => setMostrarModalCrear(true)}
                        >
                            Nuevo Jugador
                        </Button>
                    </div>

                    {/* Lista de jugadores */}
                    {jugadores.length === 0 ? (
                        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border">
                            <p className="text-slate-500 dark:text-slate-400 mb-4">
                                No hay jugadores registrados aún.
                            </p>
                            <Button variant="primary" onClick={() => setMostrarModalCrear(true)}>
                                Agregar primer jugador
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {jugadores.map(jugador => (
                                <div 
                                    key={jugador.id} 
                                    className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                                                {jugador.nombre}
                                            </h3>
                                            {jugador.contacto && (
                                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                                    {jugador.contacto}
                                                </p>
                                            )}
                                            {jugador.carton_id && (
                                                <span className="inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full bg-primary/10 text-primary">
                                                    Cartón asignado: #{jugador.carton_id}
                                                </span>
                                            )}
                                        </div>
                                        
                                        <div className="flex gap-2">
                                            <Button 
                                                variant="ghost" 
                                                size="sm"
                                                onClick={() => handleEditar(jugador)}
                                            >
                                                Editar
                                            </Button>
                                            <Button 
                                                variant="destructive" 
                                                size="sm"
                                                onClick={() => setJugadorEliminar(jugador)}
                                            >
                                                Eliminar
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Modal Crear Jugador */}
                    <Dialog
                        open={mostrarModalCrear}
                        onOpenChange={setMostrarModalCrear}
                        title="Crear Jugador"
                        description="Completa los datos del jugador"
                    >
                        <div className="space-y-4">
                            <ClearableInput
                                placeholder="Nombre del jugador"
                                value={nuevoNombre}
                                onChange={e => setNuevoNombre(e.target.value)}
                                onClear={() => setNuevoNombre('')}
                            />
                            <ClearableInput
                                placeholder="Contacto (opcional)"
                                value={nuevoContacto}
                                onChange={e => setNuevoContacto(e.target.value)}
                                onClear={() => setNuevoContacto('')}
                            />
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setMostrarModalCrear(false)}>
                                Cancelar
                            </Button>
                            <Button variant="primary" onClick={handleCrear}>
                                Crear
                            </Button>
                        </div>
                    </Dialog>

                    {/* Modal Editar Jugador */}
                    <Dialog
                        open={!!jugadorEditando}
                        onOpenChange={() => setJugadorEditando(null)}
                        title="Editar Jugador"
                        description="Modifica los datos del jugador"
                    >
                        {jugadorEditando && (
                            <div className="space-y-4">
                                <ClearableInput
                                    placeholder="Nombre"
                                    value={jugadorEditando.nombre}
                                    onChange={e => setJugadorEditando(prev => 
                                        prev ? { ...prev, nombre: e.target.value } : null
                                    )}
                                    onClear={() => setJugadorEditando(prev => 
                                        prev ? { ...prev, nombre: '' } : null
                                    )}
                                />
                                <ClearableInput
                                    placeholder="Contacto"
                                    value={jugadorEditando.contacto || ''}
                                    onChange={e => setJugadorEditando(prev => 
                                        prev ? { ...prev, contacto: e.target.value } : null
                                    )}
                                    onClear={() => setJugadorEditando(prev => 
                                        prev ? { ...prev, contacto: '' } : null
                                    )}
                                />
                            </div>
                        )}
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setJugadorEditando(null)}>
                                Cancelar
                            </Button>
                            <Button variant="primary" onClick={handleGuardarEdicion}>
                                Guardar
                            </Button>
                        </div>
                    </Dialog>

                    {/* Modal Confirmar Eliminación */}
                    <Dialog
                        open={!!jugadorEliminar}
                        onOpenChange={() => setJugadorEliminar(null)}
                        title="Eliminar jugador"
                        description={`¿Eliminar a ${jugadorEliminar?.nombre}? Esta acción no se puede deshacer.`}
                    >
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setJugadorEliminar(null)}>
                                Cancelar
                            </Button>
                            <Button variant="destructive" onClick={handleEliminar}>
                                Eliminar
                            </Button>
                        </div>
                    </Dialog>
                </div>
            )}
        </div>
    );
}

export default JugadoresPage;