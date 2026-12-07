import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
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
  text: string;
}) {
  return (
    <div className="empty-state">
      <div>{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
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
      <div className="menu-scrim" onClick={close} />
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
}: {
  title: string;
  close: () => void;
  children: ReactNode;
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
      <section className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog-header">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="Đóng hộp thoại" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
