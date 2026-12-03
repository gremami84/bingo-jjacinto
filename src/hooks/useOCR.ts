/**
 * Orquestador del flujo de Carga + OCR (4 niveles):
 * N1 cargar archivos · N2 segmentar hojas · N3 OCR + mapeo · N4 revisión y guardado.
 */
import { useCallback, useState } from 'react';
import { calcularCartones, refinarPorProyeccion, SEGMENTACION_POR_DEFECTO, type OpcionesSegmentacion } from '../lib/ocr/segmentacion';
import {
    aMatriz,
    estadoConfianza,
    mapearPalabras,
    promedioConfianza,
} from '../lib/ocr/mapeo';
import { binarizar, cargarImagenEnCanvas, perfilOscuro, recortarCanvas } from '../lib/ocr/preprocesado';
import { esImagen, esPDF, rasterizarPDF } from '../lib/ocr/pdf';
import { liberarWorker, reconocerPalabras, describirEstadoMotor } from '../lib/ocr/tesseract';
import { guardarCartonesOCR, siguienteNumeroCarton } from '../lib/ocr/persistencia';
import { validarMatriz } from '../lib/math/matriz';
import type {
    CartonRevision,
    CeldaRevision,
    FaseOCR,
    ProgresoOCR,
    ResultadoGuardado,
} from '../types/ocr';

/** Errores de validación (motor) de una matriz leída. */
function erroresDeMatriz(celdas: readonly CeldaRevision[][]): string[] {
    const validacion = validarMatriz(aMatriz(celdas));
    if (validacion.valida) return [];
    return validacion.errores.map((error) => `${error.codigo}: ${error.mensaje}`);
}

function redondearConfianza(celdas: readonly CeldaRevision[][]): number {
    return promedioConfianza(celdas);
}

/**
 * Recorta los márgenes blancos de la hoja usando los perfiles de píxeles.
 * Si el recorte es sospechoso (más chico que la mitad de la imagen) se
 * devuelve la hoja original: es más seguro NO recortar.
 */
function recortarMargenesBlancos(hoja: HTMLCanvasElement): HTMLCanvasElement {
    const filas = refinarPorProyeccion(perfilOscuro(hoja, 'filas'));
    const columnas = refinarPorProyeccion(perfilOscuro(hoja, 'columnas'));

    if (!filas || !columnas) return hoja;

    const ancho = columnas.fin - columnas.inicio + 1;
    const alto = filas.fin - filas.inicio + 1;

    if (ancho < hoja.width * 0.5 || alto < hoja.height * 0.5) return hoja;
    if (ancho >= hoja.width - 2 && alto >= hoja.height - 2) return hoja;

    return recortarCanvas(hoja, {
        x: columnas.inicio,
        y: filas.inicio,
        width: ancho,
        height: alto,
    });
}

interface UseOCRResultado {
    fase: FaseOCR;
    procesando: boolean;
    progreso: ProgresoOCR;
    /** Estado del motor OCR (descarga del modelo, reconocimiento, etc.). */
    motor: string | null;
    archivos: File[];
    cartones: CartonRevision[];
    numeroInicial: number;
    opciones: Required<OpcionesSegmentacion>;
    binarizarActivo: boolean;
    error: string | null;
    mensaje: string | null;
    resultado: ResultadoGuardado | null;
    agregarArchivos: (lista: FileList | File[]) => void;
    quitarArchivo: (indice: number) => void;
    limpiar: () => void;
    procesar: () => Promise<void>;
    editarCelda: (id: string, fila: number, columna: number, texto: string) => void;
    alternarIncluir: (id: string) => void;
    limpiarCarton: (id: string) => void;
    cambiarNumeroInicial: (valor: string) => void;
    setOpcion: (clave: keyof OpcionesSegmentacion, valor: number) => void;
    alternarBinarizar: () => void;
    guardar: () => Promise<void>;
    descartarGuardados: () => void;
}

export function useOCR(eventoId: string | null): UseOCRResultado {
    const [fase, setFase] = useState<FaseOCR>('idle');
    const [progreso, setProgreso] = useState<ProgresoOCR>({ actual: 0, total: 0, detalle: '' });
    const [motor, setMotor] = useState<string | null>(null);
    const [archivos, setArchivos] = useState<File[]>([]);
    const [cartones, setCartones] = useState<CartonRevision[]>([]);
    const [numeroInicial, setNumeroInicial] = useState(1);
    const [opciones, setOpciones] = useState<Required<OpcionesSegmentacion>>({
        ...SEGMENTACION_POR_DEFECTO,
    });
    const [binarizarActivo, setBinarizarActivo] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [mensaje, setMensaje] = useState<string | null>(null);
    const [resultado, setResultado] = useState<ResultadoGuardado | null>(null);

    const procesando =
        fase === 'preparando' || fase === 'segmentando' || fase === 'ocr' || fase === 'guardando';

    const agregarArchivos = useCallback((lista: FileList | File[]) => {
        const nuevos = Array.from(lista);
        if (nuevos.length === 0) return;

        setArchivos((prev) => [...prev, ...nuevos]);
        setError(null);
        setMensaje(null);
        setResultado(null);
    }, []);

    const quitarArchivo = useCallback((indice: number) => {
        setArchivos((prev) => prev.filter((_, i) => i !== indice));
    }, []);

    const limpiar = useCallback(() => {
        setArchivos([]);
        setCartones([]);
        setFase('idle');
        setProgreso({ actual: 0, total: 0, detalle: '' });
        setMotor(null);
        setError(null);
        setMensaje(null);
        setResultado(null);
        void liberarWorker();
    }, []);

    const setOpcion = useCallback((clave: keyof OpcionesSegmentacion, valor: number) => {
        setOpciones((prev) => ({ ...prev, [clave]: valor }));
    }, []);

    const alternarBinarizar = useCallback(() => {
        setBinarizarActivo((prev) => !prev);
    }, []);

    const cambiarNumeroInicial = useCallback((valor: string) => {
        const limpio = valor.replace(/\D/g, '');
        if (limpio === '') {
            setNumeroInicial(1);
            return;
        }
        const numero = Number.parseInt(limpio, 10);
        setNumeroInicial(Number.isFinite(numero) && numero > 0 ? numero : 1);
    }, []);

    const procesar = useCallback(async () => {
        if (!eventoId) {
            setError('Seleccioná un evento activo antes de procesar.');
            return;
        }
        if (archivos.length === 0) {
            setError('Agregá al menos una imagen o un PDF.');
            return;
        }

        setError(null);
        setMensaje(null);
        setResultado(null);
        setCartones([]);

        try {
            // ---------- N1: lectura de archivos ----------
            setFase('preparando');
            const hojas: HTMLCanvasElement[] = [];

            for (let i = 0; i < archivos.length; i += 1) {
                const archivo = archivos[i];
                setProgreso({
                    actual: i + 1,
                    total: archivos.length,
                    detalle: `Leyendo ${archivo.name}…`,
                });

                if (esPDF(archivo)) {
                    const paginas = await rasterizarPDF(archivo);
                    hojas.push(...paginas);
                } else if (esImagen(archivo)) {
                    hojas.push(await cargarImagenEnCanvas(archivo));
                } else {
                    setError(`Formato no soportado: ${archivo.name}`);
                }
            }

            if (hojas.length === 0) {
                setError('No se pudo leer ninguna hoja de los archivos cargados.');
                setFase('idle');
                return;
            }

            // ---------- N2 + N3: segmentación y OCR ----------
            const columnas = opciones.columnas ?? 2;
            const filas = opciones.filas ?? 3;
            const totalEstimado = hojas.length * columnas * filas;
            const revisiones: CartonRevision[] = [];
            let hechos = 0;

            for (let h = 0; h < hojas.length; h += 1) {
                const hoja = hojas[h];

                setFase('segmentando');
                setProgreso({
                    actual: hechos,
                    total: totalEstimado,
                    detalle: `Preparando hoja ${h + 1} de ${hojas.length}…`,
                });

                if (binarizarActivo) binarizar(hoja);

                const hojaLista = recortarMargenesBlancos(hoja);
                const rectangulos = calcularCartones(hojaLista.width, hojaLista.height, opciones);

                for (let r = 0; r < rectangulos.length; r += 1) {
                    setFase('ocr');
                    setProgreso({
                        actual: hechos,
                        total: totalEstimado,
                        detalle: `OCR hoja ${h + 1} · cartón ${r + 1}`,
                    });

                    const recorte = recortarCanvas(hojaLista, rectangulos[r]);

                    let palabras = await reconocerPalabras(recorte, {
                        psm: '6',
                        onProgreso: (estado, avance) =>
                            setMotor(describirEstadoMotor(estado, avance)),
                    });
                    let mapeo = mapearPalabras(palabras, recorte.width, recorte.height);

                    // Fallback: si faltan celdas, se reintenta en modo disperso y se fusiona.
                    if (mapeo.asignadas < 15) {
                        const extra = await reconocerPalabras(recorte, {
                            psm: '11',
                            onProgreso: (estado, avance) =>
                                setMotor(describirEstadoMotor(estado, avance)),
                        });
                        if (extra.length > 0) {
                            palabras = [...palabras, ...extra];
                            mapeo = mapearPalabras(palabras, recorte.width, recorte.height);
                        }
                    }

                    setMotor(null);

                    const confianza = redondearConfianza(mapeo.celdas);

                    revisiones.push({
                        id: `${h}-${r}-${Date.now()}`,
                        hoja: h + 1,
                        posicion: r + 1,
                        celdas: mapeo.celdas,
                        confianza,
                        estado: estadoConfianza(confianza),
                        errores: erroresDeMatriz(mapeo.celdas),
                        incluir: mapeo.asignadas >= 10,
                    });

                    hechos += 1;
                }
            }

            // ---------- N4: preparar revisión ----------
            const siguiente = await siguienteNumeroCarton(eventoId);
            setNumeroInicial(siguiente);
            setCartones(revisiones);
            setFase('revision');
            setProgreso({ actual: hechos, total: totalEstimado, detalle: 'Revisión' });
            setMensaje(
                `Se detectaron ${revisiones.length} cartones. Corregí las celdas marcadas y guardá.`
            );
        } catch (e) {
            console.error('Error en el flujo OCR:', e);
            setMotor(null);
            setError(e instanceof Error ? e.message : 'Error inesperado procesando las hojas.');
            setFase('idle');
        }
    }, [archivos, binarizarActivo, eventoId, opciones]);

    const editarCelda = useCallback((id: string, fila: number, columna: number, texto: string) => {
        setCartones((prev) =>
            prev.map((carton) => {
                if (carton.id !== id) return carton;

                const limpio = texto.replace(/\D/g, '').slice(0, 2);
                const numero = limpio === '' ? null : Number.parseInt(limpio, 10);
                const valor = numero !== null && numero >= 1 && numero <= 90 ? numero : null;

                const celdas = carton.celdas.map((filaCeldas, indiceFila) =>
                    filaCeldas.map((celda, indiceColumna) =>
                        indiceFila === fila && indiceColumna === columna
                            ? { valor, confianza: valor === null ? 0 : 100 }
                            : celda
                    )
                );

                const confianza = redondearConfianza(celdas);

                return {
                    ...carton,
                    celdas,
                    confianza,
                    estado: estadoConfianza(confianza),
                    errores: erroresDeMatriz(celdas),
                };
            })
        );
    }, []);

    const alternarIncluir = useCallback((id: string) => {
        setCartones((prev) =>
            prev.map((carton) => (carton.id === id ? { ...carton, incluir: !carton.incluir } : carton))
        );
    }, []);

    const limpiarCarton = useCallback((id: string) => {
        setCartones((prev) =>
            prev.map((carton) => {
                if (carton.id !== id) return carton;

                const celdas = carton.celdas.map((fila) =>
                    fila.map(() => ({ valor: null, confianza: 0 }))
                );

                return {
                    ...carton,
                    celdas,
                    confianza: 0,
                    estado: 'baja' as const,
                    errores: erroresDeMatriz(celdas),
                };
            })
        );
    }, []);

    const guardar = useCallback(async () => {
        if (!eventoId) {
            setError('Seleccioná un evento activo antes de guardar.');
            return;
        }

        const incluidos = cartones.filter((carton) => carton.incluir && carton.errores.length === 0);

        if (incluidos.length === 0) {
            setError('No hay cartones válidos seleccionados para guardar.');
            return;
        }

        setError(null);
        setMensaje(null);
        setFase('guardando');

        try {
            const guardado = await guardarCartonesOCR(
                eventoId,
                incluidos.map((carton) => ({
                    matriz: aMatriz(carton.celdas),
                    confianza: carton.confianza,
                    estado: carton.estado,
                })),
                numeroInicial
            );

            setResultado(guardado);
            setFase('listo');

            const idsGuardados = new Set(incluidos.map((carton) => carton.id));
            setCartones((prev) => prev.filter((carton) => !idsGuardados.has(carton.id)));

            setMensaje(
                `Guardados ${guardado.insertados} cartón(es). Duplicados: ${guardado.duplicados}. ` +
                    (guardado.errores.length > 0 ? `Errores: ${guardado.errores.length}.` : '')
            );

            const siguiente = await siguienteNumeroCarton(eventoId);
            setNumeroInicial(siguiente);
        } catch (e) {
            console.error('Error guardando cartones OCR:', e);
            setError(e instanceof Error ? e.message : 'No se pudieron guardar los cartones.');
            setFase('revision');
        }
    }, [cartones, eventoId, numeroInicial]);

    const descartarGuardados = useCallback(() => {
        setResultado(null);
        setMensaje(null);
        setFase(cartones.length > 0 ? 'revision' : 'idle');
    }, [cartones.length]);

    return {
        fase,
        procesando,
        progreso,
        motor,
        archivos,
        cartones,
        numeroInicial,
        opciones,
        binarizarActivo,
        error,
        mensaje,
        resultado,
        agregarArchivos,
        quitarArchivo,
        limpiar,
        procesar,
        editarCelda,
        alternarIncluir,
        limpiarCarton,
        cambiarNumeroInicial,
        setOpcion,
        alternarBinarizar,
        guardar,
        descartarGuardados,
    };
}
