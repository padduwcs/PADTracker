import {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  ipcMain,
  powerMonitor,
  screen,
  dialog,
} from 'electron';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { TrackerStore } from './store';
import type { Command } from '../shared/model';

const testing = !!process.env.PAD_TEST_DATA;
if (testing) app.setPath('userData', process.env.PAD_TEST_DATA!);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let main: BrowserWindow | null = null;
  let pet: BrowserWindow | null = null;
  let flyout: BrowserWindow | null = null;
  let flyoutHiddenAt = 0;
  let tray: Tray | null = null;
  let store: TrackerStore;
  let quitting = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let moving: ReturnType<typeof setTimeout> | undefined;
  let ready = false;
  const root = join(__dirname, '../..');
  const dev = !app.isPackaged && !!process.env.PAD_DEV_SERVER_URL;
  const iconPath = join(root, 'dist/icon.png');
  const icon = () => nativeImage.createFromPath(iconPath);
  const windows = () =>
    [main, pet, flyout].filter((w): w is BrowserWindow => !!w && !w.isDestroyed());
  function broadcast() {
    if (!store) return;
    const state = store.snapshot();
    windows().forEach((w) => w.webContents.send('state:changed', state));
  }
  function showMain() {
    if (!main || main.isDestroyed()) createMain();
    if (main?.isMinimized()) main.restore();
    main?.show();
    main?.focus();
  }
  function load(window: BrowserWindow, mode: '' | 'pet' | 'flyout' = '') {
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (e) => e.preventDefault());
    if (dev) window.loadURL(`${process.env.PAD_DEV_SERVER_URL}${mode ? `/?${mode}=1` : '/'}`);
    else window.loadFile(join(root, 'dist/index.html'), { query: mode ? { [mode]: '1' } : {} });
  }
  const webPreferences = {
    preload: join(__dirname, 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    backgroundThrottling: false,
  };
  function createMain() {
    main = new BrowserWindow({
      width: 1120,
      height: 660,
      minWidth: 1000,
      minHeight: 620,
      frame: false,
      show: false,
      backgroundColor: '#f6f2ec',
      title: 'PADTracker — Personal Activity & Duration Tracker',
      icon: icon(),
      webPreferences,
    });
    main.once('ready-to-show', () => main?.show());
    main.on('close', (e) => {
      if (!quitting) {
        e.preventDefault();
        main?.hide();
      }
    });
    load(main);
  }
  function petPosition(reset = false) {
    if (!pet) return;
    const s = store.settings();
    const area = screen.getPrimaryDisplay().workArea;
    const left = s.petCorner.endsWith('left');
    const top = s.petCorner.startsWith('top');
    const cornerX = left ? area.x + 20 : area.x + area.width - 350;
    const cornerY = top ? area.y + 20 : area.y + area.height - 320;
    let x = !reset && s.petX !== null ? s.petX : cornerX;
    let y = !reset && s.petY !== null ? s.petY : cornerY;
    const bounds = { x, y, width: 330, height: 300 };
    const display = screen.getDisplayMatching(bounds).workArea;
    x = Math.max(display.x, Math.min(x, display.x + display.width - 330));
    y = Math.max(display.y, Math.min(y, display.y + display.height - 300));
    pet.setPosition(Math.round(x), Math.round(y));
  }
  function createPet() {
    pet = new BrowserWindow({
      width: 330,
      height: 300,
      frame: false,
      transparent: true,
      resizable: false,
      skipTaskbar: true,
      show: false,
      hasShadow: false,
      alwaysOnTop: store.settings().alwaysOnTop,
      webPreferences,
    });
    petPosition();
    pet.once('ready-to-show', () => {
      if (store.settings().petVisible) pet?.showInactive();
    });
    pet.on('moved', () => {
      clearTimeout(moving);
      moving = setTimeout(() => {
        if (!pet || pet.isDestroyed() || quitting) return;
        const [petX, petY] = pet.getPosition();
        store.execute({ type: 'settings', settings: { petX, petY } });
        broadcast();
      }, 350);
    });
    pet.on('close', (e) => {
      if (!quitting) {
        e.preventDefault();
        pet?.hide();
        store.execute({ type: 'settings', settings: { petVisible: false } });
        broadcast();
      }
    });
    load(pet, 'pet');
  }
  const FLYOUT_WIDTH = 300;
  const FLYOUT_HEIGHT = 330;
  function createFlyout() {
    flyout = new BrowserWindow({
      width: FLYOUT_WIDTH,
      height: FLYOUT_HEIGHT,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      skipTaskbar: true,
      show: false,
      hasShadow: false,
      alwaysOnTop: true,
      webPreferences,
    });
    flyout.on('blur', () => hideFlyout());
    flyout.on('close', (e) => {
      if (!quitting) {
        e.preventDefault();
        hideFlyout();
      }
    });
    load(flyout, 'flyout');
  }
  function hideFlyout() {
    if (!flyout?.isVisible()) return;
    flyout.hide();
    flyoutHiddenAt = Date.now();
  }
  /** Opens the quick panel right above (or below) the notification-area icon, pointing at it. */
  function showFlyout() {
    if (!flyout || flyout.isDestroyed()) createFlyout();
    const anchor = tray?.getBounds();
    const area = screen.getDisplayNearestPoint(
      anchor ? { x: anchor.x, y: anchor.y } : screen.getCursorScreenPoint(),
    ).workArea;
    const centre = anchor?.width ? anchor.x + anchor.width / 2 : area.x + area.width - 60;
    const below = !!anchor?.height && anchor.y < area.y + area.height / 2;
    const x = Math.round(
      Math.max(
        area.x + 8,
        Math.min(centre - FLYOUT_WIDTH / 2, area.x + area.width - FLYOUT_WIDTH - 8),
      ),
    );
    const y = below ? area.y + 4 : area.y + area.height - FLYOUT_HEIGHT - 4;
    const tail = Math.round(Math.max(28, Math.min(centre - x, FLYOUT_WIDTH - 28)));
    flyout!.setBounds({ x, y, width: FLYOUT_WIDTH, height: FLYOUT_HEIGHT });
    void flyout!.webContents.executeJavaScript(
      `document.documentElement.style.setProperty('--tail-x','${tail}px');document.documentElement.dataset.tail='${below ? 'top' : 'bottom'}';`,
    );
    flyout!.show();
    flyout!.focus();
  }
  function toggleFlyout() {
    // A click on the tray icon blurs (and hides) an open flyout first; don't reopen it at once.
    if (flyout?.isVisible() || Date.now() - flyoutHiddenAt < 250) hideFlyout();
    else showFlyout();
  }
  function applySettings() {
    const s = store.settings();
    if (!testing)
      app.setLoginItemSettings({
        openAtLogin: s.autoStart,
        path: app.getPath('exe'),
        args: app.isPackaged ? ['--background'] : [app.getAppPath(), '--background'],
      });
    if (s.petVisible) {
      if (!pet) createPet();
      else pet.showInactive();
    } else pet?.hide();
    pet?.setAlwaysOnTop(s.alwaysOnTop);
    tray?.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Mở PADTracker', click: showMain },
        {
          label: 'Tạm dừng đồng hồ',
          enabled: !!store.snapshot().active,
          click: () => {
            store.pause();
            broadcast();
            applySettings();
          },
        },
        {
          label: 'Hiện desktop pet',
          type: 'checkbox',
          checked: s.petVisible,
          click: () => {
            store.execute({ type: 'settings', settings: { petVisible: !s.petVisible } });
            applySettings();
            broadcast();
          },
        },
        { type: 'separator' },
        {
          label: 'Thoát PADTracker',
          click: () => {
            quitting = true;
            app.quit();
          },
        },
      ]),
    );
  }
  app.on('second-instance', () => {
    if (ready) showMain();
  });
  app.whenReady().then(async () => {
    try {
      store = await TrackerStore.open(
        join(app.getPath('userData'), 'padtracker.sqlite'),
        app.isPackaged
          ? join(process.resourcesPath, 'sql-wasm.wasm')
          : join(root, 'node_modules/sql.js/dist/sql-wasm.wasm'),
      );
      ipcMain.handle('state:get', () => store.snapshot());
      ipcMain.handle('command', (_event, command: Command) => {
        if (!command || typeof command.type !== 'string') throw new Error('Thao tác không hợp lệ.');
        const state = store.execute(command);
        if (
          command.type === 'settings' ||
          command.type === 'timer.start' ||
          command.type === 'timer.pause' ||
          command.type === 'timer.stop'
        )
          applySettings();
        if (
          command.type === 'pet.reset' ||
          (command.type === 'settings' && command.settings.petCorner !== undefined)
        )
          petPosition(true);
        broadcast();
        return state;
      });
      ipcMain.handle('window', (event, action: string) => {
        const sender = BrowserWindow.fromWebContents(event.sender);
        switch (action) {
          case 'minimize':
            sender?.minimize();
            break;
          case 'maximize':
            if (sender === main) main?.isMaximized() ? main.unmaximize() : main?.maximize();
            break;
          case 'close':
            sender?.close();
            break;
          case 'open':
            if (sender === flyout) hideFlyout();
            showMain();
            break;
          case 'quit':
            quitting = true;
            app.quit();
            break;
          default:
            throw new Error('Thao tác không hợp lệ.');
        }
      });
      ipcMain.handle('pet:resize', (event, expanded: boolean) => {
        if (event.sender !== pet?.webContents || typeof expanded !== 'boolean') return;
        const height = expanded ? 540 : 300;
        const bounds = pet.getBounds();
        const area = screen.getDisplayMatching(bounds).workArea;
        pet.setBounds({
          x: bounds.x,
          y: Math.min(bounds.y, area.y + area.height - height),
          width: 330,
          height,
        });
      });
      ipcMain.handle('backup', async () => {
        const result = await dialog.showSaveDialog({
          title: 'Sao lưu PADTracker',
          defaultPath: `PADTracker-${new Date().toISOString().slice(0, 10)}.sqlite`,
          filters: [{ name: 'Cơ sở dữ liệu SQLite', extensions: ['sqlite'] }],
        });
        if (result.canceled || !result.filePath) return null;
        if (result.filePath.toLowerCase() === store.path.toLowerCase())
          throw new Error('Hãy chọn vị trí khác tệp dữ liệu đang sử dụng.');
        writeFileSync(result.filePath, store.backup(), { flush: true });
        broadcast();
        return result.filePath;
      });
      ipcMain.handle('restore', async () => {
        const result = await dialog.showOpenDialog({
          title: 'Khôi phục bản sao lưu',
          filters: [{ name: 'Cơ sở dữ liệu SQLite', extensions: ['sqlite'] }],
          properties: ['openFile'],
        });
        if (result.canceled) return false;
        const confirm = await dialog.showMessageBox({
          type: 'question',
          buttons: ['Hủy', 'Khôi phục'],
          defaultId: 0,
          cancelId: 0,
          title: 'Khôi phục dữ liệu',
          message: 'Thay dữ liệu hiện tại bằng bản sao lưu?',
          detail:
            'Dữ liệu hiện tại sẽ được giữ trong một tệp .before-restore ở cùng thư mục dữ liệu. Đồng hồ đang chạy sẽ tạm dừng.',
        });
        if (confirm.response !== 1) return false;
        store.restore(readFileSync(result.filePaths[0]));
        applySettings();
        petPosition();
        broadcast();
        return true;
      });
      ipcMain.handle('export:csv', async () => {
        const result = await dialog.showSaveDialog({
          title: 'Xuất lịch sử',
          defaultPath: 'PADTracker-lich-su.csv',
          filters: [{ name: 'CSV', extensions: ['csv'] }],
        });
        if (result.canceled || !result.filePath) return null;
        store.tick();
        broadcast();
        const state = store.snapshot();
        const quote = (v: unknown) =>
          '"' +
          String(v)
            .replace(/^[=+@-]/, "'$&")
            .replace(/"/g, '""') +
          '"';
        const lines = [
          ['Ngày', 'Công việc', 'Bắt đầu', 'Kết thúc', 'Số giây', 'Hoàn thành'],
          ...state.sessions
            .filter((s) => s.endedAt > s.startedAt)
            .map((s) => {
              const t = state.tasks.find((t) => t.id === s.taskId)!;
              return [
                t.date,
                t.name,
                new Date(s.startedAt).toLocaleString('vi-VN'),
                new Date(s.endedAt).toLocaleString('vi-VN'),
                (s.endedAt - s.startedAt) / 1000,
                t.completed ? 'Có' : 'Không',
              ];
            }),
        ];
        writeFileSync(
          result.filePath,
          '\uFEFF' + lines.map((row) => row.map(quote).join(',')).join('\r\n'),
        );
        return result.filePath;
      });
      createMain();
      tray = new Tray(icon().resize({ width: 24, height: 24 }));
      tray.setToolTip('PADTracker — Nhẹ nhàng, theo nhịp của bạn');
      tray.on('click', toggleFlyout);
      tray.on('double-click', () => {
        hideFlyout();
        showMain();
      });
      createFlyout();
      applySettings();
      if (process.argv.includes('--background')) {
        main?.removeAllListeners('ready-to-show');
      }
      timer = setInterval(() => {
        try {
          if (store.tick()) broadcast();
        } catch (e) {
          store.pause();
          broadcast();
          dialog.showErrorBox('Không thể lưu dữ liệu', String(e));
        }
      }, 5000);
      const pauseForSystem = () => {
        store.pause();
        broadcast();
        applySettings();
      };
      powerMonitor.on('suspend', pauseForSystem);
      powerMonitor.on('lock-screen', pauseForSystem);
      powerMonitor.on('resume', () => {
        store.tick();
        broadcast();
      });
      screen.on('display-removed', () => petPosition());
      ready = true;
    } catch (error) {
      dialog.showErrorBox(
        'PADTracker không thể khởi động',
        `${String(error)}\n\nDữ liệu của bạn được giữ nguyên. Nếu tệp dữ liệu bị hỏng, có thể khôi phục từ padtracker.sqlite.bak trong thư mục dữ liệu ứng dụng.`,
      );
      quitting = true;
      app.quit();
    }
  });
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => {
    quitting = true;
    clearInterval(timer);
    clearTimeout(moving);
    if (store) store.close();
    tray?.destroy();
  });
  app.on('activate', () => {
    if (ready) showMain();
  });
}
