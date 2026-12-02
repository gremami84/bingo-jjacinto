/**
 * Validador de cartones: detección de línea, bingo, faltantes y evaluación masiva
 * contra un sorteo. Todo puro, sin efectos laterales.
 */
import type {
  ConjuntoBolillas,
  EstadoCarton,
  EstadoLinea,
  Ganador,
  MatrizCarton,
  NumeroBingo,
  ResultadoFaltantes,
  ResultadoSorteo,
} from '../../types';
import { FILAS, NUMEROS_POR_FILA, extraerNumeros } from './matriz';

/** Convierte `ConjuntoBolillas` a `Set<number>` para O(1) de lookup. */
function aConjunto(bolillas: ConjuntoBolillas): ReadonlySet<NumeroBingo> {
  return bolillas instanceof Set ? bolillas : new Set(bolillas);
}

/** Devuelve el índice de la primera fila completa (0..2) o null. */
export function tieneLinea(matriz: MatrizCarton, bolillas: ConjuntoBolillas): number | null {
  const sorteadas = aConjunto(bolillas);
  for (let f = 0; f < FILAS; f += 1) {
    let completa = true;
    for (let c = 0; c < matriz[f].length; c += 1) {
      const celda = matriz[f][c];
      if (celda !== null && !sorteadas.has(celda)) {
        completa = false;
        break;
      }
    }
    if (completa) return f;
  }
  return null;
}

/** `true` si los 15 números del cartón están en `bolillas`. */
export function tieneBingo(matriz: MatrizCarton, bolillas: ConjuntoBolillas): boolean {
  const sorteadas = aConjunto(bolillas);
  for (const fila of matriz) {
    for (const celda of fila) {
      if (celda !== null && !sorteadas.has(celda)) return false;
    }
  }
  return true;
}

/** Números que faltan para completar línea (por fila) y bingo. */
export function obtenerFaltantes(matriz: MatrizCarton, bolillas: ConjuntoBolillas): ResultadoFaltantes {
  const sorteadas = aConjunto(bolillas);
  const lineas: EstadoLinea[] = [];
  const faltantesBingo: NumeroBingo[] = [];

  for (let f = 0; f < FILAS; f += 1) {
    const faltantesFila: NumeroBingo[] = [];
    for (const celda of matriz[f]) {
      if (celda !== null && !sorteadas.has(celda)) {
        faltantesFila.push(celda);
        faltantesBingo.push(celda);
      }
    }
    lineas.push({
      fila: f,
      aciertos: NUMEROS_POR_FILA - faltantesFila.length,
      faltantes: faltantesFila,
    });
  }

  return { bingo: faltantesBingo.sort((a, b) => a - b), lineas };
}

/** Evalúa una colección de cartones contra una secuencia de bolillas sorteadas. */
export function evaluarCartonesContraSorteo(
  cartones: ReadonlyArray<{ readonly numero_carton: number; readonly matriz: MatrizCarton }>,
  bolillas: ReadonlyArray<NumeroBingo>,
): ResultadoSorteo {
  // Índice inverso: número -> { carton, fila } para cada celda.
  // Esto hace la evaluación O(bolillas * aciertos) en lugar de O(cartones * 90).
  const indice = new Map<NumeroBingo, Array<{ carton: number; fila: number }>>();

  for (const { numero_carton, matriz } of cartones) {
    for (let f = 0; f < FILAS; f += 1) {
      for (const celda of matriz[f]) {
        if (celda !== null) {
          const arr = indice.get(celda) ?? [];
          arr.push({ carton: numero_carton, fila: f });
          indice.set(celda, arr);
        }
      }
    }
  }

  const estadoCartones = new Map<number, {
    aciertos: number;
    faltantesBingo: Set<NumeroBingo>;
    linea: number | null;
    lineaRegistrada: boolean;
  }>();

  for (const { numero_carton, matriz } of cartones) {
    const numeros = extraerNumeros(matriz);
    estadoCartones.set(numero_carton, {
      aciertos: 0,
      faltantesBingo: new Set(numeros),
      linea: null,
      lineaRegistrada: false,
    });
  }

  const ganadores: Ganador[] = [];
  const lineas: Ganador[] = [];
  const bingos: Ganador[] = [];
  const bolillasValidas: NumeroBingo[] = [];

  for (let orden = 0; orden < bolillas.length; orden += 1) {
    const bolilla = bolillas[orden];
    if (bolillasValidas.includes(bolilla)) continue; // ignora duplicados en la entrada
    bolillasValidas.push(bolilla);

    const afectados = indice.get(bolilla);
    if (afectados === undefined) continue;

    for (const { carton, fila } of afectados) {
      const estado = estadoCartones.get(carton);
      if (estado === undefined) continue;

      estado.aciertos += 1;
      estado.faltantesBingo.delete(bolilla);

      // ¿Esta bolilla completa la fila?
      if (!estado.lineaRegistrada) {
        let filaCompleta = true;
        const matrizCarton = cartones.find((c) => c.numero_carton === carton)!.matriz;
        for (const celda of matrizCarton[fila]) {
          if (celda !== null && !bolillasValidas.includes(celda)) {
            filaCompleta = false;
            break;
          }
        }
        if (filaCompleta) {
          estado.linea = fila;
          estado.lineaRegistrada = true;
          const g: Ganador = { numero_carton: carton, tipo_premio: 'linea', orden_bolilla: orden + 1 };
          ganadores.push(g);
          lineas.push(g);
        }
      }

      // ¿Bingo?
      if (estado.faltantesBingo.size === 0 && !bingos.some((g) => g.numero_carton === carton)) {
        const g: Ganador = { numero_carton: carton, tipo_premio: 'bingo', orden_bolilla: orden + 1 };
        ganadores.push(g);
        bingos.push(g);
      }
    }
  }

  // Construir EstadoCarton[] para el resultado.
  const cartonesResultado: EstadoCarton[] = [];
  for (const { numero_carton, matriz } of cartones) {
    const estado = estadoCartones.get(numero_carton)!;
    const faltantes = obtenerFaltantes(matriz, bolillasValidas);
    cartonesResultado.push({
      numero_carton,
      aciertos: estado.aciertos,
      faltantes_bingo: faltantes.bingo,
      linea: estado.linea,
      bingo: estado.faltantesBingo.size === 0,
    });
  }

  return {
    bolillas: bolillasValidas,
    ganadores,
    lineas,
    bingos,
    cartones: cartonesResultado,
  };
}