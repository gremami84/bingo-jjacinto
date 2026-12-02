-- Migración 0001: Esquema base de 6 tablas para Bingo Jacinto
-- Compatible con PostgreSQL 15 + Supabase (RLS, UUID, JSONB)

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. TABLA: organizadores
CREATE TABLE public.organizadores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL,
    creado_en TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_organizadores_user_id ON public.organizadores(user_id);

-- 3. TABLA: eventos
CREATE TABLE public.eventos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizador_id UUID NOT NULL REFERENCES public.organizadores(id) ON DELETE CASCADE,
    nombre_evento TEXT NOT NULL,
    serie TEXT NOT NULL,
    numero_inicial INT NOT NULL DEFAULT 1,
    estado TEXT CHECK (estado IN ('borrador','activo','finalizado')) DEFAULT 'borrador',
    creado_en TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_eventos_organizador ON public.eventos(organizador_id);

-- 4. TABLA: cartones
CREATE TABLE public.cartones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
    numero_carton INT NOT NULL,
    matriz JSONB NOT NULL,
    matriz_hash TEXT NOT NULL,
    origen TEXT CHECK (origen IN ('generado','ocr')) DEFAULT 'generado',
    estado_confianza_ocr TEXT CHECK (estado_confianza_ocr IN ('alta','media','baja')),
    confianza_ocr_porcentaje NUMERIC(5,2),
    codigo_qr TEXT,
    creado_en TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_evento_carton UNIQUE(evento_id, numero_carton),
    CONSTRAINT unique_evento_matriz UNIQUE(evento_id, matriz_hash)
);

CREATE INDEX idx_cartones_evento ON public.cartones(evento_id);

-- 5. TABLA: jugadores
CREATE TABLE public.jugadores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    contacto TEXT,
    carton_id UUID REFERENCES public.cartones(id) ON DELETE SET NULL,
    creado_en TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_jugadores_evento ON public.jugadores(evento_id);

-- 6. TABLA: sorteo_bolillas
CREATE TABLE public.sorteo_bolillas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
    numero_bolilla INT NOT NULL CHECK (numero_bolilla BETWEEN 1 AND 90),
    orden_salida INT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_evento_bolilla UNIQUE(evento_id, numero_bolilla),
    CONSTRAINT unique_evento_orden UNIQUE(evento_id, orden_salida)
);

-- 7. TABLA: ganadores
CREATE TABLE public.ganadores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evento_id UUID NOT NULL REFERENCES public.eventos(id) ON DELETE CASCADE,
    carton_id UUID NOT NULL REFERENCES public.cartones(id) ON DELETE CASCADE,
    tipo_premio TEXT CHECK (tipo_premio IN ('linea','bingo')),
    orden_bolilla INT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_ganador UNIQUE(evento_id, carton_id, tipo_premio)
);

-- 8. COMENTARIOS PARA DOCUMENTACIÓN
COMMENT ON TABLE public.organizadores IS 'Perfil del organizador vinculado a auth.users';
COMMENT ON TABLE public.eventos IS 'Evento de bingo (serie, estado, número inicial)';
COMMENT ON TABLE public.cartones IS 'Cartones 3x9 con matriz JSONB y hash para anti-duplicados';
COMMENT ON TABLE public.jugadores IS 'Jugadores vinculados a un evento y opcionalmente a un cartón';
COMMENT ON TABLE public.sorteo_bolillas IS 'Historial inmutable de bolillas sorteadas por evento';
COMMENT ON TABLE public.ganadores IS 'Registros de línea/bingo con orden de bolilla para desempates';