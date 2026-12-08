import { useState } from 'react';
import { Check, Clock3 } from 'lucide-react';
import { durationText, type TaskInput } from '../../shared/model';
import type { Editor } from '../types';
import { Dialog, TaskIcon } from './ui';
import TaskGlyph, { taskStickers } from './TaskGlyph';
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
const stickerOptions = Object.keys(taskStickers);
const maxDuration = 10080;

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
  const [durationInvalid, setDurationInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  function changeDuration(value: string) {
    setDuration(value);
    setDurationInvalid(false);
  }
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
        <div className="editor-name">
          <TaskIcon task={{ icon }} />
          <label>
            Tên công việc
            <input
              data-autofocus
              required
              maxLength={100}
              value={name}
              placeholder="Ví dụ: Viết báo cáo"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </div>
        <span className="field-label" id="task-sticker-label">
          Biểu tượng
        </span>
        <div className="emoji-picker" role="group" aria-labelledby="task-sticker-label">
          {stickerOptions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Chọn biểu tượng ${emoji}`}
              aria-pressed={icon === emoji}
              className={icon === emoji ? 'selected' : ''}
              onClick={() => setIcon(emoji)}
            >
              <TaskGlyph icon={emoji} />
            </button>
          ))}
        </div>
        <span className="field-label" id="task-color-label">
          Màu sắc
        </span>
        <div className="color-picker" role="group" aria-labelledby="task-color-label">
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
          Thời lượng dự kiến
        </label>
        <div className={`duration-field ${durationInvalid ? 'invalid' : ''}`}>
          <Clock3 size={17} aria-hidden="true" />
          <input
            id="duration-input"
            type="number"
            inputMode="numeric"
            min="0"
            max={maxDuration}
            step="1"
            required
            value={duration}
            aria-invalid={durationInvalid || undefined}
            aria-describedby={durationInvalid ? 'duration-unit duration-error' : 'duration-unit'}
            onChange={(e) => changeDuration(e.target.value)}
            onInvalid={(e) => {
              e.preventDefault();
              setDurationInvalid(true);
              e.currentTarget.focus();
            }}
          />
          <span id="duration-unit">phút</span>
        </div>
        {durationInvalid && (
          <p className="field-error" id="duration-error" role="alert">
            Nhập số phút nguyên từ 0 đến {maxDuration.toLocaleString('vi-VN')}.
          </p>
        )}
        <div className="duration-shortcuts">
          {[0, 15, 30, 60, 120].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={duration !== '' && Number(duration) === v}
              onClick={() => changeDuration(String(v))}
            >
              {v === 0 ? 'Linh hoạt' : durationText(v * 60000)}
            </button>
          ))}
        </div>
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
