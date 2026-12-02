import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { useAuth } from './lib/auth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { EventsPage } from './pages/Events';
import { GeneratorPage } from './pages/Generator';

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
                <Routes>
                    {/* Rutas para usuarios sin sesión */}
                    <Route path="/login" element={
                        <SkipAuth>
                            <Login />
                        </SkipAuth>
                    } />
                    
                    {/* Rutas protegidas */}
                    <Route element={
                        <RequireAuth>
                            <Dashboard />
                        </RequireAuth>
                    }>
                        <Route path="/dashboard" />
                        <Route path="/" />
                    </Route>
                    
                    <Route path="/eventos" element={
                        <RequireAuth>
                            <EventsPage />
                        </RequireAuth>
                    } />
                    
                    <Route path="/generador" element={
                        <RequireAuth>
                            <GeneratorPage />
                        </RequireAuth>
                    } />
                    
                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}