import { useAuth } from '../lib/auth';
import { useNavigate, Link } from 'react-router-dom';

export function Dashboard() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-4">
                            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                Bingo Jacinto
                            </h1>
                            <span className="px-2 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full">
                                Organizador
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <nav className="flex items-center gap-4 mr-4">
                                <Link 
                                    to="/eventos"
                                    className="text-sm text-slate-600 dark:text-slate-300 hover:text-primary transition-colors"
                                >
                                    Eventos
                                </Link>
                                <Link 
                                    to="/generador"
                                    className="text-sm text-slate-600 dark:text-slate-300 hover:text-primary transition-colors"
                                >
                                    Generador
                                </Link>
                            </nav>
                            <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                <span className="font-medium">{user?.email?.split('@')[0] || 'Usuario'}</span>
                            </div>
                            <button
                                onClick={handleSignOut}
                                className="px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            >
                                Cerrar sesión
                            </button>
                        </div>
                    </div>
                </div>
            </header>
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="text-center py-12">
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-4">
                        Panel del Organizador
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-2xl mx-auto">
                        Bienvenido, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Organizador'}.
                        Usa el menú de arriba para navegar.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                        <Link to="/eventos" className="block">
                            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-shadow">
                                <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Eventos</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">Crear y gestionar eventos de bingo</p>
                            </div>
                        </Link>
                        <Link to="/generador" className="block">
                            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-shadow">
                                <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Generador</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">Generar series de cartones 90 bolas</p>
                            </div>
                        </Link>
                        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                            <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">Sorteo</h3>
                            <p className="text-slate-500 dark:text-slate-400 text-sm">Bolillero virtual y detección de ganadores (en desarrollo)</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}