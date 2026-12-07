import {
  Monitor,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  FolderOpen,
  Download,
  Upload,
  ArrowUpRight,
  Sun,
  Moon,
  Check,
  Leaf,
} from 'lucide-react';
import type { Snapshot } from '../../shared/model';
import type { Run } from '../types';
import Otter from '../Otter';
import { SettingRow, Toggle } from '../components/ui';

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
  const settings = state.settings;
  return (
    <div className="settings-layout">
      <div className="settings-left">
        <section className="panel settings-panel">
          <div className="settings-heading">
            <Monitor size={19} />
            <h2>Khởi động</h2>
          </div>
          <SettingRow
            title="Khởi động cùng Windows"
            description="Sẵn sàng khi bạn bắt đầu một ngày mới"
          >
            <Toggle
              label="Khởi động cùng Windows"
              checked={settings.autoStart}
              onChange={(autoStart) => run({ type: 'settings', settings: { autoStart } })}
            />
          </SettingRow>
        </section>
        <section className="panel settings-panel">
          <div className="settings-heading">
            <Sparkles size={19} />
            <h2>Desktop Pet</h2>
            <span className="subtle-badge">Người bạn nhỏ</span>
          </div>
          <div className="pet-settings">
            <div className="pet-preview">
              <Otter working={!!state.active} />
              <span>Luôn ở đây cùng bạn.</span>
            </div>
            <div>
              <SettingRow title="Hiện pet trên màn hình" description="Theo dõi và điều khiển nhanh">
                <Toggle
                  label="Hiện pet trên màn hình"
                  checked={settings.petVisible}
                  onChange={(petVisible) => run({ type: 'settings', settings: { petVisible } })}
                />
              </SettingRow>
              <SettingRow title="Luôn nổi lên trên" description="Hiện phía trên các cửa sổ khác">
                <Toggle
                  label="Luôn nổi lên trên"
                  checked={settings.alwaysOnTop}
                  onChange={(alwaysOnTop) => run({ type: 'settings', settings: { alwaysOnTop } })}
                />
              </SettingRow>
              <div className="pet-position">
                <div>
                  <strong>Vị trí trên màn hình</strong>
                  <span>Kéo pet đến nơi bạn thích</span>
                </div>
                <button className="soft-button" onClick={() => run({ type: 'pet.reset' })}>
                  <RotateCcw size={14} />
                  Đặt lại vị trí
                </button>
              </div>
            </div>
          </div>
        </section>
        <section className="panel settings-panel">
          <div className="settings-heading">
            <ShieldCheck size={19} />
            <h2>Dữ liệu của bạn</h2>
          </div>
          <p className="setting-description">
            Mọi công việc và thời gian được lưu trên máy. Không tài khoản, không máy chủ, không cần
            Internet.
          </p>
          <div className="data-path">
            <FolderOpen size={16} />
            <span title={state.dataPath}>{state.dataPath}</span>
          </div>
          <div className="data-actions">
            <button className="soft-button" disabled={busy} onClick={() => fileAction('backup')}>
              <Download size={16} />
              Sao lưu dữ liệu
            </button>
            <button className="soft-button" disabled={busy} onClick={() => fileAction('restore')}>
              <Upload size={16} />
              Khôi phục
            </button>
            <button className="text-button" disabled={busy} onClick={() => fileAction('exportCsv')}>
              Xuất CSV
              <ArrowUpRight size={14} />
            </button>
          </div>
          <p className="backup-note">Sao lưu sẽ tạm dừng đồng hồ để lưu trọn vẹn các phiên.</p>
        </section>
      </div>
      <div className="settings-right">
        <section className="panel settings-panel">
          <div className="settings-heading">
            <Sun size={19} />
            <h2>Giao diện</h2>
          </div>
          <div className="theme-options">
            <button
              className={settings.theme === 'light' ? 'selected' : ''}
              onClick={() => run({ type: 'settings', settings: { theme: 'light' } })}
            >
              <div className="theme-scenery light-scenery">
                <Sun size={25} />
                <i />
                <b />
              </div>
              <span>Sáng{settings.theme === 'light' && <Check size={14} />}</span>
            </button>
            <button
              className={settings.theme === 'dark' ? 'selected' : ''}
              onClick={() => run({ type: 'settings', settings: { theme: 'dark' } })}
            >
              <div className="theme-scenery dark-scenery">
                <Moon size={25} />
                <i />
                <b />
              </div>
              <span>Tối{settings.theme === 'dark' && <Check size={14} />}</span>
            </button>
          </div>
        </section>
        <section className="panel about-panel">
          <div className="brand-mark">P</div>
          <h2>PADTracker</h2>
          <span>Personal Activity & Duration Tracker</span>
          <p>
            Một không gian nhỏ để tổ chức,
            <br />
            ghi nhận và hiểu ngày của bạn.
          </p>
          <div>
            <Leaf size={15} />
            Tự do làm điều bạn muốn.
          </div>
          <small>Phiên bản 1.0.0 · Dành cho Windows</small>
        </section>
        <button className="quit-button" onClick={() => window.pad.window('quit')}>
          Thoát hoàn toàn PADTracker
          <ArrowUpRight size={14} />
        </button>
        <p className="tray-note">
          Nút × chỉ ẩn cửa sổ. Bạn có thể mở lại từ pet hoặc khay hệ thống.
        </p>
      </div>
    </div>
  );
}
