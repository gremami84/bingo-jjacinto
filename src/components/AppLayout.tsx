/** Layout principal de la aplicación: Sidebar + Header + Banner de alertas */
import { useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTheme } from '../hooks/useTheme';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import type { GanadorBD } from '../types';
import {
  DashboardIcon,
  EventIcon,
  GeneratorIcon,
  SorteoIcon,
  ValidatorIcon,
  PlayersIcon,
  HistoryIcon,
  UploadIcon,
} from './icons';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { path: '/eventos', label: 'Eventos', icon: <EventIcon /> },
  { path: '/generador', label: 'Generador', icon: <GeneratorIcon /> },
  { path: '/carga', label: 'Carga OCR', icon: <UploadIcon /> },
  { path: '/sorteo', label: 'Sorteo', icon: <SorteoIcon /> },
  { path: '/historial', label: 'Historial', icon: <HistoryIcon /> },
  { path: '/validador', label: 'Validador', icon: <ValidatorIcon /> },
  { path: '/jugadores', label: 'Jugadores', icon: <PlayersIcon /> },
];

// ============================================================
// Etiqueta legible del cartón para los banners de alerta
// ============================================================
const etiquetasCarton = new Map<string, string>();

/**
 * `ganadores` no guarda el número de cartón, así que se resuelve por id.
 * Cachea el resultado por sesión y cae al id corto si el cartón no existe.
 */
async function resolverEtiquetaCarton(cartonId: string | null | undefined): Promise<string> {
  if (!cartonId) return 'Cartón desconocido';

  const cacheado = etiquetasCarton.get(cartonId);
  if (cacheado) return cacheado;

  const respaldo = `Cartón #${cartonId.slice(0, 8)}`;

  try {
    const { data } = await supabase
      .from('cartones')
      .select('numero_carton')
      .eq('id', cartonId)
      .maybeSingle();

    const numero = (data as { numero_carton?: number } | null)?.numero_carton;
    const etiqueta = typeof numero === 'number' ? `Cartón #${numero}` : respaldo;
    etiquetasCarton.set(cartonId, etiqueta);
    return etiqueta;
  } catch {
    return respaldo;
  }
}

// ============================================================
// Iconos SVG inline (los exclusivos de este layout)
// ============================================================
function MenuIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function ChevronLeftIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function SunIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}



function TVIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
      <polyline points="17 2 12 7 7 2" />
    </svg>
  );
}

function UserIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LogOutIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function CheckIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function AwardIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="7" />
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
    </svg>
  );
}

// ============================================================
// Banner de Alertas (Línea / Bingo) — componente compartido
// ============================================================
import { AlertBanner } from './game/AlertBanner';

// ============================================================
// Selector de Evento Activo (Dropdown en Header)
// ============================================================
import type { EventoSelector } from '../hooks/useEventoActivo';

interface EventoActivoSelectorProps {
  eventoActivo: EventoSelector | null;
  eventos: EventoSelector[];
  onSelect: (evento: EventoSelector | null) => void;
  loading: boolean;
}

function EventoActivoSelector({ eventoActivo, eventos, onSelect }: EventoActivoSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const eventosFiltrados = eventos.filter(e =>
    e.nombre_evento.toLowerCase().includes(search.toLowerCase()) ||
    e.serie.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-[clamp(10rem,20vw,18rem)] min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 transition-colors hover:border-primary/50 dark:border-slate-700 dark:bg-slate-800"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={
          eventoActivo
            ? `Evento activo: ${eventoActivo.nombre_evento}, serie ${eventoActivo.serie}`
            : 'Seleccionar evento activo'
        }
      >
        <div className="flex-1 text-left truncate">
          {eventoActivo ? (
            <>
              <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                {eventoActivo.nombre_evento}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Serie: {eventoActivo.serie}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">Seleccionar evento activo...</p>
          )}
        </div>
        <ChevronRightIcon
          className={`h-5 w-5 flex-none text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-full max-w-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden z-50 animate-scale-in">
          <div className="p-2 border-b border-slate-200 dark:border-slate-700">
            <input
              type="text"
              placeholder="Buscar evento..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-auto">
            {eventosFiltrados.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400 text-center">
                No hay eventos disponibles
              </p>
            ) : (
              <ul role="listbox" aria-label="Eventos disponibles">
                {eventosFiltrados.map((ev) => (
                  <li key={ev.id}>
                    <button
                      onClick={() => { onSelect(ev); setOpen(false); }}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors ${
                        eventoActivo?.id === ev.id ? 'bg-primary/10' : ''
                      }`}
                      role="option"
                      aria-selected={eventoActivo?.id === ev.id}
                    >
                      <p className="font-medium text-sm text-slate-900 dark:text-slate-100">
                        {ev.nombre_evento}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Serie: {ev.serie} · {ev.estado}
                      </p>
                      {eventoActivo?.id === ev.id && (
                        <CheckIcon className="ml-2 inline-block h-4 w-4 text-primary" />
                      )}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    onClick={() => { onSelect(null); setOpen(false); }}
                    className="w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-red-600 dark:text-red-400"
                    role="option"
                  >
                    <p className="font-medium text-sm">Desactivar evento actual</p>
                  </button>
                </li>
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Sidebar Component
// ============================================================
interface SidebarProps {
  collapsed: boolean;
  abierto: boolean;
  onCerrar: () => void;
  onToggleCollapsed: () => void;
  eventoActivo: EventoSelector | null;
  eventos: EventoSelector[];
  loadingEventos: boolean;
  setEventoActivo: (evento: EventoSelector | null) => Promise<void>;
}

function Sidebar({
  collapsed,
  abierto,
  onCerrar,
  onToggleCollapsed,
  eventoActivo,
  eventos,
  loadingEventos,
  setEventoActivo,
}: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const handleNavClick = (path: string) => {
    navigate(path);
    // En móvil el drawer se cierra al navegar.
    onCerrar();
  };

  return (
    <aside
      id="app-sidebar"
      className={`fixed inset-y-0 left-0 z-[60] flex w-[280px] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900
        transition-transform duration-300 ease-out lg:translate-x-0
        ${collapsed ? 'lg:w-[72px]' : 'lg:w-[280px]'}
        ${abierto ? 'translate-x-0' : '-translate-x-full'}`}
      aria-label="Navegación principal"
    >
      {/* Logo / Brand */}
      <div className={`flex h-16 items-center justify-between gap-2 border-b border-slate-200 px-4 dark:border-slate-800 ${collapsed ? 'lg:justify-center' : ''}`}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-gold">
            <AwardIcon className="h-6 w-6 text-slate-900" />
          </div>
          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
            <h1 className="num-bingo truncate text-lg leading-tight text-slate-900 dark:text-slate-100">
              Bingo Jacinto
            </h1>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">Sala de Bingo</p>
          </div>
        </div>

        {/* Cerrar drawer (solo móvil) */}
        <button
          type="button"
          onClick={onCerrar}
          className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Cerrar menú"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <button
          onClick={onToggleCollapsed}
          className="hidden rounded-lg p-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 lg:flex"
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
      </div>

      {/* Selector de evento (solo móvil / tablet) */}
      <div className="border-b border-slate-200 px-3 py-3 dark:border-slate-800 lg:hidden">
        <p className="mb-1.5 px-1 text-[0.65rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Evento activo
        </p>
        <EventoActivoSelector
          eventoActivo={eventoActivo}
          eventos={eventos}
          onSelect={setEventoActivo}
          loading={loadingEventos}
        />
      </div>

      {/* Navegación */}
      <nav className="flex-1 py-4 px-2 overflow-y-auto" aria-label="Menú principal">
        <ul className="space-y-1" role="list">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={() => handleNavClick(item.path)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all duration-200 ${
                    isActive
                      ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  } ${collapsed ? 'lg:justify-center' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className={`truncate font-medium ${collapsed ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className={`ml-auto px-2 py-0.5 text-xs font-bold bg-primary text-white rounded-full ${collapsed ? 'lg:hidden' : ''}`}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Usuario / Footer */}
      <div className={`border-t border-slate-200 p-4 dark:border-slate-800 ${collapsed ? 'lg:hidden' : ''}`}>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gold/15">
            <UserIcon className="h-5 w-5 text-gold" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
              {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuario'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
        >
          <LogOutIcon />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}

// ============================================================
// Header Component
// ============================================================
function Header({
  collapsed,
  sidebarOpen,
  onToggleSidebar,
  onToggleTheme,
  isDark,
  onProjectionClick,
  eventoActivo,
  eventos,
  loadingEventos,
  setEventoActivo,
}: {
  collapsed: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  isDark: boolean;
  onProjectionClick: () => void;
  eventoActivo: import('../hooks/useEventoActivo').EventoSelector | null;
  eventos: import('../hooks/useEventoActivo').EventoSelector[];
  loadingEventos: boolean;
  setEventoActivo: (evento: import('../hooks/useEventoActivo').EventoSelector | null) => Promise<void>;
}) {
  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[50] flex h-16 min-w-0 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-950/80 sm:gap-3 sm:px-4
        lg:w-full
        ${collapsed ? 'lg:left-[72px] lg:w-[calc(100%-72px)]' : 'lg:left-[280px] lg:w-[calc(100%-280px)]'}`}
    >
      {/* Mobile menu toggle */}
      <button
        onClick={onToggleSidebar}
        className="flex h-11 w-11 flex-none items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
        aria-label={sidebarOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={sidebarOpen}
        aria-controls="app-sidebar"
      >
        <MenuIcon />
      </button>

      {/* Título compacto (móvil) */}
      <div className="min-w-0 flex-1 lg:hidden">
        <p className="num-bingo truncate text-base leading-tight text-slate-900 dark:text-slate-100">
          Bingo Jacinto
        </p>
        <p className="truncate text-[0.7rem] text-slate-500 dark:text-slate-400">
          {eventoActivo ? `${eventoActivo.nombre_evento} · ${eventoActivo.serie}` : 'Sin evento activo'}
        </p>
      </div>

      {/* Spacer (desktop) */}
      <div className="hidden flex-1 lg:block" />

      {/* Evento Activo Selector */}
      <div className="hidden min-w-0 lg:block">
        <EventoActivoSelector
          eventoActivo={eventoActivo}
          eventos={eventos}
          onSelect={setEventoActivo}
          loading={loadingEventos}
        />
      </div>

      {/* Theme Toggle */}
      <button
        onClick={onToggleTheme}
        className="flex h-11 w-11 flex-none items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      >
        {isDark ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* Projection Mode Button — siempre visible; label solo cuando hay lugar */}
      <button
        onClick={onProjectionClick}
        className="flex min-h-touch flex-none items-center gap-2 rounded-lg bg-secondary px-2.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-secondary-hover sm:px-3"
        aria-label="Abrir modo proyección Smart TV"
        aria-keyshortcuts="p"
        title="Proyección TV (P)"
      >
        <TVIcon />
        <span className="hidden xl:inline">Proyección TV</span>
      </button>
    </header>
  );
}

// ============================================================
// AppLayout Principal
// ============================================================
interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, loading: authLoading } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { eventoActivo, eventos, loadingEventos, setEventoActivo } = useEventoActivo();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alerts, setAlerts] = useState<Array<{ id: string; mensaje: string; tipo: 'linea' | 'bingo' }>>([]);
  const navigate = useNavigate();

  // Callbacks definidos incondicionalmente al inicio del componente
  const toggleSidebar = useCallback(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(prev => !prev);
    } else {
      setSidebarCollapsed(prev => !prev);
    }
  }, []);

  const handleProjectionClick = useCallback(() => {
    navigate('/sorteo?projection=true');
  }, [navigate]);

  // Atajo "P" para abrir el modo proyección (ignora campos de texto y modificadores).
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== 'p' && e.key !== 'P') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const objetivo = e.target as HTMLElement | null;
      const escribiendo =
        !!objetivo &&
        (objetivo.tagName === 'INPUT' ||
          objetivo.tagName === 'TEXTAREA' ||
          objetivo.tagName === 'SELECT' ||
          objetivo.isContentEditable);
      if (escribiendo) return;

      e.preventDefault();
      handleProjectionClick();
    };

    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [handleProjectionClick]);

  // Detectar viewport móvil: el modo colapsado es solo de escritorio.
  const [esMovil, setEsMovil] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1024
  );

  useEffect(() => {
    const consulta = window.matchMedia('(max-width: 1023px)');
    const alCambiar = (e: MediaQueryListEvent) => {
      setEsMovil(e.matches);
      if (!e.matches) setSidebarOpen(false);
    };
    setEsMovil(consulta.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  const colapsado = sidebarCollapsed && !esMovil;

  // Cerrar el drawer al cambiar de ruta
  const { pathname } = useLocation();
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Cerrar el drawer con Escape
  useEffect(() => {
    if (!sidebarOpen) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [sidebarOpen]);

  // Suscribirse a ganadores en tiempo real para banner de alertas
  useEffect(() => {
    if (!eventoActivo) return;

    const channel = supabase
      .channel(`ganadores-${eventoActivo.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ganadores',
          filter: `evento_id=eq.${eventoActivo.id}`,
        },
        (payload) => {
          const ganador = payload.new as GanadorBD;
          const tipo: 'linea' | 'bingo' = ganador.tipo_premio === 'bingo' ? 'bingo' : 'linea';

          void (async () => {
            // Número real del cartón (con caché y fallback al id corto).
            const etiqueta = await resolverEtiquetaCarton(ganador.carton_id);
            const mensaje = `${etiqueta} · ${tipo.toUpperCase()} en bolilla #${ganador.orden_bolilla}`;
            const id = `${ganador.id}-${Date.now()}`;

            setAlerts(prev => [...prev, { id, mensaje, tipo }]);

            // Auto-cerrar después de 8 segundos
            setTimeout(() => {
              setAlerts(prev => prev.filter(a => a.id !== id));
            }, 8000);
          })();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventoActivo]);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-bg-primary)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Sin sesión: renderizar las rutas hijas (ej. /login) sin el shell del panel.
  // No usar <Outlet /> acá: AppLayout envuelve a <Routes>, así que ese Outlet
  // no tiene contexto de ruta y devolvería null (pantalla en blanco).
  if (!user) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] text-slate-900 dark:text-slate-100">
      {/* Sidebar (fija en escritorio, drawer en móvil) */}
      <Sidebar
        collapsed={colapsado}
        abierto={sidebarOpen}
        onCerrar={() => setSidebarOpen(false)}
        onToggleCollapsed={toggleSidebar}
        eventoActivo={eventoActivo}
        eventos={eventos}
        loadingEventos={loadingEventos}
        setEventoActivo={setEventoActivo}
      />

      {/* Header */}
      <Header
        collapsed={colapsado}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onToggleTheme={toggleTheme}
        isDark={isDark}
        onProjectionClick={handleProjectionClick}
        eventoActivo={eventoActivo}
        eventos={eventos}
        loadingEventos={loadingEventos}
        setEventoActivo={setEventoActivo}
      />

      {/* Backdrop del drawer (solo móvil) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Salto de contenido para teclado y lectores de pantalla */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Saltar al contenido
      </a>

      {/* Main Content */}
      <main
        id="main"
        className={`min-h-screen pt-16 transition-[margin] duration-300
          ${colapsado ? 'lg:ml-[72px]' : 'lg:ml-[280px]'}`}
      >
        <div className="mx-auto w-full max-w-6xl p-4 sm:p-5 lg:p-6">{children}</div>
      </main>

      {/* Alert Banners (apilables, uno debajo del otro; por encima de la proyección TV) */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(4rem+0.5rem)] z-[85] flex flex-col items-center gap-2 px-4 sm:top-[calc(4rem+1rem)]">
        {alerts.map((alert) => (
          <AlertBanner
            key={alert.id}
            mensaje={alert.mensaje}
            tipo={alert.tipo}
            onClose={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Provider Wrapper para usar en App.tsx
// ============================================================
import { EventoActivoProvider } from '../hooks/useEventoActivo';

export function AppLayoutProvider({ children }: { children: ReactNode }) {
  return (
    <EventoActivoProvider>
      <AppLayout>{children}</AppLayout>
    </EventoActivoProvider>
  );
}