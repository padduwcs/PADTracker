import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import TaskGlyph from './TaskGlyph';

export function TaskIcon({
  task,
  small = false,
}: {
  task: { icon: string; color: string };
  small?: boolean;
}) {
  return (
    <div
      className={`task-icon ${small ? 'small' : ''}`}
      style={{ '--task-color': task.color } as React.CSSProperties}
    >
      <TaskGlyph icon={task.icon} />
    </div>
  );
}

export function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="setting-row">
      <div>
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </div>
      {children}
    </div>
  );
}
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
export function EmptyState({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text?: string;
}) {
  return (
    <div className="empty-state">
      <div>{icon}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
    </div>
  );
}
export function PopupMenu({
  items,
  close,
}: {
  items: { label: string; icon: ReactNode; action: () => void; danger?: boolean }[];
  close: () => void;
}) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [close]);
  return (
    <>
      <div
        className="menu-scrim"
        onClick={close}
        onContextMenu={(e) => {
          e.preventDefault();
          close();
        }}
      />
      <div className="popup-menu" role="menu">
        {items.map((item) => (
          <button
            role="menuitem"
            key={item.label}
            className={item.danger ? 'danger' : ''}
            onClick={() => {
              close();
              item.action();
            }}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
export function Dialog({
  title,
  close,
  children,
  small = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  small?: boolean;
}) {
  useEffect(() => {
    const previously = document.activeElement as HTMLElement;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const focusable = [
          ...document.querySelectorAll<HTMLElement>(
            '.dialog button:not([disabled]), .dialog input, .dialog select',
          ),
        ];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handler);
    const timeout = setTimeout(
      () => document.querySelector<HTMLElement>('.dialog input, .dialog button')?.focus(),
      50,
    );
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('keydown', handler);
      previously?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className={`dialog ${small ? 'small' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dialog-header">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Đóng hộp thoại" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

/**
 * A themed dropdown in place of the native <select>, whose Windows popup ignores the dark
 * theme. Keyboard: arrows move, Enter/Space choose, Escape closes.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = options.find((o) => o.value === value);
  useEffect(() => {
    if (!open) return;
    setFocus(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    const away = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', away);
    return () => window.removeEventListener('mousedown', away);
  }, [open]);
  function choose(v: T) {
    setOpen(false);
    if (v !== value) onChange(v);
  }
  return (
    <div className={`select ${open ? 'open' : ''} ${className}`} ref={root}>
      <button
        type="button"
        className="select-button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) return setOpen(true);
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setFocus((focus + step + options.length) % options.length);
          } else if (open && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            choose(options[focus].value);
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      >
        <span>{selected?.label ?? ''}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="select-list" role="listbox" id={id} aria-label={label}>
          {options.map((o, i) => (
            <div
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={i === focus ? 'focused' : ''}
              onMouseEnter={() => setFocus(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o.value)}
            >
              {o.label}
              {o.value === value && <Check size={13} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
