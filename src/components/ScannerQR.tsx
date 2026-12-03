/** Escáner de QR real con la cámara (html5-qrcode, import dinámico). */
import { useEffect, useRef, useState } from 'react';
import { Button, Dialog } from './ui';

const ID_LECTOR = 'bingo-qr-reader';

type LectorQR = import('html5-qrcode').Html5Qrcode;

function mensajeDeCamara(error: unknown): string {
    const texto = error instanceof Error ? error.message : String(error);

    if (/NotAllowedError|Permission|denied/i.test(texto)) {
        return 'Permiso de cámara denegado. Habilitalo en el navegador e intentá de nuevo.';
    }
    if (/NotFoundError|no camera|Requested device not found/i.test(texto)) {
        return 'No se encontró ninguna cámara disponible en este dispositivo.';
    }
    if (!window.isSecureContext) {
        return 'La cámara requiere una conexión segura (HTTPS).';
    }
    return `No se pudo iniciar la cámara: ${texto}`;
}

interface ScannerQRProps {
    abierto: boolean;
    onCerrar: () => void;
    onDetectado: (texto: string) => void;
}

export function ScannerQR({ abierto, onCerrar, onDetectado }: ScannerQRProps) {
    const lectorRef = useRef<LectorQR | null>(null);
    const detectadoRef = useRef(false);
    const [error, setError] = useState<string | null>(null);
    const [iniciando, setIniciando] = useState(false);

    useEffect(() => {
        if (!abierto) return;

        let cancelado = false;
        detectadoRef.current = false;
        setError(null);
        setIniciando(true);

        const iniciar = async () => {
            try {
                const { Html5Qrcode } = await import('html5-qrcode');
                if (cancelado) return;

                const lector = new Html5Qrcode(ID_LECTOR, { verbose: false });
                lectorRef.current = lector;

                await lector.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    (texto) => {
                        if (detectadoRef.current) return;
                        detectadoRef.current = true;
                        onDetectado(texto);
                    },
                    () => {
                        // Frames sin QR: se ignoran (no son errores reales).
                    }
                );
            } catch (e) {
                if (cancelado) return;
                setError(mensajeDeCamara(e));
            } finally {
                if (!cancelado) setIniciando(false);
            }
        };

        void iniciar();

        return () => {
            cancelado = true;
            const lector = lectorRef.current;
            lectorRef.current = null;
            if (lector) {
                lector
                    .stop()
                    .catch(() => {
                        // Si nunca llegó a arrancar, stop() rechaza: se ignora.
                    })
                    .finally(() => {
                        try {
                            lector.clear();
                        } catch {
                            // clear() puede fallar si el elemento ya no existe.
                        }
                    });
            }
        };
    }, [abierto, onDetectado]);

    return (
        <Dialog
            open={abierto}
            onOpenChange={(valor) => {
                if (!valor) onCerrar();
            }}
            title="Escanear QR del cartón"
            description="Apuntá la cámara al QR impreso en el cartón."
        >
            <div className="space-y-3">
                <div
                    id={ID_LECTOR}
                    className="mx-auto w-full max-w-sm overflow-hidden rounded-lg bg-slate-900"
                />

                {iniciando && !error && (
                    <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                        Iniciando cámara…
                    </p>
                )}

                {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
                        {error}
                    </p>
                )}

                <p className="text-xs text-slate-500 dark:text-slate-400">
                    Si la cámara no funciona, podés pegar el contenido del QR o el número de cartón en
                    el buscador.
                </p>
            </div>

            <div className="mt-6 flex justify-end">
                <Button variant="outline" onClick={onCerrar}>
                    Cerrar
                </Button>
            </div>
        </Dialog>
    );
}
