/** Actualiza el título de la pestaña según la ruta (formato "Vista · Bingo Jacinto"). */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const TITULOS_POR_RUTA: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/eventos': 'Eventos',
    '/generador': 'Generador',
    '/carga': 'Carga OCR',
    '/sorteo': 'Sorteo en vivo',
    '/historial': 'Historial',
    '/validador': 'Validador',
    '/jugadores': 'Jugadores',
    '/login': 'Ingresar',
};

const TITULO_BASE = 'Bingo Jacinto';

export function RouteTitle() {
    const { pathname } = useLocation();

    useEffect(() => {
        const vista = pathname === '/' ? 'Dashboard' : TITULOS_POR_RUTA[pathname];
        document.title = vista ? `${vista} · ${TITULO_BASE}` : TITULO_BASE;
    }, [pathname]);

    return null;
}
