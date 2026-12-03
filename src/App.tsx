import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { useAuth } from './lib/auth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { EventsPage } from './pages/Events';
import { GeneratorPage } from './pages/Generator';
import { CargaPage } from './pages/Carga';
import { ValidatorPage } from './pages/Validator';
import { SorteosPage } from './pages/Sorteos';
import SorteoPage from './pages/Sorteo';
import JugadoresPage from './pages/Jugadores';
import { AppLayoutProvider } from './components/AppLayout';
import { RouteTitle } from './components/RouteTitle';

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
                <RouteTitle />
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
                            <Route path="/carga" element={<CargaPage />} />
                            <Route path="/sorteo" element={<SorteoPage />} />
                            <Route path="/historial" element={<SorteosPage />} />
                            <Route path="/validador" element={<ValidatorPage />} />
                            <Route path="/jugadores" element={<JugadoresPage />} />
                        </Route>
                        
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                </AppLayoutProvider>
            </Router>
        </AuthProvider>
    );
}