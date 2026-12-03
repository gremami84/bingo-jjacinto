import { useNavigate } from 'react-router-dom';
/** Directorio de Jugadores (P2: buscador, cartón real y asignación con confirmación) */
import React from 'react';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import { PencilIcon, TrashIcon, UnlinkIcon } from '../components/icons';
import { Skeleton, Badge, PageHeader, Button, ClearableInput, Dialog, EmptyState, ErrorState, SkeletonPanel, useToast } from '../components/ui';
import { GamePanel } from '../components/game/GamePanel';
import type { Jugador } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string): any => (supabase as any).from(table);

interface CartonOpcion {
    id: string;
    numero_carton: number;
}

export function JugadoresPage() {
    const navigate = useNavigate();
    const { toast } = useToast();
    // Fuente única de verdad del evento activo.
    const { eventoActivo } = useEventoActivo();

    const [jugadores, setJugadores] = React.useState<Jugador[]>([]);
    const [cartones, setCartones] = React.useState<CartonOpcion[]>([]);
    const [cargando, setCargando] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    // Buscador
    const [busqueda, setBusqueda] = React.useState('');

    // Alta / edición
    const [mostrarModalCrear, setMostrarModalCrear] = React.useState(false);
    const [nuevoNombre, setNuevoNombre] = React.useState('');
    const [nuevoContacto, setNuevoContacto] = React.useState('');
    const [jugadorEditando, setJugadorEditando] = React.useState<Jugador | null>(null);

    // Eliminación
    const [jugadorEliminar, setJugadorEliminar] = React.useState<Jugador | null>(null);

    // Asignación / quita de cartón
    const [asignarA, setAsignarA] = React.useState<Jugador | null>(null);
    const [cartonElegido, setCartonElegido] = React.useState('');
    const [busquedaCarton, setBusquedaCarton] = React.useState('');
    const [errorAsignacion, setErrorAsignacion] = React.useState<string | null>(null);
    const [quitarA, setQuitarA] = React.useState<Jugador | null>(null);

    const cargar = React.useCallback(async () => {
        if (!eventoActivo?.id) {
            setJugadores([]);
            setCartones([]);
            setCargando(false);
            return;
        }

        setCargando(true);
        setError(null);
        try {
            const [resJugadores, resCartones] = await Promise.all([
                db('jugadores').select('*').eq('evento_id', eventoActivo.id).order('nombre'),
                db('cartones')
                    .select('id, numero_carton')
                    .eq('evento_id', eventoActivo.id)
                    .order('numero_carton', { ascending: true }),
            ]);

            if (resJugadores.error) throw resJugadores.error;
            if (resCartones.error) throw resCartones.error;

            setJugadores((resJugadores.data ?? []) as Jugador[]);
            setCartones((resCartones.data ?? []) as CartonOpcion[]);
        } catch (e) {
            console.error('Error cargando jugadores:', e);
            setError('No se pudieron cargar los jugadores del evento.');
        } finally {
            setCargando(false);
        }
    }, [eventoActivo?.id]);

    React.useEffect(() => {
        void cargar();
    }, [cargar]);

    // --- Mapas de cartones ---
    const numeroPorCartonId = React.useMemo(
        () => new Map(cartones.map((c) => [c.id, c.numero_carton])),
        [cartones]
    );
    const ocupadoPor = React.useMemo(() => {
        const mapa = new Map<string, Jugador>();
        for (const j of jugadores) {
            if (j.carton_id) mapa.set(j.carton_id, j);
        }
        return mapa;
    }, [jugadores]);

    // --- Filtro del buscador (nombre, contacto o número de cartón) ---
    const jugadoresFiltrados = React.useMemo(() => {
        const texto = busqueda.trim().toLowerCase();
        if (!texto) return jugadores;

        return jugadores.filter((j) => {
            const numeroCarton = j.carton_id ? numeroPorCartonId.get(j.carton_id) : undefined;
            return (
                j.nombre.toLowerCase().includes(texto) ||
                (j.contacto ?? '').toLowerCase().includes(texto) ||
                (numeroCarton !== undefined && String(numeroCarton).includes(texto))
            );
        });
    }, [jugadores, busqueda, numeroPorCartonId]);

    // --- CRUD ---
    const handleCrear = async () => {
        if (!eventoActivo || !nuevoNombre.trim()) return;
        setError(null);
        try {
            const { data, error: err } = await db('jugadores')
                .insert({
                    evento_id: eventoActivo.id,
                    nombre: nuevoNombre.trim(),
                    contacto: nuevoContacto.trim() || null,
                    carton_id: null,
                })
                .select('*');

            if (err) throw err;
            const creado = (data ?? [])[0] as Jugador | undefined;
            if (creado) setJugadores((prev) => [...prev, creado].sort((a, b) => a.nombre.localeCompare(b.nombre)));
            toast({ title: 'Jugador creado', description: creado?.nombre, tone: 'success' });
            setMostrarModalCrear(false);
            setNuevoNombre('');
            setNuevoContacto('');
        } catch (e) {
            console.error('Error creando jugador:', e);
            setError('No se pudo crear el jugador.');
        }
    };

    const handleGuardarEdicion = async () => {
        if (!jugadorEditando) return;
        setError(null);
        try {
            const { data, error: err } = await db('jugadores')
                .update({
                    nombre: jugadorEditando.nombre.trim(),
                    contacto: jugadorEditando.contacto?.trim() || null,
                })
                .eq('id', jugadorEditando.id)
                .select('*');

            if (err) throw err;
            const actualizado = (data ?? [])[0] as Jugador | undefined;
            if (actualizado) {
                setJugadores((prev) =>
                    prev
                        .map((j) => (j.id === actualizado.id ? actualizado : j))
                        .sort((a, b) => a.nombre.localeCompare(b.nombre))
                );
            }
            setJugadorEditando(null);
            toast({ title: 'Jugador actualizado', description: actualizado?.nombre, tone: 'success' });
        } catch (e) {
            console.error('Error editando jugador:', e);
            setError('No se pudo guardar el jugador.');
        }
    };

    const handleEliminar = async () => {
        if (!jugadorEliminar) return;
        setError(null);
        try {
            const { error: err } = await db('jugadores').delete().eq('id', jugadorEliminar.id);
            if (err) throw err;
            setJugadores((prev) => prev.filter((j) => j.id !== jugadorEliminar.id));
            toast({ title: 'Jugador eliminado', description: jugadorEliminar.nombre, tone: 'info' });
            setJugadorEliminar(null);
        } catch (e) {
            console.error('Error eliminando jugador:', e);
            setError('No se pudo eliminar el jugador.');
        }
    };

    // --- Asignar / quitar cartón ---
    const abrirAsignacion = (jugador: Jugador) => {
        setAsignarA(jugador);
        setCartonElegido(jugador.carton_id ?? '');
        setBusquedaCarton('');
        setErrorAsignacion(null);
    };

    const confirmarAsignacion = async () => {
        if (!asignarA || !cartonElegido || !eventoActivo) return;
        setError(null);
        setErrorAsignacion(null);

        const numeroElegido = numeroPorCartonId.get(cartonElegido);

        try {
            // Revalidación defensiva: el cartón pudo tomarlo otro operador
            // después de abrir el modal (la tabla no tiene UNIQUE por evento).
            const { data: ocupantes, error: errOcupantes } = await db('jugadores')
                .select('id, nombre')
                .eq('evento_id', eventoActivo.id)
                .eq('carton_id', cartonElegido)
                .neq('id', asignarA.id);

            if (errOcupantes) throw errOcupantes;

            const ocupante = ((ocupantes ?? []) as Array<{ id: string; nombre: string }>)[0];
            if (ocupante) {
                setErrorAsignacion(
                    `El cartón #${numeroElegido ?? '?'} ya está asignado a ${ocupante.nombre}. Elegí otro.`
                );
                return;
            }

            const { data, error: err } = await db('jugadores')
                .update({ carton_id: cartonElegido })
                .eq('id', asignarA.id)
                .select('*');

            if (err) throw err;
            const actualizado = (data ?? [])[0] as Jugador | undefined;
            if (actualizado) {
                setJugadores((prev) => prev.map((j) => (j.id === actualizado.id ? actualizado : j)));
            }
            toast({
                title: 'Cartón asignado',
                description: `${asignarA.nombre} · Cartón #${numeroElegido ?? '?'}`,
                tone: 'success',
            });
            setAsignarA(null);
            setCartonElegido('');
        } catch (e) {
            console.error('Error asignando cartón:', e);
            setErrorAsignacion('No se pudo asignar el cartón. Intentá de nuevo.');
        }
    };

    const confirmarQuitar = async () => {
        if (!quitarA) return;
        setError(null);
        try {
            const { data, error: err } = await db('jugadores')
                .update({ carton_id: null })
                .eq('id', quitarA.id)
                .select('*');

            if (err) throw err;
            const actualizado = (data ?? [])[0] as Jugador | undefined;
            if (actualizado) {
                setJugadores((prev) => prev.map((j) => (j.id === actualizado.id ? actualizado : j)));
            }
            toast({ title: 'Cartón quitado', description: actualizado?.nombre, tone: 'info' });
            setQuitarA(null);
        } catch (e) {
            console.error('Error quitando cartón:', e);
            setError('No se pudo quitar el cartón.');
        }
    };

    if (cargando) {
        return (
            <div className="p-6">
                <Skeleton className="h-7 w-48" />
                <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <SkeletonPanel />
                <SkeletonPanel />
                <SkeletonPanel />
            </div>
            </div>
        );
    }

    const cartonAsignar = asignarA?.carton_id ? numeroPorCartonId.get(asignarA.carton_id) : undefined;
    const cartonQuitar = quitarA?.carton_id ? numeroPorCartonId.get(quitarA.carton_id) : undefined;

    // Búsqueda numérica de cartones para asignar (evita un <select> de miles de opciones).
    const textoCarton = busquedaCarton.trim();
    const cartonesCoincidentes = textoCarton
        ? cartones.filter((c) => String(c.numero_carton).includes(textoCarton))
        : cartones;
    const cartonesVisibles = cartonesCoincidentes.slice(0, 40);
    const numeroElegido = cartonElegido ? numeroPorCartonId.get(cartonElegido) : undefined;

    return (
        <div className="page-stack mx-auto w-full max-w-4xl">
            <PageHeader
                title="Jugadores"
                description="Directorio del evento activo y cartones asignados"
            />

            {!eventoActivo ? (
                <EmptyState
                    title="Sin evento activo"
                    description="Selecciona un evento activo para gestionar jugadores."
                    action={
                        <Button variant="primary" onClick={() => navigate('/eventos')}>
                            Ir a Eventos
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-4">
                    {error && (
                        <ErrorState
                            title="No se pudo cargar el directorio"
                            message={error}
                            onRetry={() => void cargar()}
                        />
                    )}

                    {/* Encabezado + buscador */}
                    <GamePanel
                        title={eventoActivo.nombre_evento}
                        description={`Serie ${eventoActivo.serie} · ${jugadores.length} jugadores · ${cartones.length} cartones`}
                        actions={
                            <Button variant="primary" onClick={() => setMostrarModalCrear(true)}>
                                Nuevo jugador
                            </Button>
                        }
                    >
                        <div className="w-full sm:max-w-md">
                            <ClearableInput
                                placeholder="Buscar por nombre, contacto o n° de cartón"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                onClear={() => setBusqueda('')}
                                aria-label="Buscar jugadores"
                            />
                        </div>
                    </GamePanel>

                    {/* Lista */}
                    {jugadores.length === 0 ? (
                        <EmptyState
                            title="Sin jugadores en este evento"
                            description="Agregá el primer jugador para asignarle un cartón."
                            action={
                                <Button variant="primary" onClick={() => setMostrarModalCrear(true)}>
                                    Agregar primer jugador
                                </Button>
                            }
                        />
                    ) : jugadoresFiltrados.length === 0 ? (
                        <p className="text-center py-10 text-slate-500 dark:text-slate-400">
                            No hay jugadores que coincidan con “{busqueda}”.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {jugadoresFiltrados.map((jugador) => {
                                const numero = jugador.carton_id
                                    ? numeroPorCartonId.get(jugador.carton_id)
                                    : undefined;

                                return (
                                    <div
                                        key={jugador.id}
                                        className="panel p-4"
                                    >
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                                    {jugador.nombre}
                                                </h3>
                                                {jugador.contacto && (
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                                        {jugador.contacto}
                                                    </p>
                                                )}
                                                <p className="text-sm mt-1">
                                                    {jugador.carton_id ? (
                                                        <Badge tone="primary">
                                                            Cartón #{numero ?? '?'}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            Sin cartón asignado
                                                        </span>
                                                    )}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => abrirAsignacion(jugador)}
                                                >
                                                    {jugador.carton_id ? 'Cambiar' : 'Asignar'}
                                                </Button>

                                                {jugador.carton_id && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setQuitarA(jugador)}
                                                        aria-label={`Quitar cartón a ${jugador.nombre}`}
                                                        title="Quitar cartón"
                                                        className="max-sm:min-h-11 max-sm:min-w-11"
                                                    >
                                                        <UnlinkIcon className="h-4 w-4" />
                                                    </Button>
                                                )}

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setJugadorEditando(jugador)}
                                                    aria-label={`Editar ${jugador.nombre}`}
                                                    title="Editar"
                                                    className="max-sm:min-h-11 max-sm:min-w-11"
                                                >
                                                    <PencilIcon className="h-4 w-4" />
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setJugadorEliminar(jugador)}
                                                    aria-label={`Eliminar ${jugador.nombre}`}
                                                    title="Eliminar"
                                                    className="text-red-600 hover:bg-red-50 max-sm:min-h-11 max-sm:min-w-11 dark:text-red-400 dark:hover:bg-red-900/20"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Modal crear */}
                    <Dialog
                        open={mostrarModalCrear}
                        onOpenChange={setMostrarModalCrear}
                        title="Nuevo jugador"
                        description={`Se agregará a ${eventoActivo.nombre_evento}`}
                    >
                        <div className="space-y-4">
                            <ClearableInput
                                placeholder="Nombre del jugador"
                                value={nuevoNombre}
                                onChange={(e) => setNuevoNombre(e.target.value)}
                                onClear={() => setNuevoNombre('')}
                                aria-label="Nombre del jugador"
                            />
                            <ClearableInput
                                placeholder="Contacto (opcional)"
                                value={nuevoContacto}
                                onChange={(e) => setNuevoContacto(e.target.value)}
                                onClear={() => setNuevoContacto('')}
                                aria-label="Contacto del jugador"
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

                    {/* Modal editar */}
                    <Dialog
                        open={!!jugadorEditando}
                        onOpenChange={() => setJugadorEditando(null)}
                        title="Editar jugador"
                        description="Modifica los datos del jugador"
                    >
                        {jugadorEditando && (
                            <div className="space-y-4">
                                <ClearableInput
                                    placeholder="Nombre"
                                    value={jugadorEditando.nombre}
                                    onChange={(e) =>
                                        setJugadorEditando((prev) =>
                                            prev ? { ...prev, nombre: e.target.value } : null
                                        )
                                    }
                                    onClear={() =>
                                        setJugadorEditando((prev) =>
                                            prev ? { ...prev, nombre: '' } : null
                                        )
                                    }
                                    aria-label="Nombre"
                                />
                                <ClearableInput
                                    placeholder="Contacto"
                                    value={jugadorEditando.contacto ?? ''}
                                    onChange={(e) =>
                                        setJugadorEditando((prev) =>
                                            prev ? { ...prev, contacto: e.target.value } : null
                                        )
                                    }
                                    onClear={() =>
                                        setJugadorEditando((prev) =>
                                            prev ? { ...prev, contacto: '' } : null
                                        )
                                    }
                                    aria-label="Contacto"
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

                    {/* Modal asignar cartón (confirmación) */}
                    <Dialog
                        open={asignarA !== null}
                        onOpenChange={(abierto) => !abierto && setAsignarA(null)}
                        title="Asignar cartón"
                        description={
                            asignarA
                                ? cartonAsignar !== undefined
                                    ? `Cambiar el cartón #${cartonAsignar} de ${asignarA.nombre}`
                                    : `Elegí el cartón para ${asignarA.nombre}`
                                : ''
                        }
                    >
                        <div className="space-y-3">
                            <ClearableInput
                                type="text"
                                inputMode="numeric"
                                placeholder="Buscar cartón por número…"
                                value={busquedaCarton}
                                onChange={(e) => setBusquedaCarton(e.target.value)}
                                onClear={() => setBusquedaCarton('')}
                                aria-label="Buscar cartón por número"
                            />

                            {/* Cartón elegido */}
                            <div className="min-h-9">
                                {cartonElegido ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                                        Cartón #{numeroElegido ?? '?'}
                                        <button
                                            type="button"
                                            onClick={() => setCartonElegido('')}
                                            className="ml-1 flex h-6 w-6 items-center justify-center rounded-full hover:bg-primary/20"
                                            aria-label="Quitar selección de cartón"
                                        >
                                            ✕
                                        </button>
                                    </span>
                                ) : (
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        Ningún cartón seleccionado.
                                    </span>
                                )}
                            </div>

                            <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
                                {cartonesVisibles.length === 0 ? (
                                    <p className="p-3 text-sm text-slate-500 dark:text-slate-400">
                                        No hay cartones que coincidan con “{textoCarton}”.
                                    </p>
                                ) : (
                                    <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                        {cartonesVisibles.map((c) => {
                                            const dueno = ocupadoPor.get(c.id);
                                            const ocupadoPorOtro =
                                                dueno !== undefined && dueno.id !== asignarA?.id;
                                            const seleccionado = cartonElegido === c.id;

                                            return (
                                                <li key={c.id}>
                                                    <button
                                                        type="button"
                                                        onClick={() => setCartonElegido(c.id)}
                                                        disabled={ocupadoPorOtro}
                                                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors ${
                                                            seleccionado
                                                                ? 'bg-primary/10 font-semibold text-primary'
                                                                : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                                                        } disabled:cursor-not-allowed disabled:opacity-50`}
                                                        aria-pressed={seleccionado}
                                                    >
                                                        <span>Cartón #{c.numero_carton}</span>
                                                        {ocupadoPorOtro && (
                                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                ocupado por {dueno?.nombre}
                                                            </span>
                                                        )}
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>

                            {cartonesCoincidentes.length > cartonesVisibles.length && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Mostrando los primeros {cartonesVisibles.length} de{' '}
                                    {cartonesCoincidentes.length}. Refiná la búsqueda por número.
                                </p>
                            )}

                            {errorAsignacion && (
                                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                    {errorAsignacion}
                                </p>
                            )}
                        </div>

                        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                            {cartonElegido
                                ? '¿Confirmás la asignación de este cartón?'
                                : 'Seleccioná un cartón para continuar.'}
                        </p>

                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setAsignarA(null)}>
                                Cancelar
                            </Button>
                            <Button
                                variant="primary"
                                onClick={confirmarAsignacion}
                                disabled={!cartonElegido}
                            >
                                Confirmar asignación
                            </Button>
                        </div>
                    </Dialog>

                    {/* Modal quitar cartón (confirmación) */}
                    <Dialog
                        open={quitarA !== null}
                        onOpenChange={(abierto) => !abierto && setQuitarA(null)}
                        title="Quitar cartón"
                        description={
                            quitarA
                                ? `¿Quitar el cartón #${cartonQuitar ?? '?'} a ${quitarA.nombre}? El jugador quedará sin cartón asignado.`
                                : ''
                        }
                    >
                        <div className="flex justify-end gap-2 mt-6">
                            <Button variant="outline" onClick={() => setQuitarA(null)}>
                                Cancelar
                            </Button>
                            <Button variant="destructive" onClick={confirmarQuitar}>
                                Sí, quitar
                            </Button>
                        </div>
                    </Dialog>

                    {/* Modal eliminar jugador (confirmación) */}
                    <Dialog
                        open={jugadorEliminar !== null}
                        onOpenChange={(abierto) => !abierto && setJugadorEliminar(null)}
                        title="Eliminar jugador"
                        description={
                            jugadorEliminar
                                ? `¿Eliminar a ${jugadorEliminar.nombre}? Esta acción no se puede deshacer.`
                                : ''
                        }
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
