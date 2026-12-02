-- Migración 0002: Row Level Security (RLS) para las 6 tablas
-- Cada organizador solo ve y opera sobre sus propios datos.

-- 1. HABILITAR RLS EN TODAS LAS TABLAS
ALTER TABLE public.organizadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cartones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jugadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sorteo_bolillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ganadores ENABLE ROW LEVEL SECURITY;

-- 2. POLÍTICAS: organizadores
-- El usuario solo ve su propio perfil (user_id = auth.uid())
CREATE POLICY "organizadores_select_own" ON public.organizadores
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "organizadores_insert_own" ON public.organizadores
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "organizadores_update_own" ON public.organizadores
    FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "organizadores_delete_own" ON public.organizadores
    FOR DELETE USING (user_id = auth.uid());

-- 3. POLÍTICAS: eventos
-- El organizador ve sus eventos (JOIN con organizadores)
CREATE POLICY "eventos_select_own" ON public.eventos
    FOR SELECT USING (
        organizador_id IN (
            SELECT id FROM public.organizadores WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "eventos_insert_own" ON public.eventos
    FOR INSERT WITH CHECK (
        organizador_id IN (
            SELECT id FROM public.organizadores WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "eventos_update_own" ON public.eventos
    FOR UPDATE USING (
        organizador_id IN (
            SELECT id FROM public.organizadores WHERE user_id = auth.uid()
        )
    ) WITH CHECK (
        organizador_id IN (
            SELECT id FROM public.organizadores WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "eventos_delete_own" ON public.eventos
    FOR DELETE USING (
        organizador_id IN (
            SELECT id FROM public.organizadores WHERE user_id = auth.uid()
        )
    );

-- 4. POLÍTICAS: cartones
-- El organizador ve cartones de sus eventos
CREATE POLICY "cartones_select_own" ON public.cartones
    FOR SELECT USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "cartones_insert_own" ON public.cartones
    FOR INSERT WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "cartones_update_own" ON public.cartones
    FOR UPDATE USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    ) WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "cartones_delete_own" ON public.cartones
    FOR DELETE USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

-- 5. POLÍTICAS: jugadores
CREATE POLICY "jugadores_select_own" ON public.jugadores
    FOR SELECT USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "jugadores_insert_own" ON public.jugadores
    FOR INSERT WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "jugadores_update_own" ON public.jugadores
    FOR UPDATE USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    ) WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "jugadores_delete_own" ON public.jugadores
    FOR DELETE USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

-- 6. POLÍTICAS: sorteo_bolillas
CREATE POLICY "sorteo_bolillas_select_own" ON public.sorteo_bolillas
    FOR SELECT USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "sorteo_bolillas_insert_own" ON public.sorteo_bolillas
    FOR INSERT WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

-- No UPDATE/DELETE en sorteo_bolillas: historial inmutable

-- 7. POLÍTICAS: ganadores
CREATE POLICY "ganadores_select_own" ON public.ganadores
    FOR SELECT USING (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

CREATE POLICY "ganadores_insert_own" ON public.ganadores
    FOR INSERT WITH CHECK (
        evento_id IN (
            SELECT e.id FROM public.eventos e
            JOIN public.organizadores o ON o.id = e.organizador_id
            WHERE o.user_id = auth.uid()
        )
    );

-- No UPDATE/DELETE en ganadores: registro inmutable