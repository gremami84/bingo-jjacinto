-- Migración 0003: Triggers y funciones RPC
-- Incluye auto-creación de perfil de organizador y validar_carton() SECURITY DEFINER

-- 1. FUNCIÓN Y TRIGGER: Auto-creación de organizador al registrar usuario
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.organizadores (user_id, nombre, email)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        NEW.email
    )
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. FUNCIÓN RPC: validar_carton(codigo_qr TEXT)
-- Devuelve SOLO: existencia, matriz, serie, bolillas sorteadas del evento.
-- NO expone datos de jugadores ni de otros eventos.
-- SECURITY DEFINER para que pueda leer tablas con RLS habilitado.
CREATE OR REPLACE FUNCTION public.validar_carton(codigo_qr TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_carton RECORD;
    v_evento RECORD;
    v_bolillas INT[];
    v_resultado JSONB;
BEGIN
    -- Buscar el cartón por código QR
    SELECT c.*, e.serie, e.id AS evento_id
    INTO v_carton, v_evento
    FROM public.cartones c
    JOIN public.eventos e ON e.id = c.evento_id
    WHERE c.codigo_qr = validar_carton.codigo_qr
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'existe', false,
            'error', 'Cartón no encontrado'
        );
    END IF;

    -- Obtener bolillas ya sorteadas del evento (ordenadas por orden_salida)
    SELECT ARRAY_AGG(numero_bolilla ORDER BY orden_salida)
    INTO v_bolillas
    FROM public.sorteo_bolillas
    WHERE evento_id = v_evento.evento_id;

    v_bolillas := COALESCE(v_bolillas, '{}');

    -- Construir respuesta mínima
    v_resultado := jsonb_build_object(
        'existe', true,
        'carton', jsonb_build_object(
            'id', v_carton.id,
            'numero_carton', v_carton.numero_carton,
            'matriz', v_carton.matriz,
            'matriz_hash', v_carton.matriz_hash,
            'origen', v_carton.origen,
            'estado_confianza_ocr', v_carton.estado_confianza_ocr,
            'confianza_ocr_porcentaje', v_carton.confianza_ocr_porcentaje,
            'codigo_qr', v_carton.codigo_qr
        ),
        'serie', v_evento.serie,
        'bolillas_sorteadas', v_bolillas,
        'total_bolillas', array_length(v_bolillas, 1)
    );

    RETURN v_resultado;
END;
$$;

-- 3. PERMISOS: permitir ejecución a usuarios autenticados (anónimos para validador QR)
GRANT EXECUTE ON FUNCTION public.validar_carton(TEXT) TO authenticated, anon;

-- 4. COMENTARIOS
COMMENT ON FUNCTION public.handle_new_user() IS 'Crea perfil de organizador al registrar usuario (Google OAuth o email/password)';
COMMENT ON FUNCTION public.validar_carton(TEXT) IS 'Valida un cartón por código QR: devuelve matriz, serie y bolillas sorteadas (sin datos de jugadores)';