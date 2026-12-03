/** Página de gestión de eventos - CRUD completo */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { Button, ClearableInput, Dialog } from '../components/ui';

type EstadoEvento = 'borrador' | 'activo' | 'finalizado';

interface EventoEditState {
  id: string;
  nombre: string;
  serie: string;
}

export function EventsPage() {
    const { eventos, cargando, error, crearEvento, actualizarEvento, actualizarEstado, eliminarEvento, refrescar } = useEventos();
    const { activarEvento } = useEventoActivo();
    const [mostrarFormulario, setMostrarFormulario] = React.useState(false);
    const [nuevoNombre, setNuevoNombre] = React.useState('');
    const [nuevaSerie, setNuevaSerie] = React.useState('');
    
    // Estados para edición inline
    const [editandoEvento, setEditandoEvento] = React.useState<EventoEditState | null>(null);
    
    // Estados para modales de confirmación
    const [eliminarConfirmar, setEliminarConfirmar] = React.useState<{ id: string; nombre: string } | null>(null);
    const [activarConfirmar, setActivarConfirmar] = React.useState<{ id: string; nombre: string } | null>(null);
    const [errorAccion, setErrorAccion] = React.useState<string | null>(null);

    const handleCrear = async () => {
        if (!nuevoNombre.trim() || !nuevaSerie.trim()) return;
        await crearEvento(nuevoNombre.trim(), nuevaSerie.trim());
        setMostrarFormulario(false);
        setNuevoNombre('');
        setNuevaSerie('');
    };

    const handleEditar = async (evento: EventoEditState) => {
        if (!evento.nombre.trim() || !evento.serie.trim()) return;
        await actualizarEvento(evento.id, evento.nombre.trim(), evento.serie.trim());
        setEditandoEvento(null);
        await refrescar();
    };

    const handleCancelarEdicion = () => {
        setEditandoEvento(null);
    };

    const handleEliminar = async () => {
        if (!eliminarConfirmar) return;
        await eliminarEvento(eliminarConfirmar.id);
        setEliminarConfirmar(null);
    };

    const handleActivar = async () => {
        if (!activarConfirmar) return;
        setErrorAccion(null);
        try {
            // Activa este evento y desactiva cualquier otro activo.
            await activarEvento(activarConfirmar.id);
            await refrescar();
            setActivarConfirmar(null);
        } catch (e) {
            setErrorAccion(e instanceof Error ? e.message : 'No se pudo activar el evento');
        }
    };

    /** Cambio de estado desde el select: "activo" pasa por la activación exclusiva. */
    const handleCambiarEstado = async (id: string, nuevoEstado: EstadoEvento) => {
        setErrorAccion(null);
        try {
            if (nuevoEstado === 'activo') {
                await activarEvento(id);
            } else {
                await actualizarEstado(id, nuevoEstado);
            }
            await refrescar();
        } catch (e) {
            setErrorAccion(e instanceof Error ? e.message : 'No se pudo cambiar el estado');
        }
    };

    if (cargando) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-bold mb-4">Mis Eventos</h1>
                <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Mis Eventos</h1>
                <Button variant="primary" onClick={() => setMostrarFormulario(true)}>
                    Nuevo Evento
                </Button>
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                    {error}
                </div>
            )}

            {errorAccion && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                    {errorAccion}
                </div>
            )}

            {eventos.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                        No tienes eventos creados. ¡Crea uno nuevo para empezar!
                    </p>
                    <Button variant="outline" onClick={() => setMostrarFormulario(true)}>
                        Crear primer evento
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4">
                    {eventos.map(evento => {
                        const isEditing = editandoEvento?.id === evento.id;
                        return (
                            <div key={evento.id} className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
                                {isEditing ? (
                                    // Modo edición inline
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <ClearableInput
                                                placeholder="Nombre del evento"
                                                value={editandoEvento.nombre}
                                                onChange={(e) => setEditandoEvento(prev => prev ? { ...prev, nombre: e.target.value } : null)}
                                                onClear={() => setEditandoEvento(prev => prev ? { ...prev, nombre: '' } : null)}
                                                className="flex-1"
                                            />
                                            <ClearableInput
                                                placeholder="Serie (ej: BINGO-2024-01)"
                                                value={editandoEvento.serie}
                                                onChange={(e) => setEditandoEvento(prev => prev ? { ...prev, serie: e.target.value } : null)}
                                                onClear={() => setEditandoEvento(prev => prev ? { ...prev, serie: '' } : null)}
                                                className="w-48"
                                            />
                                            <Button variant="primary" size="sm" onClick={() => handleEditar(editandoEvento)}>
                                                Guardar
                                            </Button>
                                            <Button variant="ghost" size="sm" onClick={handleCancelarEdicion}>
                                                Cancelar
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    // Modo vista
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                            <h2 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                                {evento.nombre_evento}
                                            </h2>
                                            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm">
                                                <span className="text-slate-500 dark:text-slate-400">
                                                    Serie: <span className="font-mono text-slate-700 dark:text-slate-300">{evento.serie}</span>
                                                </span>
                                                <span className="text-slate-400 dark:text-slate-500">|</span>
                                                <span className="text-slate-400 dark:text-slate-500">
                                                    Creado: {new Date(evento.creado_en).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                evento.estado === 'activo' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                                                evento.estado === 'finalizado' ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300' :
                                                'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                            }`}>
                                                {evento.estado}
                                            </span>
                                            
                                            {/* Selector de estado */}
                                            <select
                                                value={evento.estado}
                                                onChange={(e) => handleCambiarEstado(evento.id, e.target.value as EstadoEvento)}
                                                className="text-sm border border-slate-300 rounded px-2 py-1 dark:border-slate-600 bg-white dark:bg-slate-800"
                                                aria-label="Cambiar estado"
                                            >
                                                <option value="borrador">Borrador</option>
                                                <option value="activo">Activo</option>
                                                <option value="finalizado">Finalizado</option>
                                            </select>

                                            {/* Botón Editar */}
                                            <Button variant="ghost" size="sm" onClick={() => setEditandoEvento({ id: evento.id, nombre: evento.nombre_evento, serie: evento.serie })}>
                                                Editar
                                            </Button>

                                            {/* Botón Activar (solo si no está activo) */}
                                            {evento.estado !== 'activo' && (
                                                <Button variant="primary" size="sm" onClick={() => setActivarConfirmar({ id: evento.id, nombre: evento.nombre_evento })}>
                                                    Activar
                                                </Button>
                                            )}

                                            {/* Botón Eliminar */}
                                            <Button variant="destructive" size="sm" onClick={() => setEliminarConfirmar({ id: evento.id, nombre: evento.nombre_evento })}>
                                                Eliminar
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Formulario modal - Nuevo Evento */}
            <Dialog
                open={mostrarFormulario}
                onOpenChange={setMostrarFormulario}
                title="Nuevo Evento"
                description="Completa los datos para crear un nuevo evento de bingo"
            >
                <div className="space-y-4">
                    <ClearableInput
                        placeholder="Nombre del evento"
                        value={nuevoNombre}
                        onChange={e => setNuevoNombre(e.target.value)}
                        onClear={() => setNuevoNombre('')}
                    />
                    <ClearableInput
                        placeholder="Serie (ej: BINGO-2024-01)"
                        value={nuevaSerie}
                        onChange={e => setNuevaSerie(e.target.value)}
                        onClear={() => setNuevaSerie('')}
                    />
                </div>
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setMostrarFormulario(false)}>
                        Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleCrear}>
                        Crear
                    </Button>
                </div>
            </Dialog>

            {/* Modal confirmación Eliminar */}
            <Dialog
                open={!!eliminarConfirmar}
                onOpenChange={(open) => !open && setEliminarConfirmar(null)}
                title="Eliminar evento"
                description={`¿Estás seguro de que quieres eliminar "${eliminarConfirmar?.nombre}"? Esta acción eliminará TODOS los cartones, sorteos y ganadores asociados y no se puede deshacer.`}
            >
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setEliminarConfirmar(null)}>
                        Cancelar
                    </Button>
                    <Button variant="destructive" onClick={handleEliminar}>
                        Eliminar definitivamente
                    </Button>
                </div>
            </Dialog>

            {/* Modal confirmación Activar */}
            <Dialog
                open={!!activarConfirmar}
                onOpenChange={(open) => !open && setActivarConfirmar(null)}
                title="Activar evento"
                description={`¿Activar "${activarConfirmar?.nombre}" como evento principal? Esto desactivará automáticamente cualquier otro evento activo.`}
            >
                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setActivarConfirmar(null)}>
                        Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleActivar}>
                        Sí, activar
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}