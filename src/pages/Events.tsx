/** Página de gestión de eventos - CRUD completo */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { Badge, PageHeader, Button, ClearableInput, Dialog, EmptyState, ErrorState, SkeletonPanel, useToast } from '../components/ui';

type EstadoEvento = 'borrador' | 'activo' | 'finalizado';

interface EventoEditState {
  id: string;
  nombre: string;
  serie: string;
}

export function EventsPage() {
    const { eventos, cargando, error, crearEvento, actualizarEvento, actualizarEstado, eliminarEvento, refrescar } = useEventos();
    const { activarEvento } = useEventoActivo();
    const { toast } = useToast();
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
        const nombre = nuevoNombre.trim();
        await crearEvento(nombre, nuevaSerie.trim());
        toast({ title: 'Evento creado', description: nombre, tone: 'success' });
        setMostrarFormulario(false);
        setNuevoNombre('');
        setNuevaSerie('');
    };

    const handleEditar = async (evento: EventoEditState) => {
        if (!evento.nombre.trim() || !evento.serie.trim()) return;
        await actualizarEvento(evento.id, evento.nombre.trim(), evento.serie.trim());
        toast({ title: 'Evento actualizado', description: evento.nombre.trim(), tone: 'success' });
        setEditandoEvento(null);
        await refrescar();
    };

    const handleCancelarEdicion = () => {
        setEditandoEvento(null);
    };

    const handleEliminar = async () => {
        if (!eliminarConfirmar) return;
        await eliminarEvento(eliminarConfirmar.id);
        toast({ title: 'Evento eliminado', description: eliminarConfirmar.nombre, tone: 'info' });
        setEliminarConfirmar(null);
    };

    const handleActivar = async () => {
        if (!activarConfirmar) return;
        setErrorAccion(null);
        try {
            // Activa este evento y desactiva cualquier otro activo.
            await activarEvento(activarConfirmar.id);
            await refrescar();
            toast({
                title: 'Evento activado',
                description: `${activarConfirmar.nombre} es ahora el evento activo.`,
                tone: 'success',
            });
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
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-4xl mx-auto">
            <PageHeader
                title="Eventos"
                description="Series, estado y activación del evento"
                actions={
                    <Button variant="primary" onClick={() => setMostrarFormulario(true)}>
                        Nuevo evento
                    </Button>
                }
            />

            {error && (
                <ErrorState
                    className="mb-4"
                    title="No se pudieron cargar los eventos"
                    message={error}
                    onRetry={() => void refrescar()}
                />
            )}

            {errorAccion && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg dark:bg-red-900/30 dark:text-red-300">
                    {errorAccion}
                </div>
            )}

            {eventos.length === 0 ? (
                <EmptyState
                    title="No tenés eventos creados"
                    description="Creá tu primer evento para generar cartones y organizar sorteos."
                    action={
                        <Button variant="primary" onClick={() => setMostrarFormulario(true)}>
                            Crear primer evento
                        </Button>
                    }
                />
            ) : (
                <div className="grid gap-4">
                    {eventos.map(evento => {
                        const isEditing = editandoEvento?.id === evento.id;
                        return (
                            <div key={evento.id} className="panel p-4">
                                {isEditing ? (
                                    // Modo edición inline
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-2">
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
                                                className="w-full sm:w-48"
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
                                            <Badge
                                                tone={
                                                    evento.estado === 'activo'
                                                        ? 'success'
                                                        : evento.estado === 'finalizado'
                                                          ? 'neutral'
                                                          : 'primary'
                                                }
                                            >
                                                {evento.estado}
                                            </Badge>
                                            
                                            {/* Selector de estado */}
                                            <select
                                                value={evento.estado}
                                                onChange={(e) => handleCambiarEstado(evento.id, e.target.value as EstadoEvento)}
                                                className="min-h-9 rounded border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800"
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