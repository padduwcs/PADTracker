import { useState } from 'react';
import { Check, Clock3, Leaf } from 'lucide-react';
import { durationText, type TaskInput } from '../../shared/model';
import type { Editor } from '../types';
import { Dialog, TaskIcon } from './ui';
import TaskGlyph from './TaskGlyph';
const colors = [
  '#4d9993',
  '#ee946c',
  '#eab779',
  '#7da8ae',
  '#da969a',
  '#9297c9',
  '#b69a87',
  '#81a877',
];
const emojiOptions = [
  '💻',
  '📖',
  '📙',
  '🏋️',
  '🪷',
  '🎨',
  '🎵',
  '☕',
  '📝',
  '🚶',
  '🧹',
  '🎯',
  '🌱',
  '🧠',
  '🎸',
  '🍳',
];

export default function TaskEditor({
  editor,
  close,
  save,
}: {
  editor: Editor;
  close: () => void;
  save: (task: TaskInput) => Promise<void>;
}) {
  const [name, setName] = useState(editor.task?.name || '');
  const [icon, setIcon] = useState(editor.task?.icon || '📝');
  const [color, setColor] = useState(editor.task?.color || colors[0]);
  const [duration, setDuration] = useState(String(editor.task?.duration ?? 60));
  const [saving, setSaving] = useState(false);
  return (
    <Dialog
      title={
        editor.task
          ? 'Chỉnh sửa công việc'
          : editor.scope === 'library'
            ? 'Tạo công việc trong kho'
            : 'Thêm việc cho hôm nay'
      }
      close={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await save({ name: name.trim(), icon, color, duration: Number(duration) });
          } finally {
            setSaving(false);
          }
        }}
      >
        <p className="dialog-description">
          {editor.scope === 'library'
            ? 'Lưu vào kho để dùng lại ở các ngày sau.'
            : 'Chỉ thêm vào hôm nay, không lưu vào kho.'}
        </p>
        <div className="editor-name">
          <TaskIcon task={{ icon, color }} />
          <label>
            Tên công việc
            <input
              autoFocus
              required
              maxLength={100}
              value={name}
              placeholder="Ví dụ: Viết báo cáo"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </div>
        <label className="field-label">Biểu tượng</label>
        <div className="emoji-picker">
          {emojiOptions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Chọn biểu tượng ${emoji}`}
              className={icon === emoji ? 'selected' : ''}
              onClick={() => setIcon(emoji)}
            >
              <TaskGlyph icon={emoji} />
            </button>
          ))}
        </div>
        <label className="field-label">Màu sắc</label>
        <div className="color-picker">
          {colors.map((c) => (
            <button
              type="button"
              key={c}
              aria-label={`Chọn màu ${c}`}
              aria-pressed={color === c}
              style={{ background: c }}
              onClick={() => setColor(c)}
            >
              {color === c && <Check size={16} />}
            </button>
          ))}
        </div>
        <label className="field-label" htmlFor="duration-input">
          Thời lượng dự kiến <small>Không bắt buộc</small>
        </label>
        <div className="duration-field">
          <Clock3 size={17} />
          <input
            id="duration-input"
            type="number"
            min="0"
            max="10080"
            step="1"
            required
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <span>phút</span>
        </div>
        <div className="duration-shortcuts">
          {[0, 15, 30, 60, 120].map((v) => (
            <button
              key={v}
              type="button"
              className={Number(duration) === v ? 'active' : ''}
              onClick={() => setDuration(String(v))}
            >
              {v === 0 ? 'Linh hoạt' : durationText(v * 60000)}
            </button>
          ))}
        </div>
        <p className="editor-gentle">
          <Leaf size={14} />
          Chỉ là dự kiến. Bạn luôn có thể làm lâu hơn.
        </p>
        <div className="dialog-actions">
          <button type="button" className="soft-button" onClick={close}>
            Hủy
          </button>
          <button disabled={saving || !name.trim()} className="primary-button" type="submit">
            <Check size={16} />
            {saving ? 'Đang lưu…' : editor.task ? 'Lưu thay đổi' : 'Thêm công việc'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
