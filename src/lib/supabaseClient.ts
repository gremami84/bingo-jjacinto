import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
        'Faltan variables de entorno: VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. ' +
        'Copie .env.example a .env.local y complete los valores.'
    );
}

/** Cliente Supabase para el navegador (solo anon key). */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
    },
});

/** Helper tipado para obtener la sesión actual. */
export async function getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
}

/** Helper tipado para obtener el usuario actual. */
export async function getUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
}

/** Cierre de sesión. */
export async function signOut() {
    return await supabase.auth.signOut();
}

/** Inicio de sesión con Google OAuth. */
export async function signInWithGoogle() {
    return await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${window.location.origin}/dashboard`,
        },
    });
}

/** Inicio de sesión con email/contraseña. */
export async function signInWithPassword(email: string, password: string) {
    return await supabase.auth.signInWithPassword({ email, password });
}

/** Registro con email/contraseña. */
export async function signUpWithPassword(email: string, password: string) {
    return await supabase.auth.signUp({ email, password });
}

/** Recuperación de contraseña (magic link). */
export async function resetPassword(email: string) {
    return await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
    });
}