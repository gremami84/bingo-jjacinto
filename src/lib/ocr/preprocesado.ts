/** Preprocesado de imágenes en Canvas para mejorar el OCR. */
import type { Rect } from './segmentacion';

function contexto(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo obtener el contexto 2D del canvas');
    return ctx;
}

export function crearCanvas(ancho: number, alto: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(ancho));
    canvas.height = Math.max(1, Math.round(alto));
    return canvas;
}

/** Dibuja la fuente escalada a `maxAncho` px de ancho (mantiene proporción). */
export function escalarA(
    fuente: CanvasImageSource,
    anchoOrigen: number,
    altoOrigen: number,
    maxAncho = 1650
): HTMLCanvasElement {
    const factor = anchoOrigen > maxAncho ? maxAncho / anchoOrigen : 1;
    const canvas = crearCanvas(anchoOrigen * factor, altoOrigen * factor);
    const ctx = contexto(canvas);

    // Fondo blanco: evita que las zonas transparentes queden negras al binarizar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(fuente, 0, 0, canvas.width, canvas.height);

    return canvas;
}

/** Recorta un rectángulo de la imagen origen (con límites seguros). */
export function recortarCanvas(origen: HTMLCanvasElement, rect: Rect): HTMLCanvasElement {
    const x = Math.max(0, Math.min(origen.width - 1, Math.round(rect.x)));
    const y = Math.max(0, Math.min(origen.height - 1, Math.round(rect.y)));
    const ancho = Math.max(1, Math.min(origen.width - x, Math.round(rect.width)));
    const alto = Math.max(1, Math.min(origen.height - y, Math.round(rect.height)));

    const canvas = crearCanvas(ancho, alto);
    const ctx = contexto(canvas);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(origen, x, y, ancho, alto, 0, 0, ancho, alto);

    return canvas;
}

/** Umbral de Otsu a partir de un histograma de 256 niveles. */
export function umbralOtsu(histograma: readonly number[], total: number): number {
    if (total <= 0) return 128;

    let sumaTotal = 0;
    for (let i = 0; i < 256; i += 1) sumaTotal += i * (histograma[i] ?? 0);

    let sumaFondo = 0;
    let pesoFondo = 0;
    let mejorVarianza = -1;
    let mejorUmbral = 128;

    for (let umbral = 0; umbral < 256; umbral += 1) {
        pesoFondo += histograma[umbral] ?? 0;
        if (pesoFondo === 0) continue;

        const pesoFrente = total - pesoFondo;
        if (pesoFrente === 0) break;

        sumaFondo += umbral * (histograma[umbral] ?? 0);

        const mediaFondo = sumaFondo / pesoFondo;
        const mediaFrente = (sumaTotal - sumaFondo) / pesoFrente;
        const diferencia = mediaFondo - mediaFrente;
        const varianza = pesoFondo * pesoFrente * diferencia * diferencia;

        if (varianza > mejorVarianza) {
            mejorVarianza = varianza;
            mejorUmbral = umbral;
        }
    }

    return mejorUmbral;
}

/**
 * Convierte a escala de grises + binariza con Otsu.
 * Devuelve el mismo canvas modificado.
 */
export function binarizar(canvas: HTMLCanvasElement): HTMLCanvasElement {
    const ctx = contexto(canvas);
    const imagen = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const datos = imagen.data;
    const total = canvas.width * canvas.height;
    const grises = new Uint8ClampedArray(total);
    const histograma = new Array<number>(256).fill(0);

    for (let i = 0, p = 0; i < datos.length; i += 4, p += 1) {
        const gris = Math.round(0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]);
        grises[p] = gris;
        histograma[gris] += 1;
    }

    const umbral = umbralOtsu(histograma, total);

    for (let i = 0, p = 0; i < datos.length; i += 4, p += 1) {
        const valor = grises[p] > umbral ? 255 : 0;
        datos[i] = valor;
        datos[i + 1] = valor;
        datos[i + 2] = valor;
        datos[i + 3] = 255;
    }

    ctx.putImageData(imagen, 0, 0);
    return canvas;
}

/**
 * Cuenta píxeles oscuros por fila (`filas`) o por columna (`columnas`).
 * Sirve para recortar los márgenes reales de la hoja.
 */
export function perfilOscuro(canvas: HTMLCanvasElement, eje: 'filas' | 'columnas'): number[] {
    const ctx = contexto(canvas);
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const perfil = new Array<number>(eje === 'filas' ? height : width).fill(0);

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = (y * width + x) * 4;
            const gris = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (gris < 128) {
                if (eje === 'filas') perfil[y] += 1;
                else perfil[x] += 1;
            }
        }
    }

    return perfil;
}

/** Carga un archivo de imagen y lo devuelve escalado en un canvas. */
export async function cargarImagenEnCanvas(
    archivo: File,
    maxAncho = 1650
): Promise<HTMLCanvasElement> {
    if (typeof createImageBitmap === 'function') {
        const bitmap = await createImageBitmap(archivo);
        try {
            return escalarA(bitmap, bitmap.width, bitmap.height, maxAncho);
        } finally {
            bitmap.close();
        }
    }

    // Fallback para navegadores sin createImageBitmap.
    const url = URL.createObjectURL(archivo);
    try {
        const imagen = await new Promise<HTMLImageElement>((resolver, rechazar) => {
            const elemento = new Image();
            elemento.onload = () => resolver(elemento);
            elemento.onerror = () => rechazar(new Error('No se pudo leer la imagen'));
            elemento.src = url;
        });
        return escalarA(imagen, imagen.naturalWidth, imagen.naturalHeight, maxAncho);
    } finally {
        URL.revokeObjectURL(url);
    }
}
