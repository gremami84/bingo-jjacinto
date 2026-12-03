/**
 * Rasterizado de PDF a canvas usando pdfjs-dist (import dinámico).
 * El worker también se carga como URL para no bloquear el bundle principal.
 */
import { crearCanvas, escalarA } from './preprocesado';

const MAX_PAGINAS_POR_DEFECTO = 8;
const ESCALA_RENDER = 2;

export async function rasterizarPDF(
    archivo: File,
    maxPaginas = MAX_PAGINAS_POR_DEFECTO
): Promise<HTMLCanvasElement[]> {
    const [pdfjs, worker] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);

    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

    const datos = new Uint8Array(await archivo.arrayBuffer());
    const tarea = pdfjs.getDocument({ data: datos });
    const documento = await tarea.promise;

    try {
        const total = Math.min(documento.numPages, maxPaginas);
        const paginas: HTMLCanvasElement[] = [];

        for (let numero = 1; numero <= total; numero += 1) {
            const pagina = await documento.getPage(numero);
            const viewport = pagina.getViewport({ scale: ESCALA_RENDER });
            const canvas = crearCanvas(viewport.width, viewport.height);

            await pagina.render({ canvas, viewport }).promise;

            // Se reescala para que el OCR trabaje siempre con un ancho parecido.
            paginas.push(escalarA(canvas, canvas.width, canvas.height));
            pagina.cleanup();
        }

        return paginas;
    } finally {
        await tarea.destroy();
    }
}

export function esPDF(archivo: File): boolean {
    return archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name);
}

export function esImagen(archivo: File): boolean {
    return archivo.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(archivo.name);
}
