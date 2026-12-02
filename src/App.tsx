import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { useAuth } from './lib/auth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { EventsPage } from './pages/Events';
import { GeneratorPage } from './pages/Generator';
import { AppLayoutProvider } from './components/AppLayout';

// Placeholder pages for FASE 2+ (will be implemented in later phases)
function SorteoPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-12 text-center border border-slate-200 dark:border-slate-700">
        <svg className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Sorteo en Vivo</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Módulo en desarrollo (FASE 4)</p>
        <p className="text-sm text-slate-400 dark:text-slate-500">Bolillero animado, auto-sorteo, Flashboard 1-90, modo proyección Smart TV</p>
      </div>
    </div>
  );
}

function ValidadorPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-12 text-center border border-slate-200 dark:border-slate-700">
        <svg className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Validador de Cartones</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Módulo en desarrollo (FASE 5)</p>
        <p className="text-sm text-slate-400 dark:text-slate-500">Búsqueda por nº cartón/QR, cartón visual con aciertos tachados, faltantes línea/bingo</p>
      </div>
    </div>
  );
}

function JugadoresPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-12 text-center border border-slate-200 dark:border-slate-700">
        <svg className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Directorio de Jugadores</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Módulo en desarrollo (FASE 6)</p>
        <p className="text-sm text-slate-400 dark:text-slate-500">CRUD jugadores, asignación a cartones, filtros</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}

function SkipAuth({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
        );
    }

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
}

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <AppLayoutProvider>
                    <Routes>
                        {/* Rutas para usuarios sin sesión */}
                        <Route path="/login" element={
                            <SkipAuth>
                                <Login />
                            </SkipAuth>
                        } />
                        
                        {/* Rutas protegidas con Layout */}
                        <Route element={
                            <RequireAuth>
                                <Outlet />
                            </RequireAuth>
                        }>
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/" element={<Navigate to="/dashboard" replace />} />
                            <Route path="/eventos" element={<EventsPage />} />
                            <Route path="/generador" element={<GeneratorPage />} />
                            <Route path="/sorteo" element={<SorteoPage />} />
                            <Route path="/validador" element={<ValidadorPage />} />
                            <Route path="/jugadores" element={<JugadoresPage />} />
                        </Route>
                        
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </AppLayoutProvider>
            </Router>
        </AuthProvider>
    );
}