/** PADTracker runs on macOS, where the system draws the window buttons and owns the menu bar. */
export const mac = window.pad.platform === 'darwin';
/** Where the PADTracker icon sits: the menu bar on macOS, the system tray elsewhere. */
export const trayName = mac ? 'thanh menu' : 'khay hệ thống';
