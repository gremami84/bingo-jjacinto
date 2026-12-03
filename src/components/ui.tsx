/** Componentes UI reutilizables: botones táctiles, inputs con ✕ y dialog accesible. */
import * as React from 'react';

// ============================================================
// Button
// ============================================================

type ButtonVariant =
    | 'default'
    | 'destructive'
    | 'outline'
    | 'ghost'
    | 'link'
    | 'primary'
    | 'secondary'
    | 'gold';

type ButtonSize = 'default' | 'sm' | 'lg';

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
    children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
    default:
        'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    destructive: 'bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700',
    outline:
        'border border-slate-300 bg-transparent text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800',
    ghost: 'hover:bg-slate-100 text-slate-900 dark:hover:bg-slate-800 dark:text-slate-100',
    link: 'text-primary underline-offset-4 hover:underline',
    primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
    secondary: 'bg-secondary text-white hover:bg-secondary-hover shadow-sm',
    gold: 'bg-gold text-slate-900 hover:bg-gold-light shadow-sm font-semibold',
};

// Altura mínima táctil (44 px) salvo en sm, que se usa dentro de filas densas.
const sizeClasses: Record<ButtonSize, string> = {
    default: 'min-h-touch px-4 py-2',
    sm: 'min-h-9 px-3 py-1.5 text-xs sm:text-sm',
    lg: 'min-h-12 px-6 py-3 text-base',
};

export function Button({
    variant = 'default',
    size = 'default',
    className,
    children,
    type = 'button',
    ...rest
}: ButtonProps) {
    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className ?? ''}`}
            {...rest}
        >
            {children}
        </button>
    );
}

// ============================================================
// Inputs
// ============================================================

/** Clases compartidas por Input y ClearableInput (altura táctil incluida). */
const inputBaseClasses =
    'w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 min-h-touch text-base sm:text-sm shadow-sm transition-colors ' +
    'placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent ' +
    'disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:placeholder:text-slate-400';

export function Input({
    className,
    type = 'text',
    ...rest
}: React.InputHTMLAttributes<HTMLInputElement>) {
    return <input type={type} className={`${inputBaseClasses} ${className ?? ''}`} {...rest} />;
}

export function ClearableInput({
    className,
    type = 'text',
    onClear,
    value,
    disabled,
    ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
    onClear?: () => void;
}) {
    const tieneValor = value !== undefined && value !== null && String(value) !== '';

    return (
        <div className="relative">
            <input
                type={type}
                value={value}
                disabled={disabled}
                className={`${inputBaseClasses} pr-12 ${className ?? ''}`}
                {...rest}
            />
            {tieneValor && onClear && (
                <button
                    type="button"
                    onClick={onClear}
                    disabled={disabled}
                    className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed dark:hover:bg-slate-700 dark:hover:text-slate-200"
                    aria-label="Limpiar"
                    title="Limpiar"
                >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            )}
        </div>
    );
}

// ============================================================
// Dialog
// ============================================================

interface DialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}

export function Dialog({ open, onOpenChange, title, description, children, footer }: DialogProps) {
    const tituloId = React.useId();
    const descripcionId = React.useId();

    // Cerrar con Escape
    React.useEffect(() => {
        if (!open) return;
        const alPresionar = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onOpenChange(false);
        };
        window.addEventListener('keydown', alPresionar);
        return () => window.removeEventListener('keydown', alPresionar);
    }, [open, onOpenChange]);

    // Bloquear el scroll del fondo mientras el modal está abierto
    React.useEffect(() => {
        if (!open) return;
        const anterior = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = anterior;
        };
    }, [open]);

    // Foco inicial + trampa de Tab dentro del modal + restauración al cerrar
    const panelRef = React.useRef<HTMLDivElement>(null);
    const focoPrevioRef = React.useRef<HTMLElement | null>(null);

    React.useEffect(() => {
        if (!open) return;

        focoPrevioRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;

        const panel = panelRef.current;
        const obtenerEnfocables = () =>
            Array.from(
                panel?.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
                ) ?? []
            );

        const primerEnfocable = obtenerEnfocables()[0];
        (primerEnfocable ?? panel)?.focus();

        const alPresionarTab = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return;

            const lista = obtenerEnfocables();
            if (lista.length === 0) {
                e.preventDefault();
                panel?.focus();
                return;
            }

            const primero = lista[0];
            const ultimo = lista[lista.length - 1];

            if (e.shiftKey && document.activeElement === primero) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primero.focus();
            }
        };

        document.addEventListener('keydown', alPresionarTab);

        return () => {
            document.removeEventListener('keydown', alPresionarTab);
            focoPrevioRef.current?.focus?.();
        };
    }, [open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onOpenChange(false);
            }}
        >
            <div
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-labelledby={tituloId}
                aria-describedby={description ? descripcionId : undefined}
                className="flex w-full max-w-[34rem] flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl outline-none dark:bg-slate-900 sm:max-h-[90vh] sm:rounded-2xl"
            >
                {/* Cabecera fija */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700 sm:p-6 sm:pb-4">
                    <div className="min-w-0">
                        <h3
                            id={tituloId}
                            className="text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg"
                        >
                            {title}
                        </h3>
                        {description && (
                            <p
                                id={descripcionId}
                                className="mt-1 text-sm text-slate-500 dark:text-slate-400"
                            >
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="-mr-1 -mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 max-sm:h-11 max-sm:w-11 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label="Cerrar"
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Cuerpo con scroll propio */}
                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 sm:pt-4">{children}</div>

                {footer && (
                    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 p-4 dark:border-slate-700 sm:p-6 sm:pt-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

// ============================================================
// PageHeader
// ============================================================

interface PageHeaderProps {
    title: string;
    description?: string;
    actions?: React.ReactNode;
    breadcrumb?: React.ReactNode;
    className?: string;
}

export function PageHeader({ title, description, actions, breadcrumb, className }: PageHeaderProps) {
    return (
        <header
            className={`flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4 ${className ?? ''}`}
        >
            <div className="min-w-0">
                {breadcrumb && (
                    <div className="mb-1 text-xs text-slate-500 dark:text-slate-400">{breadcrumb}</div>
                )}
                <h1 className="text-h1 font-bold text-slate-900 dark:text-slate-100">{title}</h1>
                {description && (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

// ============================================================
// EmptyState / ErrorState
// ============================================================

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div
            className={`panel flex flex-col items-center justify-center p-6 text-center sm:p-10 ${className ?? ''}`}
        >
            {icon && (
                <div className="mb-3 text-slate-300 dark:text-slate-600" aria-hidden="true">
                    {icon}
                </div>
            )}
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            {description && (
                <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

interface ErrorStateProps {
    title?: string;
    message: string;
    onRetry?: () => void;
    retryLabel?: string;
    className?: string;
}

export function ErrorState({
    title = 'Algo salió mal',
    message,
    onRetry,
    retryLabel = 'Reintentar',
    className,
}: ErrorStateProps) {
    return (
        <div
            role="alert"
            className={`rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/30 sm:p-6 ${className ?? ''}`}
        >
            <p className="text-sm font-semibold text-red-800 dark:text-red-200">{title}</p>
            <p className="mt-1 text-sm text-red-700 dark:text-red-300">{message}</p>
            {onRetry && (
                <div className="mt-3">
                    <Button variant="outline" size="sm" onClick={onRetry}>
                        {retryLabel}
                    </Button>
                </div>
            )}
        </div>
    );
}

// ============================================================
// Skeletons
// ============================================================

export function Skeleton({ className }: { className?: string }) {
    return (
        <div
            aria-hidden="true"
            className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-700/60 ${className ?? 'h-4 w-full'}`}
        />
    );
}

export function SkeletonPanel({ lineas = 3, className }: { lineas?: number; className?: string }) {
    return (
        <div className={`panel space-y-3 p-4 sm:p-5 ${className ?? ''}`} aria-hidden="true">
            <Skeleton className="h-5 w-1/3" />
            {Array.from({ length: lineas }, (_, indice) => (
                <Skeleton
                    key={indice}
                    className={`h-4 ${indice === lineas - 1 ? 'w-2/3' : 'w-full'}`}
                />
            ))}
        </div>
    );
}

// ============================================================
// Badge
// ============================================================

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'gold';

const badgeTonos: Record<BadgeTone, string> = {
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    primary: 'bg-primary/15 text-primary',
    success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    gold: 'bg-gold/20 text-amber-800 dark:text-gold',
};

export function Badge({
    tone = 'neutral',
    children,
    className,
}: {
    tone?: BadgeTone;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${badgeTonos[tone]} ${className ?? ''}`}
        >
            {children}
        </span>
    );
}

// ============================================================
// SegmentedControl
// ============================================================

interface SegmentedOption<T extends string> {
    value: T;
    label: string;
}

interface SegmentedControlProps<T extends string> {
    opciones: ReadonlyArray<SegmentedOption<T>>;
    valor: T;
    onChange: (valor: T) => void;
    ariaLabel: string;
    className?: string;
}

export function SegmentedControl<T extends string>({
    opciones,
    valor,
    onChange,
    ariaLabel,
    className,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={`inline-flex max-w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800 ${className ?? ''}`}
        >
            {opciones.map((opcion) => {
                const activo = opcion.value === valor;
                return (
                    <button
                        key={opcion.value}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => onChange(opcion.value)}
                        className={`min-h-9 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors ${
                            activo
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                    >
                        {opcion.label}
                    </button>
                );
            })}
        </div>
    );
}

// ============================================================
// Stepper
// ============================================================

export function Stepper({
    pasos,
    actual,
    className,
}: {
    pasos: readonly string[];
    actual: number;
    className?: string;
}) {
    return (
        <ol
            className={`flex items-center gap-2 overflow-x-auto pb-1 ${className ?? ''}`}
            aria-label="Progreso del proceso"
        >
            {pasos.map((etiqueta, indice) => {
                const numero = indice + 1;
                const activo = numero === actual;
                const hecho = numero < actual;

                return (
                    <li key={etiqueta} className="flex flex-none items-center gap-2">
                        <span
                            aria-current={activo ? 'step' : undefined}
                            className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold ${
                                activo
                                    ? 'bg-primary text-white'
                                    : hecho
                                      ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                            {numero}
                        </span>
                        <span
                            className={`whitespace-nowrap text-xs font-medium ${
                                activo
                                    ? 'text-slate-900 dark:text-white'
                                    : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {etiqueta}
                        </span>
                        {indice < pasos.length - 1 && (
                            <span
                                aria-hidden="true"
                                className="h-px w-5 bg-slate-300 dark:bg-slate-700 sm:w-8"
                            />
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

// ============================================================
// Toasts (global, aria-live)
// ============================================================

type ToastTone = 'info' | 'success' | 'warning' | 'danger';

interface ToastInput {
    title: string;
    description?: string;
    tone?: ToastTone;
    /** Milisegundos; 0 = no se cierra sola. */
    duration?: number;
}

interface ToastItem extends ToastInput {
    id: string;
}

interface ToastContextValue {
    toast: (input: ToastInput) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const toastTonos: Record<ToastTone, { borde: string; punto: string }> = {
    info: { borde: 'border-primary/40', punto: 'bg-primary' },
    success: { borde: 'border-green-500/50', punto: 'bg-green-500' },
    warning: { borde: 'border-gold/60', punto: 'bg-gold' },
    danger: { borde: 'border-red-500/50', punto: 'bg-red-500' },
};

export function useToast(): ToastContextValue {
    const contexto = React.useContext(ToastContext);
    if (!contexto) {
        throw new Error('useToast debe usarse dentro de <ToastProvider>');
    }
    return contexto;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = React.useState<ToastItem[]>([]);
    const timersRef = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());

    const cerrar = React.useCallback((id: string) => {
        const timer = timersRef.current.get(id);
        if (timer) {
            clearTimeout(timer);
            timersRef.current.delete(id);
        }
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const toast = React.useCallback(
        (input: ToastInput) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const nuevo: ToastItem = { ...input, id };

            setItems((prev) => [...prev.slice(-3), nuevo]);

            if (input.duration !== 0) {
                const timer = setTimeout(() => cerrar(id), input.duration ?? 4000);
                timersRef.current.set(id, timer);
            }
        },
        [cerrar]
    );

    // Limpieza de timers al desmontar
    React.useEffect(() => {
        const timers = timersRef.current;
        return () => {
            timers.forEach(clearTimeout);
            timers.clear();
        };
    }, []);

    const valor = React.useMemo<ToastContextValue>(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={valor}>
            {children}

            <div
                aria-live="polite"
                aria-atomic="false"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-stretch gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
            >
                {items.map((item) => {
                    const tono = toastTonos[item.tone ?? 'info'];
                    return (
                        <div
                            key={item.id}
                            className={`panel pointer-events-auto flex w-full items-start justify-between gap-3 border-l-4 p-3 sm:max-w-sm ${tono.borde}`}
                        >
                            <div className="flex min-w-0 items-start gap-2">
                                <span
                                    aria-hidden="true"
                                    className={`mt-1 h-2 w-2 flex-none rounded-full ${tono.punto}`}
                                />
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                        {item.title}
                                    </p>
                                    {item.description && (
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                            {item.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => cerrar(item.id)}
                                className="flex h-7 w-7 flex-none items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 max-sm:h-11 max-sm:w-11 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                                aria-label="Cerrar notificación"
                            >
                                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}
