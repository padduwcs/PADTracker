import {
  Monitor,
  RotateCcw,
  Download,
  Upload,
  Sun,
  Moon,
  Check,
  LogOut,
  FileDown,
} from 'lucide-react';
import {
  petCorners,
  PET_SCALE_MAX,
  PET_SCALE_MIN,
  PET_SCALE_STEP,
  type PetCorner,
  type Snapshot,
} from '../../shared/model';
import type { Run } from '../types';
import Otter from '../Otter';
import { SettingRow, Toggle } from '../components/ui';

const cornerNames: Record<PetCorner, string> = {
  'bottom-right': 'Góc phải dưới',
  'bottom-left': 'Góc trái dưới',
  'top-right': 'Góc phải trên',
  'top-left': 'Góc trái trên',
};

export default function SettingsPage({
  state,
  run,
  busy,
  fileAction,
}: {
  state: Snapshot;
  run: Run;
  busy: boolean;
  fileAction: (action: 'backup' | 'restore' | 'exportCsv') => void;
}) {
  const s = state.settings;
  return (
    <div className="settings-layout">
      <div className="settings-left">
        <section className="panel settings-panel startup-panel">
          <h2>Khởi động</h2>
          <SettingRow title="Tự khởi động cùng Windows">
            <Monitor size={21} />
            <Toggle
              label="Khởi động cùng Windows"
              checked={s.autoStart}
              onChange={(autoStart) => run({ type: 'settings', settings: { autoStart } })}
            />
          </SettingRow>
        </section>
        <section className="panel settings-panel">
          <h2>Desktop Pet</h2>
          <div className="pet-settings">
            <div className="pet-preview">
              <Otter working={!!state.active} />
            </div>
            <div>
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
              <div className="pet-size">
                <strong>Kích thước</strong>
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
                <span>{Math.round(s.petScale * 100)}%</span>
              </div>
              <div className="pet-position">
                <strong>Vị trí</strong>
                <select
                  aria-label="Góc màn hình của pet"
                  value={s.petCorner}
                  onChange={(e) =>
                    run({ type: 'settings', settings: { petCorner: e.target.value as PetCorner } })
                  }
                >
                  {petCorners.map((c) => (
                    <option key={c} value={c}>
                      {cornerNames[c]}
                    </option>
                  ))}
                </select>
                <button
                  className="soft-button"
                  title="Đưa pet về góc đã chọn"
                  onClick={() => run({ type: 'pet.reset' })}
                >
                  <RotateCcw size={13} />
                  Đặt lại vị trí
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div className="settings-right">
        <section className="panel settings-panel">
          <h2>Giao diện</h2>
          <div className="theme-options">
            <button
              className={s.theme === 'light' ? 'selected' : ''}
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
        </section>
        <section className="panel settings-panel inline-panel">
          <h2>Ngôn ngữ</h2>
          <select
            aria-label="Ngôn ngữ"
            value={s.language}
            title="Hiện PADTracker có giao diện tiếng Việt"
            onChange={(e) =>
              run({ type: 'settings', settings: { language: e.target.value as 'vi' } })
            }
          >
            <option value="vi">Tiếng Việt</option>
          </select>
        </section>
        <section className="panel settings-panel data-panel">
          <div className="data-primary">
            <h2>Dữ liệu</h2>
            <button className="soft-button" disabled={busy} onClick={() => fileAction('backup')}>
              <Download size={14} />
              Sao lưu…
            </button>
          </div>
          <details className="data-details">
            <summary>Tùy chọn dữ liệu</summary>
            <div className="data-actions">
              <button className="soft-button" disabled={busy} onClick={() => fileAction('restore')}>
                <Upload size={14} />
                Khôi phục
              </button>
              <button
                className="soft-button"
                disabled={busy}
                onClick={() => fileAction('exportCsv')}
              >
                <FileDown size={14} />
                Xuất CSV
              </button>
            </div>
            <p title={state.dataPath}>{state.dataPath}</p>
          </details>
        </section>
        <button className="quit-button" onClick={() => window.pad.window('quit')}>
          <LogOut size={14} />
          Thoát PADTracker
        </button>
      </div>
    </div>
  );
}
