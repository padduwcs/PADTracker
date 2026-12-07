import { RotateCcw, Download, Upload, Sun, Moon, Check, LogOut } from 'lucide-react';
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
import { Select, SettingRow, Toggle } from '../components/ui';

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
          <SettingRow
            title="Tự khởi động cùng Windows"
            description="Mở thu gọn ở khay hệ thống khi bạn đăng nhập."
          >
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
              <span className="pet-preview-cushion" />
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
              <SettingRow title="Vị trí">
                <div className="pet-position">
                  <Select
                    label="Góc màn hình của pet"
                    value={s.petCorner}
                    options={petCorners.map((c) => ({ value: c, label: cornerNames[c] }))}
                    onChange={(petCorner) => run({ type: 'settings', settings: { petCorner } })}
                  />
                  <button
                    className="icon-button framed"
                    aria-label="Đưa pet về góc đã chọn"
                    title="Đưa pet về góc đã chọn"
                    onClick={() => run({ type: 'pet.reset' })}
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </SettingRow>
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
          <p className="panel-note">
            Mọi dữ liệu nằm trên máy này. PADTracker tự giữ bản sao mỗi ngày; bạn có thể lưu thêm
            một bản ở nơi khác.
          </p>
          <div className="data-actions">
            <button className="soft-button" disabled={busy} onClick={() => fileAction('backup')}>
              <Download size={14} />
              Sao lưu…
            </button>
            <button className="soft-button" disabled={busy} onClick={() => fileAction('restore')}>
              <Upload size={14} />
              Khôi phục…
            </button>
          </div>
          <div className="quit-row">
            <span>Nút × chỉ ẩn cửa sổ; đồng hồ và pet vẫn chạy.</span>
            <button className="quit-button" onClick={() => window.pad.window('quit')}>
              <LogOut size={14} />
              Thoát hẳn
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
