/**
 * Tipos extendidos de la Fase 3.
 * Re-exporta desde base.ts para compatibilidad hacia atrás.
 */
export type {
    NumeroBingo,
    CeldaBingo,
    MatrizCarton,    RangoColumna,
    Ganador,
    ResultadoSorteo,
    EstadoCarton,
    TipoPremio,
    ResultadoValidacion,
    ErrorMatriz,
    CodigoErrorMatriz,
    OpcionesCarton,
    OpcionesLote,
    ConjuntoBolillas,
    Evento,
    Carton,
    Jugador,
    Bolilla,
    GanadorBD,
    Organizador,
    CartonPagina,
    Hoja,
    ConfiguracionGenerador,
    BolillaSorteada,
    SorteoActivo,
    CartonParaVerificar,
    EstadoLinea,
    ResultadoFaltantes,
    CartonParaEvaluar,
    CartonGenerado,
} from './base';

// Tipos del flujo de Carga + OCR
export type {
    CeldaRevision,
    CartonRevision,
    FaseOCR,
    ProgresoOCR,
    ResultadoGuardado,
    NivelConfianzaOCR,
} from './ocr';