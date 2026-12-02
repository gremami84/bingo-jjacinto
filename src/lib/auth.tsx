import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, getSession, getUser, signOut, signInWithGoogle, signInWithPassword, signUpWithPassword, resetPassword } from './supabaseClient';

interface AuthContextValue {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signInWithGoogle: () => Promise<void>;
    signInWithPassword: (email: string, password: string) => Promise<void>;
    signUpWithPassword: (email: string, password: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        async function initialize() {
            const [initialSession, initialUser] = await Promise.all([getSession(), getUser()]);
            if (mounted) {
                setSession(initialSession);
                setUser(initialUser);
                setLoading(false);
            }
        }
        initialize();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
            if (mounted) {
                setSession(newSession);
                setUser(newSession?.user ?? null);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    const handleSignInWithGoogle = async () => {
        await signInWithGoogle();
    };

    const handleSignInWithPassword = async (email: string, password: string) => {
        await signInWithPassword(email, password);
    };

    const handleSignUpWithPassword = async (email: string, password: string) => {
        await signUpWithPassword(email, password);
    };

    const handleResetPassword = async (email: string) => {
        await resetPassword(email);
    };

    const handleSignOut = async () => {
        await signOut();
    };

    return (
        <AuthContext.Provider value={{
            user, session, loading,
            signInWithGoogle: handleSignInWithGoogle,
            signInWithPassword: handleSignInWithPassword,
            signUpWithPassword: handleSignUpWithPassword,
            resetPassword: handleResetPassword,
            signOut: handleSignOut,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
    return ctx;
}