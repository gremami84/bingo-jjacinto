/** Componente de vista previa de cartón estilo papel Bingo 3x9 */
interface CartonPreviewProps {
    numero: number;
    matriz: (number | null)[][] | readonly (readonly (number | null)[])[];
    qrCode: string;
    serie: string;
}

export function CartonPreview({ numero, matriz, qrCode, serie }: CartonPreviewProps) {
    if (!matriz || matriz.length === 0) {
        return (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">Sin datos</p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
            {/* Header del cartón */}
            <div className="flex items-center justify-between mb-3">
                <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-slate-100">
                        Cartón #{numero}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Serie: {serie}
                    </p>
                </div>
                {qrCode && (
                    <div className="w-10 h-10 rounded overflow-hidden border border-slate-300 dark:border-slate-600">
                        <img src={qrCode} alt={`QR Cartón ${numero}`} className="w-full h-full object-cover" />
                    </div>
                )}
            </div>

            {/* Grid 3x9 estilo papel bingo */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded border-2 border-gray-300 dark:border-gray-600 p-2">
                <div className="grid grid-cols-9 gap-px">
                    {matriz.flat().map((num, idx) => {
                        return (
                            <div
                                key={idx}
                                className={`w-7 h-7 flex items-center justify-center text-sm font-bold rounded transition-all
                                    ${num !== null
                                        ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                                        : 'bg-gray-200 dark:bg-gray-700 text-slate-300 dark:text-slate-500'
                                    }`}
                                style={{
                                    border: num !== null 
                                        ? '1px solid #cbd5e1' 
                                        : '1px solid #94a3b8',
                                }}
                            >
                                {num ?? ''}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer con hash */}
            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                    Hash: {matriz.flat().filter(n => n !== null).join(',').substring(0, 24)}...
                </p>
            </div>
        </div>
    );
}

// Componente de vista previa de hoja A4 (6 cartones)
interface HojaPreviewProps {
    cartones: CartonPreviewProps[];
    hojaNumero: number;
}

export function HojaPreview({ cartones, hojaNumero }: HojaPreviewProps) {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-dashed border-slate-200 dark:border-slate-700 mb-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Hoja {hojaNumero} • 6 cartones
            </p>
            <div className="grid grid-cols-2 gap-3">
                {cartones.map((c, idx) => (
                    <CartonPreview
                        key={`${c.numero}-${idx}`}
                        numero={c.numero}
                        matriz={c.matriz}
                        qrCode={c.qrCode}
                        serie={c.serie}
                    />
                ))}
            </div>
        </div>
    );
}

// Re-exportar tipos
export type { CartonPreviewProps, HojaPreviewProps };