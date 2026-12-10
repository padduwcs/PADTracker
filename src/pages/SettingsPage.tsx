import { useState } from 'react';
import { Download, Upload, Sun, Moon, Check, LogOut, Sparkles, Trash2 } from 'lucide-react';
import {
  PET_KINDS,
  PET_SCALE_MAX,
  PET_SCALE_MIN,
  PET_SCALE_STEP,
  type Snapshot,
} from '../../shared/model';
import type { Run } from '../types';
import PetArt, { petNames } from '../components/PetArt';
import { Dialog, Select, SettingRow, Toggle } from '../components/ui';
import { usePetMotion } from '../components/usePetMotion';

export default function SettingsPage({
  state,
  run,
  busy,
  fileAction,
  clearData,
}: {
  state: Snapshot;
  run: Run;
  busy: boolean;
  fileAction: (action: 'backup' | 'restore') => void;
  clearData: () => Promise<void>;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const autoStartLabel =
    window.pad.platform === 'win32'
      ? { title: 'Tự khởi động cùng Windows', label: 'Khởi động cùng Windows' }
      : { title: 'Tự khởi động khi đăng nhập', label: 'Khởi động khi đăng nhập' };
  const s = state.settings;
  const { action, canAnimate, playNext, stop } = usePetMotion({ kind: s.petKind });
  return (
    <div className="settings-layout">
      <div className="settings-left">
        <section className="panel settings-panel startup-panel">
          <h2>Ứng dụng</h2>
          <SettingRow title={autoStartLabel.title}>
            <Toggle
              label={autoStartLabel.label}
              checked={s.autoStart}
              onChange={(autoStart) => run({ type: 'settings', settings: { autoStart } })}
            />
          </SettingRow>
          <SettingRow title="Âm báo công việc">
            <Toggle
              label="Âm báo công việc"
              checked={s.alarmSound}
              onChange={(alarmSound) => run({ type: 'settings', settings: { alarmSound } })}
            />
          </SettingRow>
        </section>
        <section className="panel settings-panel">
          <div className="pet-settings-heading">
            <h2>Desktop Pet</h2>
            <button
              className="soft-button"
              disabled={!canAnimate}
              title={canAnimate ? undefined : 'Đang giảm chuyển động theo cài đặt hệ thống'}
              onClick={playNext}
            >
              <Sparkles size={14} />
              Thử động tác
            </button>
          </div>
          <div className="pet-options" role="group" aria-label="Chọn thú cưng">
            {PET_KINDS.map((kind) => {
              const selected = kind === s.petKind;
              return (
                <button
                  key={kind}
                  className="pet-option"
                  aria-pressed={selected}
                  onClick={() => {
                    if (selected) return;
                    stop();
                    void run({ type: 'settings', settings: { petKind: kind } });
                  }}
                >
                  <span className="pet-preview" data-kind={kind}>
                    <span className="pet-preview-cushion" />
                    <PetArt
                      kind={kind}
                      animate={selected && canAnimate}
                      action={selected ? action : null}
                    />
                  </span>
                  <span className="pet-option-name">
                    {petNames[kind]}
                    {selected && <Check size={14} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
          <SettingRow title="Hiện pet trên màn hình">
            <Toggle
              label="Hiện pet trên màn hình"
              checked={s.petVisible}
              onChange={(petVisible) => run({ type: 'settings', settings: { petVisible } })}
            />
          </SettingRow>
          <SettingRow title="Luôn nổi lên trên">
            <Toggle
              label="Luôn nổi lên trên"
              checked={s.alwaysOnTop}
              onChange={(alwaysOnTop) => run({ type: 'settings', settings: { alwaysOnTop } })}
            />
          </SettingRow>
          <SettingRow title="Kích thước">
            <div className="pet-size">
              <input
                type="range"
                aria-label="Kích thước pet"
                min={PET_SCALE_MIN}
                max={PET_SCALE_MAX}
                step={PET_SCALE_STEP}
                value={s.petScale}
                onChange={(e) =>
                  run({ type: 'settings', settings: { petScale: Number(e.target.value) } })
                }
              />
              <span className="num">{Math.round(s.petScale * 100)}%</span>
            </div>
          </SettingRow>
        </section>
      </div>
      <div className="settings-right">
        <section className="panel settings-panel">
          <h2>Giao diện</h2>
          <div className="theme-options">
            <button
              className={s.theme === 'light' ? 'selected' : ''}
              aria-pressed={s.theme === 'light'}
              onClick={() => run({ type: 'settings', settings: { theme: 'light' } })}
            >
              <div className="theme-scenery light-scenery">
                <Sun size={24} />
                <i />
                <b />
              </div>
              <span>Sáng{s.theme === 'light' && <Check size={12} />}</span>
            </button>
            <button
              className={s.theme === 'dark' ? 'selected' : ''}
              aria-pressed={s.theme === 'dark'}
              onClick={() => run({ type: 'settings', settings: { theme: 'dark' } })}
            >
              <div className="theme-scenery dark-scenery">
                <Moon size={24} />
                <i />
                <b />
              </div>
              <span>Tối{s.theme === 'dark' && <Check size={12} />}</span>
            </button>
          </div>
          <SettingRow title="Ngôn ngữ">
            <Select
              label="Ngôn ngữ"
              value={s.language}
              options={[{ value: 'vi', label: 'Tiếng Việt' }]}
              onChange={(language) => run({ type: 'settings', settings: { language } })}
            />
          </SettingRow>
        </section>
        <section className="panel settings-panel data-panel">
          <h2>Dữ liệu</h2>
          <div className="data-actions">
            <button className="soft-button" disabled={busy} onClick={() => fileAction('backup')}>
              <Download size={14} />
              Sao lưu
            </button>
            <button className="soft-button" disabled={busy} onClick={() => fileAction('restore')}>
              <Upload size={14} />
              Khôi phục
            </button>
            <button className="soft-button" disabled={busy} onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} />
              Xóa dữ liệu
            </button>
          </div>
          <div className="quit-row">
            <button className="quit-button" onClick={() => window.pad.window('quit')}>
              <LogOut size={14} />
              Thoát hẳn
            </button>
          </div>
        </section>
      </div>
      {confirmClear && (
        <Dialog title="Xóa toàn bộ dữ liệu?" close={() => setConfirmClear(false)} small>
          <p className="dialog-description">
            Kho công việc, lịch sử và các bản sao lưu tự động sẽ bị xóa. Cài đặt sẽ trở về mặc định.
            Bạn vẫn có thể khôi phục từ tệp sao lưu đã lưu riêng.
          </p>
          <div className="dialog-actions">
            <button className="soft-button" onClick={() => setConfirmClear(false)}>
              Hủy
            </button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={() => {
                setConfirmClear(false);
                void clearData();
              }}
            >
              Xóa toàn bộ
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
