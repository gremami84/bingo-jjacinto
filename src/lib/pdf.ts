/**
 * Generador de PDF A4 para cartones de bingo (6 por hoja: 2 columnas x 3 filas).
 *
 * Layout de cada cartón, en bandas que NUNCA se solapan:
 *   [ header: CARTÓN N° / SERIE ]   [ QR ]
 *   [ grilla 3x9 ]
 *   [ pie: hash ]
 */
import { jsPDF } from 'jspdf';
import type { CartonPagina, Hoja } from '../types';

// =====================================================
// GEOMETRÍA A4 (210 x 297 mm)
// =====================================================

// Márgenes de hoja
const MARGEN_IX = 10;   // mm
const MARGEN_SUP = 12;  // mm

// 2 columnas x 3 filas
const CARTONES_POR_HOJA = 6;
const COLUMNAS_HOJA = 2;

// Cartón: 92 x 88 mm  ->  10 + 92*2 + 6 = 200 mm de ancho (10 mm de margen derecho)
//                         12 + 88*3 + 4*2 = 284 mm de alto (13 mm libres al pie)
const ANCHO_CARTON = 92; // mm
const ALTO_CARTON = 88;  // mm

const SEPARACION_X = 6;  // mm
const SEPARACION_Y = 4;  // mm

// Bandas internas del cartón
const PADDING = 2.5;        // mm de aire interno
const HEADER_ALTO = 18.5;   // mm (arriba de la grilla)
const PIE_ALTO = 11.5;      // mm (debajo de la grilla)
const QR_SIZE = 13;         // mm

const SEPARADOR_X = 2;      // mm entre el texto de cabecera y el QR

// Grilla 3x9
const GRILLA_COLS = 9;
const GRILLA_FILAS = 3;
const GRILLA_ANCHO = ANCHO_CARTON - PADDING * 2;                 // 87 mm
const GRILLA_ALTO = ALTO_CARTON - HEADER_ALTO - PIE_ALTO;        // 58 mm
const CELDA_ANCHO = GRILLA_ANCHO / GRILLA_COLS;                  // 9.67 mm
const CELDA_ALTO = GRILLA_ALTO / GRILLA_FILAS;                   // 19.33 mm

/** Convierte puntos tipográficos a milímetros (1 pt = 0.3528 mm). */
const PT_A_MM = 0.3528;

/** Cada cuántos cartones se cede el hilo para que la UI siga respondiendo. */
const CARTONES_POR_CESION = 24;

export interface OpcionesPDF {
    /** Avance del render: cartones dibujados sobre el total. */
    onProgreso?: (hechos: number, total: number) => void;
}

/**
 * Genera un PDF con las hojas de bingo en A4.
 * Cada hoja contiene hasta 6 cartones (2 columnas x 3 filas).
 * Cede el hilo cada 24 cartones para no congelar la pestaña en lotes grandes.
 */
export async function generarPDFBingo(hojas: Hoja[], opciones: OpcionesPDF = {}): Promise<Blob> {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    const total = hojas.reduce((suma, hoja) => suma + hoja.cartones.length, 0);
    opciones.onProgreso?.(0, total);

    let cartonesDibujados = 0;
    let desdeUltimaCesion = 0;

    for (const hoja of hojas) {
        for (const carton of hoja.cartones) {
            // Posición dentro de la hoja: se calcula SIEMPRE con el módulo,
            // para que la hoja 2+ vuelva a empezar en fila 0.
            const indiceEnHoja = cartonesDibujados % CARTONES_POR_HOJA;

            if (cartonesDibujados > 0 && indiceEnHoja === 0) {
                doc.addPage();
            }

            const fila = Math.floor(indiceEnHoja / COLUMNAS_HOJA);
            const columna = indiceEnHoja % COLUMNAS_HOJA;

            const x = MARGEN_IX + columna * (ANCHO_CARTON + SEPARACION_X);
            const y = MARGEN_SUP + fila * (ALTO_CARTON + SEPARACION_Y);

            dibujarCarton(doc, carton, x, y);
            cartonesDibujados++;
            desdeUltimaCesion++;

            if (desdeUltimaCesion >= CARTONES_POR_CESION && cartonesDibujados < total) {
                desdeUltimaCesion = 0;
                opciones.onProgreso?.(cartonesDibujados, total);
                await new Promise<void>((resolver) => setTimeout(resolver, 0));
            }
        }
    }

    opciones.onProgreso?.(total, total);
    const serieDocumento = hojas[0]?.cartones[0]?.serie ?? 'S/N';
    dibujarCabecerasDePagina(doc, serieDocumento);
    dibujarPiesDePagina(doc);

    return doc.output('blob');
}

/**
 * Dibuja un cartón completo en la posición indicada (esquina superior izquierda).
 */
function dibujarCarton(doc: jsPDF, carton: CartonPagina, x: number, y: number): void {
    // --- Marco del cartón ---
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(23, 23, 23);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, y, ANCHO_CARTON, ALTO_CARTON, 1.5, 1.5, 'FD');

    // --- Banda de encabezado (fondo suave) + hairline dorado ---
    doc.setFillColor(247, 248, 250);
    doc.rect(x + 0.6, y + 0.6, ANCHO_CARTON - 1.2, HEADER_ALTO - 0.6, 'F');
    doc.setDrawColor(245, 166, 35);
    doc.setLineWidth(0.5);
    doc.line(x + 0.6, y + HEADER_ALTO, x + ANCHO_CARTON - 0.6, y + HEADER_ALTO);

    // --- Banda 1: encabezado (texto a la izquierda) ---
    const textoX = x + PADDING;
    // El texto no puede invadir la columna del QR.
    const textoAnchoMax = ANCHO_CARTON - PADDING * 2 - QR_SIZE - SEPARADOR_X;

    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setCharSpace(0.18);
    doc.text(`CARTÓN N° ${carton.numero_carton}`, textoX, y + 7);
    doc.setCharSpace(0);

    // Serie completa: se ajusta el tamaño de fuente hasta que entre, nunca se corta.
    const textoSerie = `SERIE ${carton.serie}`;
    doc.setFont('helvetica', 'normal');
    const tamSerie = ajustarFuente(doc, textoSerie, textoAnchoMax, 6.2, 4.2);
    doc.setFontSize(tamSerie);
    doc.setTextColor(90, 96, 106);
    doc.text(textoSerie, textoX, y + 7 + tamSerie * PT_A_MM + 1.7);

    // --- Banda 2: QR (columna derecha del encabezado) ---
    const qrX = x + ANCHO_CARTON - PADDING - QR_SIZE;
    const qrY = y + PADDING;
    const QR_RADIO = 1.2;

    if (carton.codigo_qr) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(205, 205, 205);
        doc.setLineWidth(0.3);
        doc.roundedRect(qrX, qrY, QR_SIZE, QR_SIZE, QR_RADIO, QR_RADIO, 'FD');
        try {
            doc.addImage(
                carton.codigo_qr,
                'PNG',
                qrX + 0.75,
                qrY + 0.75,
                QR_SIZE - 1.5,
                QR_SIZE - 1.5
            );
        } catch {
            // Si el data URL viene corrupto, no rompemos la exportación entera.
            doc.setFontSize(4);
            doc.setTextColor(150, 150, 150);
            doc.text('QR', qrX + QR_SIZE / 2, qrY + QR_SIZE / 2, { align: 'center' });
        }
    }

    // --- Banda 3: grilla 3x9 (celdas redondeadas, como en pantalla) ---
    const grillaX = x + PADDING;
    const grillaY = y + HEADER_ALTO;

    const GAP_CELDA = 0.4;
    const RADIO_CELDA = 0.7;
    const ANCHO_CELDA = CELDA_ANCHO - GAP_CELDA;
    const ALTO_CELDA = CELDA_ALTO - GAP_CELDA;
    const TAM_NUMERO = 10.5;

    for (let fila = 0; fila < GRILLA_FILAS; fila++) {
        for (let col = 0; col < GRILLA_COLS; col++) {
            const celdaX = grillaX + col * CELDA_ANCHO + GAP_CELDA / 2;
            const celdaY = grillaY + fila * CELDA_ALTO + GAP_CELDA / 2;

            const numero = carton.numeros[fila]?.[col];
            const vacia = numero === null || numero === undefined;

            // Vacías: tinte gris muy suave (igual que la pantalla); llenas: blanco.
            doc.setFillColor(vacia ? 242 : 255, vacia ? 244 : 255, vacia ? 247 : 255);
            doc.setDrawColor(182, 188, 198);
            doc.setLineWidth(0.3);
            doc.roundedRect(celdaX, celdaY, ANCHO_CELDA, ALTO_CELDA, RADIO_CELDA, RADIO_CELDA, 'FD');

            if (vacia) continue;

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(TAM_NUMERO);
            doc.setTextColor(0, 0, 0);

            const texto = String(numero);
            // Centrado real: se compensa el ancho del texto y la altura de la línea.
            const anchoTexto = doc.getTextWidth(texto);
            doc.text(
                texto,
                celdaX + (ANCHO_CELDA - anchoTexto) / 2,
                celdaY + ALTO_CELDA / 2 + (TAM_NUMERO * PT_A_MM) / 3
            );
        }
    }

    // --- Banda 4: pie con el hash real de la matriz ---
    const pieY = y + ALTO_CARTON - 4.5;

    doc.setDrawColor(205, 205, 205);
    doc.setLineWidth(0.2);
    doc.line(x + PADDING, pieY - 3.2, x + ANCHO_CARTON - PADDING, pieY - 3.2);

    const hash = (carton.matriz_hash ?? hashDeNumeros(carton)).slice(0, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.6);
    doc.setTextColor(125, 125, 125);
    doc.text(`Hash: ${hash}`, x + PADDING, pieY);

    const marca = 'BINGO JACINTO';
    doc.setFontSize(4.6);
    doc.text(marca, x + ANCHO_CARTON - PADDING, pieY, { align: 'right' });

    // --- Marcas de corte discretas (fuera del marco, ayudan a recortar) ---
    dibujarMarcasDeCorte(doc, x, y);
}

/** Marcas de corte de 2 mm separadas 1,2 mm de cada esquina del cartón. */
function dibujarMarcasDeCorte(doc: jsPDF, x: number, y: number): void {
    const separacion = 1.2;
    const largo = 2;
    const derecha = x + ANCHO_CARTON;
    const abajo = y + ALTO_CARTON;

    doc.setDrawColor(160, 160, 160);
    doc.setLineWidth(0.15);

    const esquinas: Array<[number, number, number, number]> = [
        [x, y, -1, -1],
        [derecha, y, 1, -1],
        [x, abajo, -1, 1],
        [derecha, abajo, 1, 1],
    ];

    for (const [cx, cy, sx, sy] of esquinas) {
        // Segmento horizontal
        doc.line(cx + sx * separacion, cy + sy * separacion, cx + sx * (separacion + largo), cy + sy * separacion);
        // Segmento vertical
        doc.line(cx + sx * separacion, cy + sy * separacion, cx + sx * separacion, cy + sy * (separacion + largo));
    }
}

/**
 * Reduce el tamaño de fuente hasta que el texto entre en `anchoMax` (mm).
 * Devuelve el tamaño final en puntos.
 */
function ajustarFuente(
    doc: jsPDF,
    texto: string,
    anchoMax: number,
    tamInicial: number,
    tamMinimo: number
): number {
    let tam = tamInicial;
    doc.setFontSize(tam);
    while (doc.getTextWidth(texto) > anchoMax && tam > tamMinimo) {
        tam -= 0.25;
        doc.setFontSize(tam);
    }
    return tam;
}

/** Respaldo cuando el cartón no trae matriz_hash: resumen legible de sus números. */
function hashDeNumeros(carton: CartonPagina): string {
    return carton.numeros
        .flat()
        .filter((n): n is number => n !== null && n !== undefined)
        .join('-');
}

/** Numera las hojas al pie ("Hoja 1 de N"). */
function dibujarPiesDePagina(doc: jsPDF): void {
    const totalPaginas = doc.getNumberOfPages();

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
        doc.setPage(pagina);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.setTextColor(140, 140, 140);
        doc.text(`Hoja ${pagina} de ${totalPaginas}`, 105, 293, { align: 'center' });
    }
}

/** Cabecera de cada hoja: marca, serie y paginación (5,5-6 pt, gris suave). */
function dibujarCabecerasDePagina(doc: jsPDF, serie: string): void {
    const totalPaginas = doc.getNumberOfPages();
    const titulo = `BINGO JACINTO · SERIE ${serie}`;

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
        doc.setPage(pagina);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(90, 96, 106);
        doc.text(titulo, MARGEN_IX, 7);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(150, 150, 150);
        doc.text(`Hoja ${pagina} de ${totalPaginas}`, 200, 7, { align: 'right' });
    }
}

/** Cantidad de hojas A4 necesarias para una cantidad de cartones. */
export function calcularHojas(cantidadCartones: number): number {
    return Math.ceil(cantidadCartones / CARTONES_POR_HOJA);
}

/** Posiciones (mm) de los 6 cartones dentro de una hoja. */
export function calcularPosicionesCartones(): Array<{ x: number; y: number }> {
    return Array.from({ length: CARTONES_POR_HOJA }, (_, i) => ({
        x: MARGEN_IX + (i % COLUMNAS_HOJA) * (ANCHO_CARTON + SEPARACION_X),
        y: MARGEN_SUP + Math.floor(i / COLUMNAS_HOJA) * (ALTO_CARTON + SEPARACION_Y),
    }));
}
