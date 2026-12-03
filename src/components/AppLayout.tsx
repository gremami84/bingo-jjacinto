/** Layout principal de la aplicación: Sidebar + Header + Banner de alertas */
import { useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTheme } from '../hooks/useTheme';
import { useEventoActivo } from '../hooks/useEventoActivo';
import { supabase } from '../lib/supabaseClient';
import type { GanadorBD } from '../types';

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
  { path: '/sorteo', label: 'Sorteo', icon: <SorteoIcon /> },
  { path: '/validador', label: 'Validador', icon: <ValidatorIcon /> },
  { path: '/jugadores', label: 'Jugadores', icon: <PlayersIcon /> },
];

// ============================================================
// Iconos SVG inline
// ============================================================
function DashboardIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function EventIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function GeneratorIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <path d="M10 10v10h4" />
    </svg>
  );
}

function SorteoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

function ValidatorIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function PlayersIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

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

function XIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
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
// Banner de Alertas (Línea / Bingo)
// ============================================================
interface AlertBannerProps {
  mensaje: string;
  tipo: 'linea' | 'bingo';
  onClose: () => void;
}

function AlertBanner({ mensaje, tipo, onClose }: AlertBannerProps) {
  return (
    <div
      className={`alert-banner ${tipo} animate-slide-in-right`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        {tipo === 'linea' ? (
          <AwardIcon className="w-6 h-6 animate-bounce-subtle" />
        ) : (
          <AwardIcon className="w-6 h-6 animate-wiggle" />
        )}
        <div>
          <p className="font-bold text-lg">{tipo === 'linea' ? '¡LÍNEA!' : '¡BINGO!'}</p>
          <p className="text-sm opacity-90">{mensaje}</p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="p-1 rounded hover:bg-black/10 transition-colors"
        aria-label="Cerrar alerta"
      >
        <XIcon className="w-5 h-5" />
      </button>
    </div>
  );
}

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
        className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary/50 transition-colors min-w-[200px] max-w-[300px]"
        aria-haspopup="listbox"
        aria-expanded={open}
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
        <ChevronRightIcon className={open ? 'rotate-90' : ''} />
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
                        <CheckIcon className="inline-block ml-2 text-primary" />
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
function Sidebar({ collapsed, onToggleCollapsed }: { collapsed: boolean; onToggleCollapsed: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const handleNavClick = (path: string) => {
    navigate(path);
    // En móvil, cerrar sidebar tras navegar
    if (window.innerWidth < 1024) {
      // El sidebar se cierra via estado en AppLayout
    }
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-[40] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sidebar-transition flex flex-col
        ${collapsed ? 'w-[72px]' : 'w-[280px]'}`}
      aria-label="Navegación principal"
    >
      {/* Logo / Brand */}
      <div className={`flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800 ${collapsed ? 'justify-center' : ''}`}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <AwardIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900 dark:text-slate-100">Bingo Jacinto</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">Panel Organizador</p>
            </div>
          </div>
        )}
        <button
          onClick={onToggleCollapsed}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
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
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  } ${collapsed ? 'justify-center' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {!collapsed && <span className="font-medium">{item.label}</span>}
                  {item.badge && !collapsed && (
                    <span className="ml-auto px-2 py-0.5 text-xs font-bold bg-primary text-white rounded-full">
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
      <div className={`p-4 border-t border-slate-200 dark:border-slate-800 ${collapsed ? 'hidden' : ''}`}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <UserIcon className="w-5 h-5 text-primary" />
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
      className={`fixed top-0 right-0 z-[50] h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800 header-transition flex items-center gap-4 px-4
        ${collapsed ? 'left-[72px] w-[calc(100%-72px)]' : 'left-[280px] w-[calc(100%-280px)]'}
        ${sidebarOpen ? 'left-0 w-full' : ''}`}
    >
      {/* Mobile menu toggle */}
      <button
        onClick={onToggleSidebar}
        className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label="Abrir menú"
        aria-expanded={sidebarOpen}
      >
        <MenuIcon />
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Evento Activo Selector */}
      <div className="hidden lg:block">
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
        className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      >
        {isDark ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* Projection Mode Button */}
      <button
        onClick={onProjectionClick}
        className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-secondary text-white rounded-lg hover:bg-secondary-hover transition-colors font-medium text-sm"
        aria-label="Abrir modo proyección Smart TV"
      >
        <TVIcon />
        <span>Proyección TV</span>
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
          const tipo = ganador.tipo_premio as 'linea' | 'bingo';
          const mensaje = `Cartón #${ganador.carton_id?.slice(0, 8) || 'N/A'} - ${tipo.toUpperCase()} en bolilla #${ganador.orden_bolilla}`;
          const id = `${ganador.id}-${Date.now()}`;

          setAlerts(prev => [...prev, { id, mensaje, tipo }]);

          // Auto-cerrar después de 8 segundos
          setTimeout(() => {
            setAlerts(prev => prev.filter(a => a.id !== id));
          }, 8000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventoActivo]);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapsed={toggleSidebar}
      />

      {/* Header */}
      <Header
        collapsed={sidebarCollapsed}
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

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[39] bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content */}
      <main
        className={`pt-16 min-h-screen transition-all duration-300
          ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[280px]'}`}
      >
        <div className="p-4 lg:p-6">
          {children}
        </div>
      </main>

      {/* Alert Banners */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 pointer-events-none">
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