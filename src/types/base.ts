/**
 * Tipos base del dominio Bingo Jacinto (90 bolas).
 * Este archivo es el punto de partida para los tipos reutilizables.
 * 
 * Regla de vacios: el UNICO valor valido para una celda vacia es `null`.
 */

// =====================================================
// Tipos base del motor matemático
// =====================================================

export type NumeroBingo = number;
export type CeldaBingo = NumeroBingo | null;
export type FilaCarton = readonly CeldaBingo[];
export type MatrizCarton = readonly [FilaCarton, FilaCarton, FilaCarton];
export type RangoColumna = { readonly min: NumeroBingo; readonly max: NumeroBingo };

export type CodigoErrorMatriz =
  | 'DIMENSION'
  | 'CELDA_INVALIDA'
  | 'RANGO_COLUMNA'
  | 'TOTAL_NUMEROS'
  | 'FILA_INVALIDA'
  | 'COLUMNA_INVALIDA'
  | 'DUPLICADO'
  | 'ORDEN_COLUMNA';

export interface ErrorMatriz {
  readonly codigo: CodigoErrorMatriz;
  readonly mensaje: string;
  readonly fila?: number;
  readonly columna?: number;
}

export type ResultadoValidacion =
  | { readonly valida: true; readonly matriz: MatrizCarton }
  | { readonly valida: false; readonly errores: readonly ErrorMatriz[] };

export type TipoPremio = 'linea' | 'bingo';

export interface Ganador {
  readonly numero_carton: number;
  readonly tipo_premio: TipoPremio;
  readonly orden_bolilla: number;
}

export interface CartonParaEvaluar {
  readonly numero_carton: number;
  readonly matriz: MatrizCarton;
}

export interface EstadoCarton {
  readonly numero_carton: number;
  readonly aciertos: number;
  readonly faltantes_bingo: readonly NumeroBingo[];
  readonly linea: number | null;
  readonly bingo: boolean;
}

export interface EstadoLinea {
  readonly fila: number;
  readonly aciertos: number;
  readonly faltantes: readonly NumeroBingo[];
}

export interface ResultadoFaltantes {
  readonly bingo: readonly NumeroBingo[];
  readonly lineas: readonly EstadoLinea[];
}

export interface ResultadoSorteo {
  readonly bolillas: readonly NumeroBingo[];
  readonly ganadores: readonly Ganador[];
  readonly lineas: readonly Ganador[];
  readonly bingos: readonly Ganador[];
  readonly cartones: readonly EstadoCarton[];
}

export interface OpcionesCarton {
  readonly seed?: number;
  readonly numeroCarton?: number;
}

export interface OpcionesLote {
    readonly seed?: number;
    readonly numeroInicial?: number;
}

export type ConjuntoBolillas = readonly NumeroBingo[] | ReadonlySet<NumeroBingo>;

/** Carton listo para persistir (equivale a una fila de la tabla `cartones`). */
export interface CartonGenerado {
    readonly numero_carton: number;
    readonly matriz: MatrizCarton;
    /** Los 15 numeros en orden de lectura (fila por fila, de izquierda a derecha). */
    readonly numeros: readonly NumeroBingo[];
    /** SHA-256 hex de la serializacion canonica de la matriz. */
    readonly matriz_hash: string;
}

// =====================================================
// Tipos de base de datos (coinciden con migrations/0001_schema.sql)
// =====================================================

export interface Evento {
    id: string;
    organizador_id: string;
    nombre_evento: string;
    serie: string;
    numero_inicial: number;
    estado: 'borrador' | 'activo' | 'finalizado';
    creado_en: string;
}

export interface Carton {
    id: string;
    evento_id: string;
    numero_carton: number;
    matriz: string;
    matriz_hash: string;
    origen: 'generado' | 'ocr';
    estado_confianza_ocr: 'alta' | 'media' | 'baja' | null;
    confianza_ocr_porcentaje: number | null;
    codigo_qr: string | null;
    creado_en: string;
}

export interface Jugador {
    id: string;
    evento_id: string;
    nombre: string;
    contacto: string | null;
    carton_id: string | null;
    creado_en: string;
}

export interface Bolilla {
    id: string;
    evento_id: string;
    numero_bolilla: number;
    orden_salida: number;
    timestamp: string;
}

/**
 * Fila de la tabla `ganadores`.
 * El esquema NO guarda `numero_carton`: se resuelve por JOIN con `cartones`.
 */
export interface GanadorBD {
    id: string;
    evento_id: string;
    carton_id: string;
    tipo_premio: TipoPremio;
    orden_bolilla: number;
    timestamp: string;
}

export interface Organizador {
    id: string;
    user_id: string;
    nombre: string;
    email: string;
    creado_en: string;
}

// =====================================================
// Tipos para exportación PDF
// =====================================================

export interface CartonPagina {
    numero_carton: number;
    numeros: (NumeroBingo | null)[][];
    codigo_qr: string;
    serie: string;
    /** SHA-256 de la matriz; si viene, se imprime tal cual en el pie del cartón. */
    matriz_hash?: string;
}

export interface Hoja {
    hoja_numero: number;
    cartones: CartonPagina[];
}

// =====================================================
// Tipos para configuración del generador
// =====================================================

export interface ConfiguracionGenerador {
    cantidad_hojas: number;
    cantidad_cartones_por_hoja: number;
    borrar_anteriores: boolean;
    modo: 'acumulativo' | 'reemplazo';
}

// =====================================================
// Tipos para sorteo en vivo
// =====================================================

export interface BolillaSorteada {
    numero: number;
    orden: number;
}

export interface SorteoActivo {
    bolillas: BolillaSorteada[];
    esta_en_curso: boolean;
    ganador: TipoPremio | null;
}

// =====================================================
// Tipos para respuesta de API (sin datos sensibles)
// =====================================================

export interface CartonParaVerificar {
    id: string;
    numero_carton: number;
    serie: string;
    bolillas_sorteadas: number[];
    matrix_hash: string;
    existe: boolean;
}