/** Generador local de cartones 90 bolas (sin dependencia de Supabase). */
import type { Carton, CartonPagina, Hoja } from '../types';
import { generarCarton } from '../lib/math/generator';
import QRCode from 'qrcode';

type CartonInsert = Omit<Carton, 'id' | 'evento_id' | 'creado_en' | 'origen' | 'estado_confianza_ocr' | 'confianza_ocr_porcentaje' | 'codigo_qr' | 'matriz_hash' | 'matriz' | 'numero_carton'> & {
    numero_carton: number;
    numeros: Array<Array<number | null>>;
    matriz_hash: string;
    codigo_qr: string;
    matriz: string;
};

/**
 * Genera un lote de cartones con numeración consecutiva.
 */
export async function generarCartonesBatch(
    cantidad: number,
    numeroInicial: number = 1
): Promise<CartonInsert[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cartones: any[] = [];
    
    for (let i = 0; i < cantidad; i++) {
        const seed = numeroInicial + i;
        const carton = generarCarton({ seed, numeroCarton: numeroInicial + i });
        
        const qrData = JSON.stringify({
            n: carton.numero_carton,
            h: carton.matriz_hash,
            s: 'BINGO_JACINTO'
        });
        const codigo_qr = await QRCode.toDataURL(qrData);
        
        cartones.push({
            numero_carton: carton.numero_carton,
            matriz: JSON.stringify(carton.matriz),
            numeros: carton.numeros as unknown as Array<Array<number | null>>,
            matriz_hash: carton.matriz_hash,
            codigo_qr
        });
    }
    
    return cartones as CartonInsert[];
}

/**
 * Prepara una hoja A4 con 6 cartones para PDF.
 */
export function prepararHojasA4(
    cartones: CartonPagina[],
    cantidadHojas: number
): Hoja[] {
    const hojas: Hoja[] = [];
    
    for (let h = 0; h < cantidadHojas; h++) {
        const inicio = h * 6;
        const cartonHoja = cartones.slice(inicio, inicio + 6);
        
        hojas.push({
            hoja_numero: h + 1,
            cartones: cartonHoja
        });
    }
    
    return hojas;
}