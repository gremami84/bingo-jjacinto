/** Generador de PDF para hojas de bingo A4 */
import { jsPDF } from 'jspdf';
import type { CartonPagina, Hoja } from '../types';

// Cartón individual dimensions
const ANCHO_CARTON = 90; // cells x 10px + margins
const ALTO_CARTON = 150;

// Grid: 3 filas x 2 columnas de cartones por hoja (6 total)
const CARTONES_POR_HOJA = 6;
const FILAS_HOJA = 3;
const COLUMNAS_HOJA = 2;

// Celdas: 9 columnas x 3 filas
const TAM_CELDA_ANCHO = 8;
const TAM_CELDA_ALTO = 35;

// Margen para impresión
const MARGEN_IX = 20;
const MARGEN_SUP = 40;

/**
 * Genera un PDF con las hojas de bingo.
 * Cada hoja contiene 6 cartones en formato A4.
 */
export async function generarPDFBingo(hojas: Hoja[]): Promise<Blob> {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    let xOffset = MARGEN_SUP;
    let yOffset = MARGEN_IX;
    let cartonEnHoja = 0;

    for (const hoja of hojas) {
        // Nueva página si es necesario
        if (cartonEnHoja > 0 && cartonEnHoja % CARTONES_POR_HOJA === 0) {
            doc.addPage();
            xOffset = MARGEN_SUP;
            yOffset = MARGEN_IX;
        }

        for (const carton of hoja.cartones) {
            dibujarCarton(doc, carton, xOffset, yOffset);
            cartonEnHoja++;

            // Avanzar a siguiente posición (grid 3x1 vertical)
            if (cartonEnHoja % COLUMNAS_HOJA === 0) {
                const filaIdx = Math.floor(cartonEnHoja / CARTONES_POR_HOJA) % FILAS_HOJA;
                xOffset = MARGEN_SUP + (filaIdx * (ALTO_CARTON + 5));
                yOffset = MARGEN_IX + ((Math.floor((cartonEnHoja - 1) / COLUMNAS_HOJA)) * (ALTO_CARTON + 5));
            } else {
                xOffset += ANCHO_CARTON + 15;
            }
        }

        // Reset para siguiente hoja
        if (cartonEnHoja % CARTONES_POR_HOJA === 0) {
            xOffset = MARGEN_IX;
            yOffset = MARGEN_SUP;
        }
    }

    return doc.output('blob');
}

/**
 * Dibuja un cartón individual en la posición especificada.
 */
function dibujarCarton(
    doc: jsPDF,
    carton: CartonPagina,
    x: number,
    y: number
): void {
    // Fondo del cartón
    doc.setFillColor(255, 255, 255);
    doc.rect(x, y, ANCHO_CARTON, ALTO_CARTON, 'F');

    // Borde
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.5);
    doc.rect(x, y, ANCHO_CARTON, ALTO_CARTON, 'S');

    // Numero de cartón
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`CARTON N° ${carton.numero_carton}`, x + 2, y + 5);

    // Serie
    doc.setFontSize(6);
    doc.text(`SERIE ${carton.serie}`, x + ANCHO_CARTON - 35, y + 8);

    // Grid de celdas
    const startX = x + 5;
    const startY = y + 15;

    for (let fila = 0; fila < 3; fila++) {
        for (let col = 0; col < 9; col++) {
            const cellX = startX + col * TAM_CELDA_ANCHO;
            const cellY = startY + fila * TAM_CELDA_ALTO;

            // Borde de celda
            doc.setDrawColor(180, 180, 180);
            doc.setLineWidth(0.3);
            doc.rect(cellX, cellY, TAM_CELDA_ANCHO, TAM_CELDA_ALTO, 'S');

            // Numero o vacio
            const numero = carton.numeros[fila]?.[col];
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(0, 0, 0);

            if (numero !== null) {
                doc.text(String(numero), cellX + TAM_CELDA_ANCHO / 2 - 2, cellY + TAM_CELDA_ALTO / 2 + 3);
            }
        }
    }
}