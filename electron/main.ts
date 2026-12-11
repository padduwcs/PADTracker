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
import { setAutostart } from './linux';
import type { Command, PetAlarmSide, PetWindowMode } from '../shared/model';

const testing = !!process.env.PAD_TEST_DATA;
const linux = process.platform === 'linux';
const mac = process.platform === 'darwin';
/** The display backend given on the command line; Chromium fills in its own choice later. */
const ozoneArgument = process.argv.find((arg) => arg.startsWith('--ozone-platform='));
if (testing) app.setPath('userData', process.env.PAD_TEST_DATA!);
/**
 * A native Wayland window cannot place itself, follow the cursor or stay on top, and the
 * desktop pet needs all three: run through XWayland unless the user chose a backend. The
 * browser process picks its backend before this script runs, so start again with the switch.
 */
const relaunchForX11 =
  linux &&
  !!process.env.DISPLAY &&
  (!!process.env.WAYLAND_DISPLAY || process.env.XDG_SESSION_TYPE === 'wayland') &&
  !ozoneArgument;
if (relaunchForX11) {
  app.relaunch({
    // An AppImage runs from a mount that goes away when it exits: start the image itself.
    execPath: process.env.APPIMAGE || process.execPath,
    args: [...process.argv.slice(1), '--ozone-platform=x11'],
  });
  app.exit(0);
} else if (!app.requestSingleInstanceLock()) app.quit();
else {
  let main: BrowserWindow | null = null;
  let pet: BrowserWindow | null = null;
  let flyout: BrowserWindow | null = null;
  let flyoutHiddenAt = 0;
  let tray: Tray | null = null;
  let trayStatus = '';
  let trayMenu: Menu | null = null;
  let store: TrackerStore;
  let quitting = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let ready = false;
  const root = join(__dirname, '../..');
  const dev = !app.isPackaged && !!process.env.PAD_DEV_SERVER_URL;
  const iconPath = join(root, 'dist/icon.png');
  const icon = () => nativeImage.createFromPath(iconPath);
  /** Use the same artwork as the app window and render it at each tray density. */
  const trayIcon = () => {
    const source = icon();
    // Linux panels scale the icon to their own size: give them one sharp image.
    if (linux) return source.resize({ width: 64, quality: 'best' });
    // The macOS menu bar fits an 18 pt icon, on Retina displays at twice the pixels.
    const size = mac ? 18 : 16;
    const image = nativeImage.createEmpty();
    for (const scaleFactor of mac ? [1, 2] : [1, 1.25, 1.5, 2])
      image.addRepresentation({
        scaleFactor,
        buffer: source.resize({ width: Math.round(size * scaleFactor), quality: 'best' }).toPNG(),
      });
    return image;
  };
  const windows = () =>
    [main, pet, flyout].filter((w): w is BrowserWindow => !!w && !w.isDestroyed());
  function broadcast() {
    if (!store) return;
    const state = store.snapshot();
    if (petShowAlarm !== !!state.alarm) {
      petShowAlarm = !!state.alarm;
      layoutPet();
    }
    refreshTray(state);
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
      // macOS keeps its own close, minimize and zoom buttons over the sidebar instead of ours.
      ...(mac
        ? { titleBarStyle: 'hidden' as const, trafficLightPosition: { x: 16, y: 14 } }
        : { frame: false }),
      show: false,
      backgroundColor: '#f6f2ec',
      title: 'PADTracker — Personal Activity & Duration Tracker',
      icon: icon(),
      webPreferences: { ...webPreferences, autoplayPolicy: 'no-user-gesture-required' },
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
  // Pet window size at 100 %; the renderer zooms its content by settings.petScale.
  const PET_WIDTH = 330;
  // The top 12 px stay empty (see .desktop-pet) so a pet standing up tall is never cut off.
  const PET_HEIGHTS: Record<PetWindowMode, number> = { pet: 178, dock: 274, list: 532 };
  let petMode: PetWindowMode = 'pet';
  let petShowAlarm = false;
  /** Where the collapsed pet was before its panel pushed it up, to return there on collapse. */
  let petRestY: number | null = null;
  let petDrag: ReturnType<typeof setInterval> | undefined;
  let petTopmost: ReturnType<typeof setInterval> | undefined;
  /** The pet was hidden from Settings, the tray or its own × button. */
  let petTurnedOff = false;
  /** How often the pet reclaims the top of the z-order from other always-on-top windows. */
  const PET_TOPMOST_INTERVAL = 1500;
  /**
   * X11 drops skipTaskbar for an ordinary window, so the pet and the flyout would show in the
   * dock and window switcher, and GNOME would post "PADTracker is ready" when the pet appears
   * without focus. Window managers keep toolbar windows out of both, and they still take focus.
   */
  const linuxPanel = linux ? { type: 'toolbar' } : {};
  /**
   * On macOS a panel floats over full-screen apps, appears on every Space and takes clicks
   * without bringing PADTracker and its main window to the front.
   */
  const floatingPanel = linux ? linuxPanel : mac ? { type: 'panel' } : {};
  function petSize(mode = petMode) {
    const scale = store.settings().petScale;
    return {
      width: Math.round(PET_WIDTH * scale),
      height: Math.round(PET_HEIGHTS[mode] * scale),
    };
  }
  /** Keeps the whole window on the display it is mostly on. */
  function clampToDisplay(
    bounds: Electron.Rectangle,
    area = screen.getDisplayMatching(bounds).workArea,
  ): Electron.Rectangle {
    return {
      ...bounds,
      x: Math.round(Math.max(area.x, Math.min(bounds.x, area.x + area.width - bounds.width))),
      y: Math.round(Math.max(area.y, Math.min(bounds.y, area.y + area.height - bounds.height))),
    };
  }
  function savePetPosition() {
    if (!pet || pet.isDestroyed() || quitting) return;
    const { x: petX, y } = pet.getBounds();
    return store.execute({ type: 'settings', settings: { petX, petY: petRestY ?? y } });
  }
  function petPosition() {
    if (!pet) return;
    const s = store.settings();
    const area = screen.getPrimaryDisplay().workArea;
    const size = petSize('dock');
    const x = s.petX ?? area.x + area.width - size.width - 20;
    const y = s.petY ?? area.y + area.height - size.height - 20;
    petRestY = null;
    const rest = clampToDisplay({ x, y, ...size });
    layoutPet(rest);
  }
  /** The list can scroll when the display cannot fit the expanded pet at its chosen scale. */
  function layoutPet(from?: Electron.Rectangle, anchorTopRight = false) {
    if (!pet || pet.isDestroyed()) return;
    from ??= pet.getBounds();
    const size = petSize();
    const area = screen.getDisplayMatching(from).workArea;
    const x = anchorTopRight ? from.x + from.width - size.width : from.x;
    size.height = Math.min(size.height, area.height);
    // Leave enough room for the dock below the pet so revealing it keeps the pet in place.
    const dockHeight = Math.min(petSize('dock').height, area.height);
    const rest = clampToDisplay(
      { x, y: petRestY ?? from.y, width: size.width, height: dockHeight },
      area,
    ).y;
    const y = petMode === 'list' && anchorTopRight ? from.y : rest;
    const core = clampToDisplay({ x, y, ...size }, area);
    petRestY = petMode === 'list' && core.y !== rest ? rest : null;
    const spaceLeft = core.x - area.x;
    const spaceRight = area.x + area.width - core.x - core.width;
    const side: PetAlarmSide = !petShowAlarm ? null : spaceRight >= spaceLeft ? 'right' : 'left';
    pet.setBounds(core);
    pet.webContents.send('pet:alarm-side', side);
  }
  /**
   * Windows lets any other always-on-top window (the taskbar, Start, another app) cover the
   * pet, and does not raise it again. Reapply the highest level and move the pet back above
   * them without taking focus. The tray flyout is left on top while it is open.
   * Linux window managers and macOS keep an always-on-top window above on their own: only
   * restore the flag.
   */
  function keepPetOnTop() {
    if (!pet || pet.isDestroyed() || !pet.isVisible()) return;
    if (!store.settings().alwaysOnTop) return;
    if (flyout?.isVisible()) return;
    if (linux || mac) {
      if (!pet.isAlwaysOnTop()) pet.setAlwaysOnTop(true);
      return;
    }
    pet.setAlwaysOnTop(true, 'screen-saver');
    pet.moveTop();
  }
  function reloadPet() {
    if (!pet || pet.isDestroyed() || quitting) return;
    petMode = 'pet';
    pet.webContents.reload();
  }
  function createPet() {
    petMode = 'pet';
    pet = new BrowserWindow({
      ...petSize(),
      frame: false,
      transparent: true,
      resizable: false,
      skipTaskbar: true,
      show: false,
      hasShadow: false,
      alwaysOnTop: store.settings().alwaysOnTop,
      webPreferences,
      ...floatingPanel,
    });
    petPosition();
    pet.once('ready-to-show', () => {
      if (store.settings().petVisible) pet?.showInactive();
    });
    pet.on('show', () => {
      // A desktop pet follows the user to every workspace. X11 only applies this once shown.
      if (linux) pet?.setVisibleOnAllWorkspaces(true);
      keepPetOnTop();
    });
    // A crashed or killed renderer leaves the transparent window empty: load it again.
    pet.webContents.on('render-process-gone', (_event, details) => {
      if (details.reason !== 'clean-exit' && !quitting) reloadPet();
    });
    pet.on('always-on-top-changed', (_event, onTop) => {
      if (!onTop) setImmediate(keepPetOnTop);
    });
    pet.on('close', (e) => {
      if (!quitting) {
        e.preventDefault();
        petTurnedOff = true;
        pet?.hide();
        store.execute({ type: 'settings', settings: { petVisible: false } });
        broadcast();
      }
    });
    load(pet, 'pet');
  }
  const FLYOUT_WIDTH = 300;
  const FLYOUT_HEIGHT = 380;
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
      ...floatingPanel,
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
    keepPetOnTop();
  }
  /** Opens the quick panel right above (or below) the notification-area icon, pointing at it. */
  function showFlyout() {
    if (!flyout || flyout.isDestroyed()) createFlyout();
    // Linux trays do not report where the icon is: open beside the panel, under the cursor.
    const anchor = linux ? undefined : tray?.getBounds();
    const cursor = screen.getCursorScreenPoint();
    const display = screen.getDisplayNearestPoint(anchor ? { x: anchor.x, y: anchor.y } : cursor);
    const area = display.workArea;
    const centre = anchor?.width
      ? anchor.x + anchor.width / 2
      : linux
        ? cursor.x
        : area.x + area.width - 60;
    const panelAbove = area.y - display.bounds.y;
    const panelBelow = display.bounds.y + display.bounds.height - area.y - area.height;
    const below = linux
      ? panelAbove >= panelBelow
      : !!anchor?.height && anchor.y < area.y + area.height / 2;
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
  /** A failure to write the autostart entry is reported once, not on every settings change. */
  let autostartFailed = false;
  function applySettings() {
    const s = store.settings();
    if (testing) {
      // Tests never register PADTracker to start at login.
    } else if (linux) {
      try {
        setAutostart(s.autoStart, [
          // An AppImage runs from a temporary mount: start the image file itself.
          process.env.APPIMAGE || app.getPath('exe'),
          ...(app.isPackaged ? [] : [app.getAppPath()]),
          ...(app.commandLine.hasSwitch('no-sandbox') ? ['--no-sandbox'] : []),
          ...(ozoneArgument ? [ozoneArgument] : []),
          '--background',
        ]);
      } catch (error) {
        if (!autostartFailed) dialog.showErrorBox('Không thể đặt tự khởi động', String(error));
        autostartFailed = true;
      }
    } else if (mac) {
      // A login item points at the app bundle: an unpacked build would register bare Electron.
      if (app.isPackaged && app.getLoginItemSettings().openAtLogin !== s.autoStart)
        app.setLoginItemSettings({ openAtLogin: s.autoStart });
    } else
      app.setLoginItemSettings({
        openAtLogin: s.autoStart,
        path: app.getPath('exe'),
        args: app.isPackaged ? ['--background'] : [app.getAppPath(), '--background'],
      });
    if (s.petVisible) {
      if (!pet) createPet();
      else if (petTurnedOff) {
        // Turning the pet back on also redraws it, whatever state it was left in.
        petTurnedOff = false;
        pet.webContents.once('did-finish-load', () => pet?.showInactive());
        reloadPet();
      }
    } else if (pet && !petTurnedOff) {
      petTurnedOff = true;
      pet.hide();
    }
    if (s.alwaysOnTop) keepPetOnTop();
    else pet?.setAlwaysOnTop(false);
  }
  /** On macOS a menu set on the icon opens on every click: keep the left click for the panel. */
  function setTrayMenu(menu: Menu) {
    trayMenu = menu;
    if (!mac) tray?.setContextMenu(menu);
  }
  function refreshTray(state: ReturnType<TrackerStore['snapshot']>) {
    const { active, alarm, settings } = state;
    const status = JSON.stringify([!!active, alarm?.taskId, settings.petVisible]);
    if (!tray || trayStatus === status) return;
    trayStatus = status;
    setTrayMenu(
      Menu.buildFromTemplate([
        // Most Linux panels open this menu on a left click too, so offer the quick panel here.
        ...(linux ? [{ label: 'Bảng nhanh', click: showFlyout }] : []),
        { label: 'Mở PADTracker', click: showMain },
        ...(alarm
          ? [
              {
                label: 'Tắt chuông',
                click: () => {
                  store.execute({ type: 'alarm.dismiss', taskId: alarm.taskId });
                  broadcast();
                },
              },
            ]
          : []),
        {
          label: 'Tạm dừng đồng hồ',
          enabled: !!active,
          click: () => {
            store.pause();
            broadcast();
            applySettings();
          },
        },
        {
          label: 'Hiện desktop pet',
          type: 'checkbox',
          checked: settings.petVisible,
          click: () => {
            store.execute({ type: 'settings', settings: { petVisible: !settings.petVisible } });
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
  /** The macOS menu bar: Vietnamese labels, and the shortcuts text fields need, such as ⌘C. */
  function macMenu() {
    return Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [
          { role: 'about', label: 'Giới thiệu PADTracker' },
          { type: 'separator' },
          { role: 'hide', label: 'Ẩn PADTracker' },
          { role: 'hideOthers', label: 'Ẩn các ứng dụng khác' },
          { role: 'unhide', label: 'Hiện tất cả' },
          { type: 'separator' },
          { role: 'quit', label: 'Thoát PADTracker' },
        ],
      },
      {
        label: 'Sửa',
        submenu: [
          { role: 'undo', label: 'Hoàn tác' },
          { role: 'redo', label: 'Làm lại' },
          { type: 'separator' },
          { role: 'cut', label: 'Cắt' },
          { role: 'copy', label: 'Sao chép' },
          { role: 'paste', label: 'Dán' },
          { role: 'selectAll', label: 'Chọn tất cả' },
        ],
      },
      {
        label: 'Cửa sổ',
        submenu: [
          { role: 'minimize', label: 'Thu nhỏ' },
          { role: 'zoom', label: 'Phóng to' },
          { role: 'close', label: 'Đóng cửa sổ' },
          { type: 'separator' },
          { label: 'Mở PADTracker', accelerator: 'CommandOrControl+0', click: showMain },
        ],
      },
    ]);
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
        let state = store.execute(command);
        if (
          command.type === 'settings' ||
          command.type === 'timer.start' ||
          command.type === 'timer.pause'
        )
          applySettings();
        if (command.type === 'settings' && command.settings.petScale !== undefined) {
          layoutPet(undefined, true);
          state = savePetPosition() ?? state;
        }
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
      ipcMain.handle('pet:resize', (event, mode: PetWindowMode) => {
        if (
          event.sender !== pet?.webContents ||
          typeof mode !== 'string' ||
          !Object.hasOwn(PET_HEIGHTS, mode)
        )
          return;
        petMode = mode;
        layoutPet();
      });
      // Dragging is done here rather than with -webkit-app-region, so a click still opens the
      // panel and the pet can be grabbed: the window follows the cursor until 'end'.
      ipcMain.handle('pet:drag', (event, phase: 'start' | 'end') => {
        if (event.sender !== pet?.webContents) return;
        clearInterval(petDrag);
        petDrag = undefined;
        if (phase === 'start') {
          const grab = screen.getCursorScreenPoint();
          const start = pet.getBounds();
          petRestY = null;
          petDrag = setInterval(() => {
            if (!pet || pet.isDestroyed() || !pet.isVisible()) {
              clearInterval(petDrag);
              petDrag = undefined;
              return;
            }
            const at = screen.getCursorScreenPoint();
            // Always the canonical size: at fractional display scaling Windows rounds each
            // setBounds, and reusing the current size would let the window creep wider.
            const bounds = { x: start.x + at.x - grab.x, y: start.y + at.y - grab.y, ...petSize() };
            const area = screen.getDisplayMatching(bounds).workArea;
            bounds.height = Math.min(bounds.height, area.height);
            const fit = clampToDisplay(
              {
                ...bounds,
                height: Math.min(area.height, Math.max(bounds.height, petSize('dock').height)),
              },
              area,
            );
            pet.setBounds({ ...bounds, x: fit.x, y: fit.y });
          }, 16);
        } else if (phase === 'end') {
          layoutPet();
          savePetPosition();
          broadcast();
        }
      });
      ipcMain.handle('backup', async () => {
        const result = await dialog.showSaveDialog(main!, {
          title: 'Sao lưu PADTracker',
          defaultPath: `PADTracker-${new Date().toISOString().slice(0, 10)}.sqlite`,
          filters: [{ name: 'Cơ sở dữ liệu SQLite', extensions: ['sqlite'] }],
        });
        if (result.canceled || !result.filePath) return null;
        const samePath = (a: string, b: string) =>
          linux ? a === b : a.toLowerCase() === b.toLowerCase();
        if (samePath(result.filePath, store.path))
          throw new Error('Hãy chọn vị trí khác tệp dữ liệu đang sử dụng.');
        writeFileSync(result.filePath, store.backup(), { flush: true });
        broadcast();
        return result.filePath;
      });
      ipcMain.handle('restore', async () => {
        const result = await dialog.showOpenDialog(main!, {
          title: 'Khôi phục bản sao lưu',
          filters: [{ name: 'Cơ sở dữ liệu SQLite', extensions: ['sqlite'] }],
          properties: ['openFile'],
        });
        if (result.canceled) return false;
        const confirm = await dialog.showMessageBox(main!, {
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
      ipcMain.handle('clear-data', (event) => {
        if (event.sender !== main?.webContents) throw new Error('Thao tác không hợp lệ.');
        const copiesDeleted = store.clearData();
        clearInterval(petDrag);
        petDrag = undefined;
        applySettings();
        petPosition();
        broadcast();
        return copiesDeleted;
      });
      ipcMain.handle('export:csv', async () => {
        const result = await dialog.showSaveDialog(main!, {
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
          (typeof v === 'number' ? String(v) : String(v).replace(/^[=+@-]/, "'$&")).replace(
            /"/g,
            '""',
          ) +
          '"';
        const tasks = new Map(state.tasks.map((task) => [task.id, task]));
        const entries = [
          ...state.sessions
            .filter((s) => s.endedAt > s.startedAt)
            .map((s) => ({
              taskId: s.taskId,
              at: s.startedAt,
              start: new Date(s.startedAt).toLocaleString('vi-VN'),
              end: new Date(s.endedAt).toLocaleString('vi-VN'),
              seconds: (s.endedAt - s.startedAt) / 1000,
              adjustment: '',
            })),
          ...state.adjustments.map((edit) => ({
            taskId: edit.taskId,
            at: edit.createdAt,
            start: '',
            end: '',
            seconds: edit.delta / 1000,
            adjustment: new Date(edit.createdAt).toLocaleString('vi-VN'),
          })),
        ].sort((a, b) => a.at - b.at);
        const lines = [
          [
            'Ngày',
            'Công việc',
            'Bắt đầu',
            'Kết thúc',
            'Số giây',
            'Hoàn thành',
            'Điều chỉnh thủ công lúc',
          ],
          ...entries.map((entry) => {
            const task = tasks.get(entry.taskId)!;
            return [
              task.date,
              task.name,
              entry.start,
              entry.end,
              entry.seconds,
              task.completed ? 'Có' : 'Không',
              entry.adjustment,
            ];
          }),
        ];
        writeFileSync(
          result.filePath,
          '\uFEFF' + lines.map((row) => row.map(quote).join(',')).join('\r\n'),
        );
        return result.filePath;
      });
      if (mac) {
        Menu.setApplicationMenu(macMenu());
        // A packaged app takes its Dock icon from the bundle; Electron's own would show in dev.
        if (!app.isPackaged) app.dock?.setIcon(icon());
      }
      createMain();
      tray = new Tray(trayIcon());
      tray.setToolTip('PADTracker');
      tray.on('click', toggleFlyout);
      if (mac) tray.on('right-click', () => trayMenu && tray?.popUpContextMenu(trayMenu));
      else
        tray.on('double-click', () => {
          hideFlyout();
          showMain();
        });
      createFlyout();
      applySettings();
      petTopmost = setInterval(keepPetOnTop, PET_TOPMOST_INTERVAL);
      refreshTray(store.snapshot());
      // macOS starts a login item without arguments, but says it opened it at login.
      const openedAtLogin = mac && app.getLoginItemSettings().wasOpenedAtLogin;
      if (process.argv.includes('--background') || openedAtLogin) {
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
      }, 1000);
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
        `${String(error)}\n\nDữ liệu của bạn được giữ nguyên. Nếu tệp dữ liệu bị hỏng, có thể khôi phục từ bản sao theo ngày trong thư mục backups, cạnh tệp dữ liệu.`,
      );
      quitting = true;
      app.quit();
    }
  });
  app.on('window-all-closed', () => {});
  // Transparent windows can stay blank after the GPU process restarts: redraw the pet.
  app.on('child-process-gone', (_event, details) => {
    if (details.type === 'GPU') setTimeout(reloadPet, 500);
  });
  app.on('before-quit', () => {
    quitting = true;
    clearInterval(timer);
    clearInterval(petDrag);
    clearInterval(petTopmost);
    if (store) store.close();
    tray?.destroy();
  });
  app.on('activate', () => {
    if (ready) showMain();
  });
}
