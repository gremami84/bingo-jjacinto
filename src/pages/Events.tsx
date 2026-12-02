/** Página de gestión de eventos */
import React from 'react';
import { useEventos } from '../lib/hooks';
import { Button, Input } from '../components/ui';

type EstadoEvento = 'borrador' | 'activo' | 'finalizado';

export function EventsPage() {
    const { eventos, cargando, error, crearEvento, actualizarEstado } = useEventos();
    const [mostrarFormulario, setMostrarFormulario] = React.useState(false);
    const [nuevoNombre, setNuevoNombre] = React.useState('');
    const [nuevaSerie, setNuevaSerie] = React.useState('');

    const handleCrear = async () => {
        if (!nuevoNombre.trim() || !nuevaSerie.trim()) return;
        await crearEvento(nuevoNombre.trim(), nuevaSerie.trim());
        setMostrarFormulario(false);
        setNuevoNombre('');
        setNuevaSerie('');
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
        <div className="p-6 max-w-4xl mx-auto">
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
                    {eventos.map(evento => (
                        <div key={evento.id} className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                                        {evento.nombre_evento}
                                    </h2>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Serie: {evento.serie}
                                    </p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                        Creado: {new Date(evento.creado_en).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                        evento.estado === 'activo' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                                        evento.estado === 'finalizado' ? 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300' :
                                        'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                    }`}>
                                        {evento.estado}
                                    </span>
                                    <select
                                        value={evento.estado}
                                        onChange={(e) => actualizarEstado(evento.id, e.target.value as EstadoEvento)}
                                        className="text-sm border border-slate-300 rounded px-2 py-1 dark:border-slate-600"
                                    >
                                        <option value="borrador">borrador</option>
                                        <option value="activo">activo</option>
                                        <option value="finalizado">finalizado</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Formulario modal */}
            {mostrarFormulario && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
                        <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-slate-100">
                            Nuevo Evento
                        </h3>
                        <div className="space-y-4">
                            <Input
                                placeholder="Nombre del evento"
                                value={nuevoNombre}
                                onChange={e => setNuevoNombre(e.target.value)}
                            />
                            <Input
                                placeholder="Serie (ej: BINGO-2024-01)"
                                value={nuevaSerie}
                                onChange={e => setNuevaSerie(e.target.value)}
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
                    </div>
                </div>
            )}
        </div>
    );
}