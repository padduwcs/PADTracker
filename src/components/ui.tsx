import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import TaskGlyph from './TaskGlyph';

export function TaskIcon({ task, small = false }: { task: { icon: string }; small?: boolean }) {
  return (
    <div className={`task-icon ${small ? 'small' : ''}`}>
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
  const anchor = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function dismiss() {
    trigger.current?.focus({ preventScroll: true });
    close();
  }
  const closeOnScroll = useEffectEvent((event: Event) => {
    if (event.target instanceof Node && menu.current?.contains(event.target)) return;
    dismiss();
  });
  useLayoutEffect(() => {
    const panel = menu.current!;
    const holder = anchor.current!.parentElement!;
    const button = holder.querySelector<HTMLElement>('button[aria-haspopup="menu"]');
    trigger.current =
      button ?? holder.querySelector('button') ?? (document.activeElement as HTMLElement);
    const inset = 8;
    const at = (button ?? holder).getBoundingClientRect();
    const left = Math.max(inset, Math.min(at.right, innerWidth - inset) - panel.offsetWidth);
    const below = at.bottom + 4;
    const above = at.top - panel.offsetHeight - 4;
    const top = below + panel.offsetHeight <= innerHeight - inset ? below : Math.max(inset, above);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.querySelector('button')?.focus({ preventScroll: true });
    const closeMenu = (event: Event) => closeOnScroll(event);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, []);
  return (
    <>
      <span ref={anchor} hidden />
      {createPortal(
        <>
          <div
            className="menu-scrim"
            onClick={dismiss}
            onPointerDown={(e) => e.stopPropagation()}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dismiss();
            }}
          />
          <div
            ref={menu}
            className="popup-menu"
            role="menu"
            onPointerDown={(e) => e.stopPropagation()}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || e.key === 'Tab') {
                if (e.key === 'Escape') e.preventDefault();
                e.stopPropagation();
                dismiss();
                return;
              }
              if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              const buttons = [...e.currentTarget.querySelectorAll('button')];
              const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
              let next = current + (e.key === 'ArrowUp' ? -1 : 1);
              if (e.key === 'Home') next = 0;
              if (e.key === 'End') next = buttons.length - 1;
              buttons[(next + buttons.length) % buttons.length]?.focus();
            }}
          >
            {items.map((item) => (
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                key={item.label}
                className={item.danger ? 'danger' : ''}
                onClick={() => {
                  dismiss();
                  item.action();
                }}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}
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
  const content = useRef<HTMLElement>(null);
  const dismiss = useEffectEvent(close);
  useLayoutEffect(() => {
    const previously = document.activeElement as HTMLElement;
    const section = content.current!;
    (
      section.querySelector<HTMLElement>('[data-autofocus]') ?? section.querySelector('button')
    )?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) dismiss();
      if (e.key === 'Tab') {
        const focusable = [
          ...section.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled)',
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
    return () => {
      window.removeEventListener('keydown', handler);
      previously?.focus({ preventScroll: true });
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
        ref={content}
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
    <div
      className={`select ${open ? 'open' : ''} ${className}`}
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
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
