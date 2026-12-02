/** Componentes UI reutilizables con botones X de limpieza inmediata */
import * as React from 'react';

interface ButtonProps {
    variant?: 'default' | 'destructive' | 'outline' | 'ghost' | 'link' | 'primary' | 'secondary' | 'gold';
    size?: 'default' | 'sm' | 'lg';
    className?: string;
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    'aria-label'?: string;
}

const variantClasses = {
    default: 'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    destructive: 'bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700',
    outline: 'border border-slate-300 bg-transparent hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800',
    ghost: 'hover:bg-slate-100 text-slate-900 dark:hover:bg-slate-800 dark:text-slate-100',
    link: 'text-slate-900 underline-offset-4 hover:underline dark:text-slate-100',
    primary: 'bg-primary text-white hover:bg-blue-600 dark:hover:bg-blue-700',
    secondary: 'bg-secondary text-white hover:bg-red-600 dark:hover:bg-red-700',
    gold: 'bg-yellow-500 text-white hover:bg-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-700',
};

const sizeClasses = {
    default: 'h-10 px-4 py-2',
    sm: 'h-9 rounded-md px-3',
    lg: 'h-11 rounded-md px-8',
};

export function Button({
    variant = 'default',
    size = 'default',
    className,
    children,
    onClick,
    disabled,
    type = 'button',
}: ButtonProps) {
    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disable-pointer-events:none [&:disabled]:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className ?? ''}`}
            onClick={onClick}
            disabled={disabled}
        >
            {children}
        </button>
    );
}

export function Input({
    className,
    type = 'text',
    placeholder,
    value,
    onChange,
    onKeyDown,
    disabled,
    'aria-label': ariaLabel,
}: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <div className="relative">
            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                onKeyDown={onKeyDown}
                disabled={disabled}
                className={`w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:placeholder:text-slate-400 dark:focus-visible:ring-primary-600 ${className ?? ''}`}
                aria-label={ariaLabel}
            />
            {value && value !== ''}
        </div>
    );
}

export function ClearableInput({
    className,
    type = 'text',
    placeholder,
    value,
    onChange,
    onClear,
    disabled,
    'aria-label': ariaLabel,
}: React.InputHTMLAttributes<HTMLInputElement> & {
    onClear?: () => void;
}) {
    return (
        <div className="relative">
            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                disabled={disabled}
                className={`w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 pr-10 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:placeholder:text-slate-400 dark:focus-visible:ring-primary-600 ${className ?? ''}`}
                aria-label={ariaLabel}
            />
            {value && value !== '' && onClear && (
                <button
                    type="button"
                    onClick={onClear}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:cursor-not-allowed"
                    aria-label="Limpiar"
                >
                    ✕
                </button>
            )}
        </div>
    );
}

export function Dialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    footer,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {title}
                        </h3>
                        {description && (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="rounded-sm p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Cerrar"
                    >
                        ✕
                    </button>
                </div>
                <div className="mt-4">
                    {children}
                </div>
                {footer && (
                    <div className="mt-6 flex justify-end gap-2">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}