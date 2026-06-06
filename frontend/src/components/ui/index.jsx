import clsx from 'clsx';
import { X } from 'lucide-react';

// ========== BUTTON ==========
export function Button({ children, variant = 'primary', size = 'md', className, ...props }) {
  const classes = clsx(
    variant === 'primary' && 'btn-primary',
    variant === 'secondary' && 'btn-secondary',
    variant === 'danger' && 'btn-danger',
    variant === 'ghost' && 'btn-ghost',
    variant === 'outline' && 'btn-outline',
    size === 'sm' && 'text-xs px-3 py-1.5',
    size === 'lg' && 'text-base px-6 py-3',
    className
  );
  return <button className={classes} {...props}>{children}</button>;
}

// ========== INPUT ==========
export function Input({ label, error, className, id, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-surface-700 dark:text-surface-300">
          {label}
        </label>
      )}
      <input id={id} className={clsx('input', error && 'border-danger-500 focus:ring-danger-500/20', className)} {...props} />
      {error && <p className="text-xs text-danger-500">{error}</p>}
    </div>
  );
}

// ========== SELECT ==========
export function Select({ label, error, children, className, id, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-surface-700 dark:text-surface-300">
          {label}
        </label>
      )}
      <select id={id} className={clsx('input', className)} {...props}>
        {children}
      </select>
      {error && <p className="text-xs text-danger-500">{error}</p>}
    </div>
  );
}

// ========== TEXTAREA ==========
export function Textarea({ label, error, className, id, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-surface-700 dark:text-surface-300">
          {label}
        </label>
      )}
      <textarea id={id} className={clsx('input min-h-[100px] resize-y', className)} {...props} />
      {error && <p className="text-xs text-danger-500">{error}</p>}
    </div>
  );
}

// ========== CARD ==========
export function Card({ children, className, ...props }) {
  return (
    <div className={clsx('card p-5', className)} {...props}>
      {children}
    </div>
  );
}

// ========== BADGE ==========
export function Badge({ children, variant = 'neutral', className }) {
  return (
    <span className={clsx(
      `badge-${variant}`,
      className
    )}>
      {children}
    </span>
  );
}

// ========== MODAL ==========
export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className={clsx(
          'modal-content',
          size === 'sm' && 'max-w-sm',
          size === 'md' && 'max-w-lg',
          size === 'lg' && 'max-w-2xl',
          size === 'xl' && 'max-w-4xl',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100 dark:border-surface-700">
          <h3 className="text-lg font-semibold text-surface-800 dark:text-surface-100">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors">
            <X className="w-5 h-5 text-surface-500" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

// ========== AVATAR ==========
export function Avatar({ name, src, size = 'md', className }) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  if (src) {
    return <img src={src} alt={name} className={clsx('rounded-full object-cover', sizeClasses[size], className)} />;
  }

  return (
    <div className={clsx('avatar', sizeClasses[size], className)}>
      {name?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

// ========== LOADER ==========
export function Loader({ size = 'md', className }) {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className={clsx('flex items-center justify-center', className)}>
      <div className={clsx(
        'border-2 border-surface-200 border-t-primary-500 rounded-full animate-spin',
        sizeClasses[size]
      )} />
    </div>
  );
}

// ========== PAGE LOADER ==========
export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-3">
        <Loader size="lg" />
        <p className="text-sm text-surface-500">Loading...</p>
      </div>
    </div>
  );
}

// ========== EMPTY STATE ==========
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <Icon className="w-12 h-12 text-surface-300 dark:text-surface-600 mb-4" />}
      <h3 className="text-lg font-semibold text-surface-700 dark:text-surface-300">{title}</h3>
      {description && <p className="text-sm text-surface-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ========== STAT CARD ==========
export function StatCard({ title, value, icon: Icon, color = 'from-primary-500 to-primary-700', change, subtitle }) {
  return (
    <div className={clsx('stat-card bg-gradient-to-br', color)}>
      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-white/80">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-white/60 mt-1">{subtitle}</p>}
          {change !== undefined && (
            <p className={clsx('text-xs mt-2 font-medium', change >= 0 ? 'text-green-200' : 'text-red-200')}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% from last month
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </div>
  );
}

// ========== SKELETON ==========
export function Skeleton({ className }) {
  return <div className={clsx('skeleton', className)} />;
}

export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-4">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}
