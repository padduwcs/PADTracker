import { _electron as electron, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const dataDir = mkdtempSync(join(tmpdir(), 'padtracker-e2e-'));
const output = resolve('test-results');
mkdirSync(output, { recursive: true });
const mac = process.platform === 'darwin';
const env = { ...process.env, PAD_TEST_DATA: dataDir };
delete env.ELECTRON_RUN_AS_NODE;
delete env.PAD_DEV_SERVER_URL;
let app;
let assertions = 0;
const errors = [];
const check = (condition, description) => {
  if (!condition) throw new Error(description);
  assertions++;
  console.log(`✓ ${description}`);
};
async function launch() {
  const instance = await electron.launch({
    executablePath: process.env.PAD_TEST_EXECUTABLE || undefined,
    // On Linux PADTracker restarts itself through XWayland, which Playwright cannot follow.
    args: [
      ...(process.env.PAD_TEST_EXECUTABLE ? [] : [resolve('.')]),
      ...(process.platform === 'linux' ? ['--ozone-platform=x11'] : []),
    ],
    env,
    timeout: 30000,
  });
  instance.on('window', (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
    // A render error is caught and the window reloads, so it surfaces only in the console.
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
  });
  try {
    await instance.firstWindow();
    let page;
    await expect
      .poll(
        () => {
          page = instance
            .windows()
            .find(
              (w) =>
                !/[?&](pet|flyout)=1/.test(w.url()) &&
                /^(file:|http:\/\/127\.0\.0\.1:)/.test(w.url()),
            );
          return !!page;
        },
        { timeout: 20000 },
      )
      .toBe(true);
    page.setDefaultTimeout(10000);
    await page.waitForSelector('.app-shell', { timeout: 20000 });
    return { instance, page };
  } catch (error) {
    await instance.close();
    throw error;
  }
}
/** The × in the title bar, or on macOS the red window button, which closes the window. */
async function closeMain() {
  if (!mac) {
    await app
      .windows()
      .find((w) => !/[?&](pet|flyout)=1/.test(w.url()))
      .getByRole('button', { name: 'Đóng vào khay hệ thống', exact: true })
      .click();
    return;
  }
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()
      .find((w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()))
      .close(),
  );
}
try {
  let launched = await launch();
  app = launched.instance;
  let page = launched.page;
  await page.screenshot({ path: join(output, '01-today-empty.png') });
  const sidebarLogo = page.locator('.brand-tile');
  await expect(sidebarLogo).toHaveAttribute('src', './brand/tile.png');
  await expect.poll(() => sidebarLogo.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  check(
    await page.getByRole('heading', { name: 'Hôm nay', exact: true }).isVisible(),
    'Today renders in a sandboxed Electron window',
  );
  const mainWindowState = () =>
    app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows().find(
        (w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()),
      );
      return { maximized: window.isMaximized(), minimized: window.isMinimized() };
    });
  if (mac) {
    // macOS draws its own window buttons over the sidebar, and the menu bar holds the
    // shortcuts that text fields need.
    await expect(page.locator('.titlebar button')).toHaveCount(0);
    const native = await app.evaluate(({ BrowserWindow, Menu }) => {
      const window = BrowserWindow.getAllWindows().find(
        (w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()),
      );
      const menu = Menu.getApplicationMenu();
      return {
        buttons: window.getWindowButtonPosition(),
        edit: menu?.items.find((item) => item.label === 'Sửa')?.submenu?.items.map((i) => i.role),
      };
    });
    const brand = await page.locator('.brand-tile').boundingBox();
    check(
      native.buttons?.x === 16 &&
        brand.y >= native.buttons.y + 20 &&
        ['copy', 'paste', 'selectall'].every((role) => native.edit?.includes(role)),
      'macOS window buttons sit above the logo and the Edit menu offers copy and paste',
    );
  } else {
    const maximize = page.getByRole('button', { name: 'Phóng to', exact: true });
    await maximize.click();
    await expect.poll(async () => (await mainWindowState()).maximized).toBe(true);
    await maximize.click();
    await expect.poll(async () => (await mainWindowState()).maximized).toBe(false);
    await page.getByRole('button', { name: 'Thu nhỏ', exact: true }).click();
    await expect.poll(async () => (await mainWindowState()).minimized).toBe(true);
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()
        .find((w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()))
        .restore();
    });
    check(true, 'Main window controls minimize, maximize and restore');
  }
  await page.getByRole('button', { name: 'Xem ngày hôm qua' }).click();
  await expect(page.getByRole('heading', { name: 'Lịch sử', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ngày sau', exact: true })).toBeEnabled();
  await page.getByRole('navigation').getByRole('button', { name: 'Hôm nay', exact: true }).click();
  await page.locator('.date-pill').click();
  await expect(page.getByRole('button', { name: 'Ngày sau', exact: true })).toBeDisabled();
  await page.getByRole('navigation').getByRole('button', { name: 'Hôm nay', exact: true }).click();
  check(true, 'Today date controls open history on the intended day');
  const libName = await page.locator('.library-drag-handle').first().innerText();
  const source = await page.locator('.library-drag-handle').first().boundingBox();
  const target = await page.locator('.today-drop').boundingBox();
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(source.x + 20, source.y + 8, { steps: 5 });
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 15 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).tasks.length))
    .toBe(1);
  check(true, `Drag library task into Today (${libName.split('\n')[0]})`);
  await page.getByRole('button', { name: 'Thêm Học tiếng Anh vào hôm nay', exact: true }).hover();
  await page.getByRole('button', { name: 'Thêm Học tiếng Anh vào hôm nay', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).tasks.length))
    .toBe(2);
  check(true, 'Add another reusable task without removing it from the library');
  await page.locator('.focus-menu > .icon-button').hover();
  await page.locator('.focus-menu > .icon-button').click();
  await page.getByRole('menuitem', { name: 'Chỉnh sửa', exact: true }).click();
  const editDialog = page.getByRole('dialog');
  await expect(editDialog.getByLabel('Tên công việc')).toBeFocused();
  const duration = editDialog.getByLabel('Thời lượng dự kiến');
  const saveChanges = editDialog.getByRole('button', { name: 'Lưu thay đổi', exact: true });
  await duration.fill('1560');
  await saveChanges.click();
  await expect(editDialog).toHaveCount(0);
  await expect(page.locator('.plan-warning')).toContainText('Vượt 24 giờ');
  await expect(page.locator('.plan-warning')).toContainText(/Thiếu .+/);
  const pet = app.windows().find((w) => w.url().includes('pet=1'));
  if (!pet) throw new Error('Pet did not open');
  const petCharacter = pet.locator('.pet-grab');
  const petDock = pet.locator('.pet-dock');
  const petFrame = pet.locator('.desktop-pet');
  const showPetDock = async () => {
    await petCharacter.hover();
    await expect(petDock).toBeVisible();
  };
  const leavePet = async () => {
    await pet.mouse.move(-4, -4);
    await pet.evaluate(() => document.activeElement?.blur());
  };
  const petBounds = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().includes('pet=1'))
        .getBounds(),
    );
  await expect(petDock).toBeHidden();
  await expect(petFrame).toHaveAttribute('data-pet-window', 'pet');
  const onlyPet = await petBounds();
  await showPetDock();
  await expect.poll(async () => (await petBounds()).height).toBeGreaterThan(onlyPet.height + 60);
  await expect.poll(async () => (await petBounds()).y).toBe(onlyPet.y);
  await petDock.hover();
  await expect(petDock).toBeVisible();
  await leavePet();
  await expect(petDock).toBeHidden();
  await expect.poll(async () => (await petBounds()).height).toBe(onlyPet.height);
  await petCharacter.focus();
  await pet.keyboard.press('Shift+Tab');
  await pet.keyboard.press('Tab');
  await expect(petDock).toBeVisible();
  check(true, 'The dock opens on hover or keyboard focus and the native window shrinks on leave');
  await showPetDock();
  const petPicker = pet.getByRole('button', { name: 'Danh sách công việc', exact: true });
  await expect(pet.locator('.pet-dock')).toHaveClass(/plan-at-risk/);
  await expect(petPicker).toHaveAttribute('aria-description', /Vượt 24 giờ.*Thiếu/);
  await pet.screenshot({
    path: join(output, 'pet-plan-warning.png'),
    animations: 'disabled',
    omitBackground: true,
  });
  await page.screenshot({ path: join(output, 'today-plan-warning.png'), animations: 'disabled' });
  check(true, 'An overbooked plan marks the main window and the pet and can still be saved');
  await page.locator('.focus-menu > .icon-button').click();
  await page.getByRole('menuitem', { name: 'Chỉnh sửa', exact: true }).click();
  await duration.fill('10081');
  await saveChanges.click();
  await expect(editDialog.getByRole('alert')).toHaveText(/Nhập số phút nguyên/);
  await expect(duration).toBeFocused();
  await duration.fill('89');
  await duration.press('ArrowUp');
  await expect(duration).toHaveValue('90');
  await expect(editDialog.getByRole('alert')).toHaveCount(0);
  check(
    await duration.evaluate((input) => {
      const style = getComputedStyle(input);
      return style.outlineStyle === 'none' && style.appearance === 'textfield';
    }),
    'Duration uses one focus border, retains arrow-key editing and validates in Vietnamese',
  );
  await page.screenshot({
    path: join(output, 'task-editor-duration-light.png'),
    animations: 'disabled',
  });
  await saveChanges.click();
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await window.pad.getState()).tasks.find((t) => t.name === 'Lập trình').duration,
      ),
    )
    .toBe(90);
  check(true, 'Current task remains editable from its compact focus-card menu');
  await expect
    .poll(async () => {
      const warningInToday = (await page.locator('.plan-warning').count()) > 0;
      return (await pet.locator('.pet-dock.plan-at-risk').count()) > 0 === warningInToday;
    })
    .toBe(true);
  const repeat = page.getByRole('button', { name: 'Lặp hằng ngày cho Lập trình', exact: true });
  await repeat.and(page.locator('.focus-controls button')).click();
  await expect(repeat).toHaveCount(2);
  await expect(
    page.locator('.daily-list').getByRole('button', { name: 'Lặp hằng ngày cho Lập trình' }),
  ).toHaveAttribute('aria-pressed', 'true');
  check(true, 'Daily repeat is reflected on both main-window controls');
  await page.locator('.add-daily').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên công việc').fill('Việc phát sinh');
  await dialog.getByRole('button', { name: '30 phút', exact: true }).click();
  await dialog.getByRole('button', { name: 'Thêm công việc', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).tasks.length))
    .toBe(3);
  check(true, 'Create a standalone daily task with a custom duration');
  const oneOffHandle = page.getByRole('button', { name: 'Sắp xếp Việc phát sinh' });
  const dailyNames = page.locator('.daily-list .task-name-button');
  async function moveWithKeyboard(key) {
    await oneOffHandle.press('Space');
    const preview = page.locator('.drag-preview-row');
    await expect(preview).toBeVisible();
    // dnd-kit measures the drop targets on the frame after the drag starts.
    await page.evaluate(
      () => new Promise((ready) => requestAnimationFrame(() => requestAnimationFrame(ready))),
    );
    const start = (await preview.boundingBox()).y;
    await page.keyboard.press(key);
    await expect
      .poll(async () => Math.abs((await preview.boundingBox()).y - start))
      .toBeGreaterThan(15);
    await page.keyboard.press('Space');
    await expect(preview).toHaveCount(0);
  }
  await moveWithKeyboard('ArrowUp');
  await expect(dailyNames).toHaveText(['Lập trình', 'Việc phát sinh', 'Học tiếng Anh']);
  await moveWithKeyboard('ArrowDown');
  await expect(dailyNames).toHaveText(['Lập trình', 'Học tiếng Anh', 'Việc phát sinh']);
  check(true, 'Daily tasks can be reordered from their keyboard handles');
  const manualSlider = page.getByRole('slider', {
    name: 'Chỉnh thời gian đã làm của Việc phát sinh',
  });
  await expect(manualSlider).toHaveCSS('box-shadow', 'none');
  const slide = await manualSlider.boundingBox();
  const y = slide.y + slide.height / 2;
  await page.mouse.move(slide.x + 5, y);
  await page.mouse.down();
  await page.mouse.move(slide.x + slide.width * 0.7, y, { steps: 8 });
  await expect(manualSlider).not.toHaveAttribute('aria-valuetext', '00:00:00');
  await expect(page.locator('.drag-preview-row')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).adjustments.length))
    .toBe(0);
  await page.mouse.up();
  const mainUndo = page.getByRole('button', { name: 'Hoàn tác', exact: true });
  await expect(mainUndo).toBeVisible();
  await mainUndo.click();
  await expect(manualSlider).toHaveAttribute('aria-valuetext', '00:00:00');
  check(true, 'Scrubbing previews without sorting the row and saves on release with Undo');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active?.taskId))
    .toBeTruthy();
  await new Promise((resolve) => setTimeout(resolve, 1250));
  let before = await page.evaluate(() => window.pad.getState());
  const coding = before.tasks.find((t) => t.name === 'Lập trình');
  await page.getByRole('button', { name: 'Bắt đầu Học tiếng Anh', exact: true }).click();
  let state = await page.evaluate(() => window.pad.getState());
  check(
    state.active?.taskId !== coding.id &&
      state.tasks.find((t) => t.id === coding.id).elapsed >= 1000,
    'Switch task and preserve accumulated actual time',
  );
  await pet.waitForSelector('.desktop-pet');
  const otterArt = pet.locator('.pet-art');
  const otterSprite = otterArt.locator('.pet-atlas');
  // Starting a task: the otter settles its headphones, then bobs to the music.
  await expect(otterArt).toHaveAttribute('data-pet-motion', 'music', { timeout: 6000 });
  await expect(pet.locator('.pet-notes img')).toHaveCount(2);
  await expect(otterSprite).toHaveCSS('background-image', /otter\/music\.webp/);
  const beat = await otterSprite.getAttribute('data-frame');
  await expect.poll(() => otterSprite.getAttribute('data-frame')).not.toBe(beat);
  await pet.emulateMedia({ reducedMotion: 'reduce' });
  await expect(otterSprite).toHaveCSS('background-image', /otter\/rest\.webp/);
  await pet.emulateMedia({ reducedMotion: 'no-preference' });
  check(true, 'The otter bobs to its music while a task runs and respects reduced motion');
  check(
    await pet.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor === 'rgba(0, 0, 0, 0)',
    ),
    'Pet background is transparent',
  );
  await expect.poll(() => pet.locator('.current-task-name').innerText()).toBe('Học tiếng Anh');
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await showPetDock();
  await pet.getByRole('button', { name: 'Tạm dừng', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active))
    .toBeNull();
  await expect(otterArt).toHaveAttribute('data-pet-motion', 'idle');
  check(true, 'Pet and main window share one timer in real time');
  const collapsedSlider = petDock.getByRole('slider', {
    name: 'Chỉnh thời gian đã làm của Học tiếng Anh',
  });
  await expect(pet.locator('.pet-popup')).toHaveCount(0);
  await expect(collapsedSlider).toBeVisible();
  const petTrack = await collapsedSlider.boundingBox();
  const petTrackY = petTrack.y + petTrack.height / 2;
  await pet.mouse.move(petTrack.x + 5, petTrackY);
  await pet.mouse.down();
  await pet.mouse.move(petTrack.x + petTrack.width * 0.6, petTrackY, { steps: 8 });
  await pet.mouse.up();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).adjustments.length))
    .toBe(1);
  await pet.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).adjustments.length))
    .toBe(0);
  await expect(petPicker).toHaveAttribute('aria-expanded', 'false');
  check(
    true,
    'The collapsed pet can scrub time and undo the adjustment without opening the task list',
  );
  const dockFrame = await petDock.boundingBox();
  await pet.mouse.click(dockFrame.x + 5, dockFrame.y + dockFrame.height / 2);
  await expect(petPicker).toHaveAttribute('aria-expanded', 'true');
  await expect(pet.locator('.pet-popup')).toBeVisible();
  const selectedTime = pet.locator('.pet-quick-list .current').getByRole('button', {
    name: /^Chỉnh thời gian đã làm của Học tiếng Anh,/,
  });
  await selectedTime.click();
  const timeDialog = pet.getByRole('dialog', { name: 'Chỉnh thời gian đã làm' });
  await expect(timeDialog.getByLabel('Học tiếng Anh')).toBeFocused();
  await timeDialog.getByLabel('Học tiếng Anh').fill('0:00:45');
  await pet.screenshot({
    path: join(output, 'pet-time-entry.png'),
    animations: 'disabled',
    omitBackground: true,
  });
  await timeDialog.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(
    page.getByRole('slider', { name: 'Chỉnh thời gian đã làm của Học tiếng Anh' }),
  ).toHaveAttribute('aria-valuetext', '00:00:45');
  await expect(selectedTime).toHaveText(/0:00:45/);
  await expect(collapsedSlider).toHaveAttribute('aria-valuetext', '00:00:45');
  await pet.getByRole('button', { name: 'Đóng thông báo', exact: true }).click();
  const dockClock = await petDock.locator('strong.row-time').boundingBox();
  await pet.mouse.click(dockClock.x + dockClock.width / 2, dockClock.y + dockClock.height / 2);
  await expect(petPicker).toHaveAttribute('aria-expanded', 'false');
  await expect(pet.locator('.pet-popup')).toHaveCount(0);
  await showPetDock();
  await pet.screenshot({
    path: join(output, 'pet-collapsed-slider.png'),
    animations: 'disabled',
    omitBackground: true,
  });
  check(true, 'The dock frame and clock toggle the task list, and exact entry updates both bars');
  const dockIcon = await petDock.locator('.task-icon').boundingBox();
  await pet.mouse.click(dockIcon.x + dockIcon.width / 2, dockIcon.y + dockIcon.height / 2);
  await expect(petPicker).toHaveAttribute('aria-expanded', 'true');
  await expect(pet.locator('.pet-popup')).toBeVisible();
  await pet.getByRole('button', { name: 'Bắt đầu Lập trình', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active?.taskId))
    .toBe(coding.id);
  await expect(petDock.locator('.current-task-name')).toHaveText('Lập trình');
  const petSliderCoding = pet.locator('.pet-quick-list .current').getByRole('slider', {
    name: 'Chỉnh thời gian đã làm của Lập trình',
  });
  await expect(petSliderCoding).toBeVisible();
  check(true, 'Clicking the dock icon opens the list and the selected task keeps its progress');
  await petSliderCoding.press('End');
  await expect(page.getByText('Đạt mục tiêu', { exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active?.taskId))
    .toBe(coding.id);
  await pet.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(page.getByText('Đạt mục tiêu', { exact: true })).toHaveCount(0);
  check(true, 'Pet adjustments update Today, and reaching the goal leaves the timer running');
  await app.evaluate(({ BrowserWindow, screen }) => {
    const petWindow = BrowserWindow.getAllWindows().find((w) =>
      w.webContents.getURL().includes('pet=1'),
    );
    const bounds = petWindow.getBounds();
    const area = screen.getDisplayMatching(bounds).workArea;
    petWindow.setPosition(area.x + area.width - bounds.width - 40, area.y + 20);
  });
  const beforeZoom = await petBounds();
  const sameTopRight = async (reference) => {
    const bounds = await petBounds();
    return (
      Math.abs(bounds.x + bounds.width - reference.x - reference.width) <= 2 &&
      Math.abs(bounds.y - reference.y) <= 2
    );
  };
  await pet.getByRole('button', { name: 'Phóng to pet', exact: true }).click();
  // 330 px × 1.1; Windows may round by a pixel at fractional display scaling.
  await expect.poll(async () => Math.abs((await petBounds()).width - 363) <= 2).toBe(true);
  await expect.poll(() => sameTopRight(beforeZoom)).toBe(true);
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).settings.petScale))
    .toBe(1.1);
  await pet.getByRole('button', { name: 'Thu nhỏ pet', exact: true }).click();
  await expect
    .poll(async () => Math.abs((await petBounds()).width - beforeZoom.width) <= 2)
    .toBe(true);
  await expect.poll(() => sameTopRight(beforeZoom)).toBe(true);
  check(true, 'Pet zooms in and out around its top-right corner');
  await pet.evaluate(async () => {
    await window.pad.petDrag('start');
    await window.pad.petDrag('end');
  });
  const dropped = await petBounds();
  const saved = (await page.evaluate(() => window.pad.getState())).settings;
  check(
    saved.petX === dropped.x && saved.petY !== null,
    'Ending a pet drag saves where the pet was dropped',
  );
  await page.mouse.move(450, 30);
  await page.screenshot({ path: join(output, '02-today-working.png') });
  await pet.screenshot({ path: join(output, '03-desktop-pet.png'), omitBackground: true });
  const flyout = app.windows().find((w) => w.url().includes('flyout=1'));
  if (!flyout) throw new Error('Notification-area flyout was not created');
  await flyout.waitForSelector('.quick-panel');
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows().find((w) =>
      w.webContents.getURL().includes('flyout=1'),
    );
    w.showInactive();
  });
  await expect
    .poll(() => flyout.locator('.current-task-text > span').innerText())
    .toBe('Lập trình');
  await flyout.screenshot({ path: join(output, '03b-tray-flyout.png'), omitBackground: true });
  check(true, 'Notification-area flyout shows the running task and today');
  await flyout.getByRole('button', { name: 'Mở PADTracker', exact: true }).click();
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()
          .find((w) => w.webContents.getURL().includes('flyout=1'))
          .isVisible(),
      ),
    )
    .toBe(false);
  check(true, 'Opening PADTracker from the flyout closes the flyout');
  await closeMain();
  check(
    await app.evaluate(
      ({ BrowserWindow }) =>
        !BrowserWindow.getAllWindows()
          .find((w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()))
          .isVisible(),
    ),
    'Closing main window keeps application and pet running',
  );
  await pet.getByRole('button', { name: 'Mở PADTracker', exact: true }).click();
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()
          .find((w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()))
          .isVisible(),
      ),
    )
    .toBe(true);
  check(true, 'Reopen the main window from the pet');
  await page
    .locator('.focus-controls')
    .getByRole('button', { name: 'Tạm dừng', exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active))
    .toBeNull();
  state = await page.evaluate(() => window.pad.getState());
  check(
    !state.tasks.find((t) => t.id === coding.id).completed &&
      state.tasks.find((t) => t.id === coding.id).elapsed >= 1000,
    'Pausing keeps the task open and its time recorded',
  );
  await pet.getByRole('button', { name: 'Thu gọn', exact: true }).click();
  await leavePet();
  await expect(petDock).toBeHidden();
  await app.evaluate(({ BrowserWindow, screen }) => {
    const window = BrowserWindow.getAllWindows().find((w) =>
      w.webContents.getURL().includes('pet=1'),
    );
    const bounds = window.getBounds();
    const area = screen.getDisplayMatching(bounds).workArea;
    window.setPosition(area.x + area.width - bounds.width - 16, bounds.y);
  });
  const beforeAlarm = await petBounds();
  await page.locator('.focus-menu').getByRole('button', { name: 'Tùy chọn Lập trình' }).click();
  await page.getByRole('menuitem', { name: 'Kết thúc việc', exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await window.pad.getState()).tasks.find((t) => t.name === 'Lập trình').completed,
      ),
    )
    .toBe(true);
  check(true, 'Complete the focused task from the focus card');
  await expect(pet.locator('.pet-sparks img')).toHaveCount(2);
  await expect(pet.locator('.pet-sparks')).toHaveCount(0);
  check(true, 'Completing a task plays a brief pet celebration');
  const audio = page.locator('audio');
  await expect
    .poll(() => audio.evaluate((player) => !player.paused && player.duration > 0))
    .toBe(true);
  await expect(pet.locator('audio')).toHaveCount(0);
  await expect(pet.getByRole('alert')).toHaveAttribute('aria-label', 'Đã hoàn thành · Lập trình');
  await expect(pet.getByRole('alert')).toHaveText('Đã hoàn thành · Lập trình');
  await expect(petDock).toBeHidden();
  await expect(pet.locator('.pet-surface')).toHaveAttribute('data-alarm-side', 'left');
  const alarm = await pet.locator('.pet-alarm').boundingBox();
  const character = await pet.locator('.pet-art').boundingBox();
  const alarmWindow = await petBounds();
  check(
    alarm.width <= 34 &&
      alarm.x + alarm.width <= character.x &&
      alarmWindow.x === beforeAlarm.x &&
      alarmWindow.width === beforeAlarm.width,
    'The alarm is a compact speaker beside the pet, even when the dock is hidden',
  );
  await pet.screenshot({ path: join(output, 'pet-alarm.png'), omitBackground: true });
  await closeMain();
  await expect.poll(() => audio.evaluate((player) => !player.paused)).toBe(true);
  await pet.getByRole('button', { name: 'Tắt chuông' }).click();
  await expect(audio).toHaveCount(0);
  await expect(pet.getByRole('button', { name: 'Tắt chuông' })).toHaveCount(0);
  await expect
    .poll(async () => {
      const bounds = await petBounds();
      return (
        Math.abs(bounds.x - beforeAlarm.x) <= 2 && Math.abs(bounds.width - beforeAlarm.width) <= 2
      );
    })
    .toBe(true);
  await petCharacter.click();
  await pet.getByRole('button', { name: 'Mở PADTracker' }).click();
  check(true, 'One audio source rings in the background and dismissal from the pet silences it');
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Kho công việc', exact: true })
    .click();
  await expect(page.locator('.library-card')).toHaveCount(8);
  await page.mouse.move(450, 30);
  await page.screenshot({ path: join(output, '04-library.png') });
  await page.getByRole('button', { name: 'Tạo công việc', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Tên công việc').fill('Dự án cá nhân');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Thêm công việc', exact: true })
    .click();
  await expect(page.locator('.library-card')).toHaveCount(9);
  check(true, 'Create a reusable library task');
  await page.getByPlaceholder('Tìm công việc…').fill('Dự án');
  await expect(page.locator('.library-card')).toHaveCount(1);
  await page.getByPlaceholder('Tìm công việc…').fill('Không trùng kết quả');
  await expect(page.locator('.library-card')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xóa tìm kiếm' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Xóa tìm kiếm' }).click();
  check(true, 'Library search filters real tasks');
  await page.locator('.toast .icon-button').click();
  const todayCount = () =>
    page.evaluate(async () => {
      const s = await window.pad.getState();
      return s.tasks.filter((t) => t.date === s.today && !t.removed).length;
    });
  const countBefore = await todayCount();
  const meditation = page.locator('.library-card').filter({
    has: page.getByRole('heading', { name: 'Thiền', exact: true }),
  });
  await meditation.getByRole('button', { name: 'Tùy chọn Thiền' }).click();
  await page.getByRole('menuitem', { name: 'Thêm vào hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore + 1);
  await page.locator('.toast').getByRole('button', { name: 'Hoàn tác' }).click();
  await expect.poll(todayCount).toBe(countBefore);
  check(true, 'Adding from a library card can be undone from the notice');
  await meditation.getByRole('heading').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Thêm vào hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore + 1);
  await meditation.getByRole('heading').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Bỏ khỏi hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore);
  check(true, 'Right-click on a library card adds or removes one part');
  const project = page.locator('.library-card').filter({
    has: page.getByRole('heading', { name: 'Dự án cá nhân', exact: true }),
  });
  const projectMenu = project.getByRole('button', { name: 'Tùy chọn Dự án cá nhân' });
  await projectMenu.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Thêm vào hôm nay' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Chỉnh sửa' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(projectMenu).toBeFocused();
  await projectMenu.click();
  await page.getByRole('menuitem', { name: 'Lưu trữ', exact: true }).click();
  await expect(project).toHaveCount(0);
  await page.getByRole('button', { name: 'Đã lưu trữ (1)' }).click();
  await projectMenu.click();
  await page.getByRole('menuitem', { name: 'Khôi phục vào kho' }).click();
  await expect(project).toHaveCount(0);
  await page.getByRole('button', { name: 'Quay lại kho công việc' }).click();
  await expect(project).toBeVisible();
  check(true, 'Library menus support keyboard focus and archive/restore');
  await projectMenu.click();
  await page.getByRole('menuitem', { name: 'Xem thống kê' }).click();
  await expect(page.getByRole('button', { name: 'Lọc thống kê theo công việc' })).toHaveText(
    'Dự án cá nhân',
  );
  if (await page.locator('.toast .icon-button').count())
    await page.locator('.toast .icon-button').click();
  await page.getByRole('navigation').getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await expect(page.locator('.history-task:not(.idle)')).toHaveCount(2);
  await page.locator('.history-task-summary').first().click();
  await expect(page.locator('.session-list')).toBeVisible();
  await page.locator('.history-task-summary').first().click();
  await page.getByRole('button', { name: /Học tiếng Anh/ }).click();
  await expect(page.getByText('Điều chỉnh thủ công', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Tháng trước' }).click();
  await page.getByRole('button', { name: 'Về hôm nay' }).click();
  await page.getByRole('button', { name: 'Tháng trước' }).click();
  await page.locator('.calendar-grid button').last().click();
  await expect(page.getByRole('heading', { name: 'Ngày này chưa có dữ liệu' })).toBeVisible();
  await page.getByRole('button', { name: 'Tháng sau' }).click();
  await page.getByRole('button', { name: 'Về hôm nay' }).click();
  await page.getByRole('button', { name: 'Ngày trước', exact: true }).click();
  await page.getByRole('button', { name: 'Ngày sau', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ngày sau', exact: true })).toBeDisabled();
  await page.mouse.move(450, 30);
  await page.screenshot({ path: join(output, '05-history.png') });
  check(true, 'History displays recorded sessions and completion');
  await page.getByRole('navigation').getByRole('button', { name: 'Thống kê', exact: true }).click();
  const statsFilter = page.getByRole('button', { name: 'Lọc thống kê theo công việc' });
  await statsFilter.click();
  await page.getByRole('option', { name: 'Tất cả công việc' }).click();
  await expect(page.locator('.stats-table tbody tr')).toHaveCount(2);
  await page.screenshot({ path: join(output, '06-statistics.png') });
  check(true, 'Statistics uses actual recorded sessions');
  await statsFilter.click();
  await page.getByRole('option', { name: 'Lập trình', exact: true }).click();
  await expect(statsFilter).toHaveText(/Lập trình/);
  await expect(page.locator('.stats-table tbody tr')).toHaveCount(1);
  await statsFilter.click();
  await page.getByRole('option', { name: 'Tất cả công việc' }).click();
  await expect(page.locator('.stats-table tbody tr')).toHaveCount(2);
  for (const period of ['Tuần', 'Tháng', 'Tất cả', 'Ngày']) {
    await page.getByRole('button', { name: period, exact: true }).click();
    await expect(page.getByRole('button', { name: period, exact: true })).toHaveClass(/active/);
  }
  await page.getByRole('button', { name: 'Khoảng trước' }).click();
  await page.getByRole('button', { name: 'Khoảng sau' }).click();
  check(true, 'Statistics filters by task and switches period');
  await page.getByRole('navigation').getByRole('button', { name: 'Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Tối', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: join(output, '07-settings-dark.png') });
  const nav = page.getByRole('navigation');
  for (const [name, file] of [
    ['Hôm nay', 'today'],
    ['Kho công việc', 'library'],
    ['Lịch sử', 'history'],
    ['Thống kê', 'statistics'],
  ]) {
    await nav.getByRole('button', { name, exact: true }).click();
    await page.screenshot({ path: join(output, `${file}-dark.png`) });
  }
  await nav.getByRole('button', { name: 'Kho công việc', exact: true }).click();
  await page.getByRole('button', { name: 'Tạo công việc', exact: true }).click();
  const clayIcons = page.locator('.emoji-picker .task-glyph');
  await expect(clayIcons).toHaveCount(16);
  await expect
    .poll(() => clayIcons.evaluateAll((icons) => icons.every((img) => img.naturalWidth > 0)))
    .toBe(true);
  const sticker = page.getByRole('button', { name: 'Chọn biểu tượng 🎸', exact: true });
  await sticker.click();
  await expect(sticker).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.editor-name .task-glyph')).toHaveAttribute('src', /guitar\.webp$/);
  await page.getByRole('button', { name: 'Chọn màu #9297c9' }).click();
  await expect(page.getByRole('button', { name: 'Chọn màu #9297c9' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Linh hoạt', exact: true }).click();
  await expect(page.getByLabel('Thời lượng dự kiến')).toHaveValue('0');
  check(true, 'All 16 stickers load and the editor supports sticker, color and duration selection');
  await page.screenshot({ path: join(output, 'task-editor-dark.png'), animations: 'disabled' });
  await page.keyboard.press('Escape');
  await pet.getByRole('button', { name: 'Thu gọn', exact: true }).press('Escape');
  await expect(pet.locator('.pet-popup')).toHaveCount(0);
  await expect(pet.getByRole('button', { name: 'Mở bảng điều khiển pet' })).toBeFocused();
  await expect(pet.locator('html')).toHaveAttribute('data-theme', 'dark');
  await pet.mouse.move(1, 1);
  await pet.screenshot({ path: join(output, 'pet-dark.png'), omitBackground: true });
  await nav.getByRole('button', { name: 'Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Sáng', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const petOptions = page.getByRole('group', { name: 'Chọn thú cưng' });
  const otterOption = petOptions.getByRole('button', { name: 'Rái cá', exact: true });
  const shibaOption = petOptions.getByRole('button', { name: 'Shiba Tròn', exact: true });
  const spitzOption = petOptions.getByRole('button', { name: 'Cún Trắng', exact: true });
  const dachshundOption = petOptions.getByRole('button', { name: 'Lạp Xưởng', exact: true });
  const desktopArt = pet.locator('.pet-art');
  await expect(otterOption).toHaveAttribute('aria-pressed', 'true');
  await shibaOption.click();
  await expect(shibaOption).toHaveAttribute('aria-pressed', 'true');
  await expect(desktopArt).toHaveAttribute('data-pet-kind', 'shiba');
  const sprite = desktopArt.locator('.pet-atlas');
  await expect(sprite).toHaveCSS('background-image', /shiba\/idle\.webp/);
  const initialFrame = await sprite.evaluate((node) => getComputedStyle(node).backgroundPosition);
  await expect
    .poll(() => sprite.evaluate((node) => getComputedStyle(node).backgroundPosition))
    .not.toBe(initialFrame);
  await page.mouse.move(450, 30);
  await leavePet();
  await expect(petDock).toBeHidden();
  await page.screenshot({ path: join(output, 'pet-selection.png') });
  await pet.screenshot({ path: join(output, 'shiba-desktop.png'), omitBackground: true });
  const testTrick = page.getByRole('button', { name: 'Thử động tác', exact: true });
  await testTrick.click();
  const shibaPreview = shibaOption.locator('.pet-art');
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'greet');
  await expect(shibaPreview.locator('.pet-atlas')).toHaveCSS('background-image', /greet\.webp/);
  await testTrick.click();
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'wag');
  await expect(shibaPreview.locator('.pet-atlas')).toHaveCSS('background-image', /wag\.webp/);
  await testTrick.click();
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'stretch');
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'idle');
  await expect(desktopArt).toHaveAttribute('data-pet-motion', /wag|stretch|look|yawn|roll|nap/, {
    timeout: 14500,
  });
  await pet.emulateMedia({ reducedMotion: 'reduce' });
  await expect(sprite).toHaveCSS('background-image', /rest\.webp/);
  await showPetDock();
  await expect(pet.getByRole('button', { name: 'Chơi với pet' })).toBeDisabled();
  await pet.emulateMedia({ reducedMotion: 'no-preference' });
  await testTrick.click();
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'look');
  await testTrick.click();
  await expect(shibaPreview).toHaveAttribute('data-pet-motion', 'yawn');
  // Switching pets mid-gesture: the otter has no yawn and must simply start from idle.
  await otterOption.click();
  await expect(otterOption.locator('.pet-art')).toHaveAttribute('data-pet-motion', 'idle');
  await expect(otterOption.locator('.pet-atlas')).toHaveCSS('background-image', /otter\//);
  check(true, 'Switching pets in the middle of a gesture keeps the new pet on screen');
  await expect(desktopArt).toHaveAttribute('data-pet-kind', 'otter');
  await showPetDock();
  const playWithPet = pet.getByRole('button', { name: 'Chơi với pet' });
  await playWithPet.click();
  await expect(desktopArt).toHaveAttribute('data-pet-motion', 'greet');
  await expect(sprite).toHaveCSS('background-image', /otter\/greet\.webp/);
  await spitzOption.click();
  await expect(spitzOption).toHaveAttribute('aria-pressed', 'true');
  await expect(desktopArt).toHaveAttribute('data-pet-kind', 'spitz');
  await expect(sprite).toHaveCSS('background-image', /spitz\/\w+\.webp/);
  await showPetDock();
  const grab = await petCharacter.boundingBox();
  const grabX = grab.x + grab.width / 2;
  const grabY = grab.y + grab.height / 2;
  await pet.mouse.move(grabX, grabY);
  await pet.mouse.down();
  await pet.mouse.move(grabX + 25, grabY);
  await expect(desktopArt).toHaveAttribute('data-facing', 'right');
  // Keep dragging, as a person does: the pet stops running soon after the pointer rests,
  // which on a slow machine can come before its run cycle has been decoded.
  let dragX = grabX + 25;
  await expect
    .poll(async () => {
      dragX += 1;
      await pet.mouse.move(dragX, grabY);
      return sprite.evaluate((node) => getComputedStyle(node).backgroundImage);
    })
    .toMatch(/spitz\/run\.webp/);
  await pet.mouse.move(grabX - 20, grabY);
  await expect(desktopArt).toHaveAttribute('data-facing', 'left');
  await pet.mouse.up();
  await expect(desktopArt).not.toHaveAttribute('data-pet-motion', 'run');
  await expect(pet.locator('.pet-popup')).toHaveCount(0);
  check(
    true,
    'The new pet runs in either direction while dragged and stops without opening the list',
  );
  await dachshundOption.click();
  await expect(dachshundOption).toHaveAttribute('aria-pressed', 'true');
  await expect(desktopArt).toHaveAttribute('data-pet-kind', 'dachshund');
  await expect(sprite).toHaveCSS('background-image', /dachshund\/idle\.webp/);
  await page.mouse.move(450, 30);
  await leavePet();
  await pet.screenshot({ path: join(output, 'dachshund-desktop.png'), omitBackground: true });
  const spriteTop = await sprite.evaluate((node) => node.getBoundingClientRect().top);
  check(spriteTop >= 8, `The pet window leaves room above the tallest pose (${spriteTop}px)`);
  await expect(petOptions.getByRole('button')).toHaveCount(8);
  for (const [name, kind] of [
    ['Nhím', 'hedgehog'],
    ['Mèo Tam Thể', 'cat'],
    ['Thỏ Tai Cụp', 'rabbit'],
    ['Gấu Trúc Đỏ', 'redpanda'],
  ]) {
    const option = petOptions.getByRole('button', { name, exact: true });
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(desktopArt).toHaveAttribute('data-pet-kind', kind);
    await expect(sprite).toHaveCSS('background-image', new RegExp(`${kind}/idle\\.webp`));
    await pet.screenshot({ path: join(output, `${kind}-desktop.png`), omitBackground: true });
  }
  check(true, 'All eight pets can be chosen and appear on the desktop');
  await spitzOption.click();
  await expect(desktopArt).toHaveAttribute('data-pet-kind', 'spitz');
  check(
    true,
    'Pet selection updates live, gestures play in both windows, and reduced motion holds a still pose',
  );
  await page.screenshot({ path: join(output, '08-settings-light.png') });
  await expect(page.getByRole('button', { name: 'Sao lưu', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Khôi phục', exact: true })).toBeVisible();
  check(true, 'Settings shows backup and restore');
  await expect(page.getByText('Vị trí', { exact: true })).toHaveCount(0);
  const petSlider = page.getByRole('slider', { name: 'Kích thước pet' });
  await expect(petSlider).toBeVisible();
  check(true, 'Pet settings expose size without a position control');
  const collapsedBeforeZoom = await petBounds();
  await petSlider.press('ArrowRight');
  await expect.poll(async () => Math.abs((await petBounds()).width - 363) <= 2).toBe(true);
  await expect.poll(() => sameTopRight(collapsedBeforeZoom)).toBe(true);
  check(true, 'The size slider keeps the top-right corner of the collapsed pet fixed');
  await pet.evaluate(() => window.pad.command({ type: 'settings', settings: { petScale: 1.5 } }));
  await pet.getByRole('button', { name: 'Mở bảng điều khiển pet', exact: true }).click();
  await expect
    .poll(async () => {
      const viewport = await pet.evaluate(() => ({ width: innerWidth, height: innerHeight }));
      const dock = await pet.locator('.pet-dock').boundingBox();
      const open = await pet.getByRole('button', { name: 'Mở PADTracker' }).boundingBox();
      return (
        dock &&
        open &&
        dock.x >= 0 &&
        dock.x + dock.width <= viewport.width &&
        open.y + open.height <= viewport.height
      );
    })
    .toBe(true);
  await pet.getByRole('button', { name: 'Thu gọn bảng điều khiển', exact: true }).click();
  await pet.evaluate(() => window.pad.command({ type: 'settings', settings: { petScale: 1 } }));
  check(true, 'The pet controls and expanded panel fit at 150%');
  check(
    /Tiếng Việt/.test(await page.getByRole('button', { name: 'Ngôn ngữ' }).innerText()),
    'Language setting shows Vietnamese',
  );
  const language = page.getByRole('button', { name: 'Ngôn ngữ' });
  await language.press('ArrowDown');
  await expect(page.getByRole('listbox', { name: 'Ngôn ngữ' })).toBeVisible();
  await language.press('Tab');
  await expect(page.getByRole('listbox', { name: 'Ngôn ngữ' })).toHaveCount(0);
  const autoStart = page.getByRole('switch', {
    name: process.platform === 'win32' ? 'Khởi động cùng Windows' : 'Khởi động khi đăng nhập',
  });
  await autoStart.click();
  await expect(autoStart).toHaveAttribute('aria-checked', 'true');
  await autoStart.click();
  const alwaysOnTop = page.getByRole('switch', { name: 'Luôn nổi lên trên' });
  await alwaysOnTop.click();
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()
          .find((w) => w.webContents.getURL().includes('pet=1'))
          .isAlwaysOnTop(),
      ),
    )
    .toBe(false);
  await alwaysOnTop.click();
  await expect(alwaysOnTop).toHaveAttribute('aria-checked', 'true');
  // Another topmost window can demote the pet on Windows; it must take the top back.
  const petOnTop = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().includes('pet=1'))
        .isAlwaysOnTop(),
    );
  await expect.poll(petOnTop).toBe(true);
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()
      .find((w) => w.webContents.getURL().includes('pet=1'))
      .setAlwaysOnTop(false),
  );
  await expect.poll(petOnTop, { timeout: 3000 }).toBe(true);
  const alarmSound = page.getByRole('switch', { name: 'Âm báo công việc' });
  await alarmSound.click();
  await expect(alarmSound).toHaveAttribute('aria-checked', 'false');
  await alarmSound.click();
  await expect(alarmSound).toHaveAttribute('aria-checked', 'true');
  check(true, 'Settings controls handle keyboard focus and persist startup and pet pinning');
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()
      .find((w) => !/[?&](pet|flyout)=1/.test(w.webContents.getURL()))
      .setSize(1000, 620),
  );
  for (const name of ['Hôm nay', 'Kho công việc', 'Lịch sử', 'Thống kê', 'Cài đặt']) {
    await nav.getByRole('button', { name, exact: true }).click();
    await expect
      .poll(() => page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth + 1))
      .toBe(true);
    if (name === 'Lịch sử') {
      const aligned = await page.locator('.history-task-list').evaluate((list) => {
        const edges = (selector) =>
          [...list.querySelectorAll(selector)].map((cell) => cell.getBoundingClientRect().right);
        return [
          edges('.history-column-headings > :nth-child(2), .history-time.actual'),
          edges('.history-column-headings > :nth-child(3), .history-time.planned'),
        ].every(([first, ...rest]) => rest.length >= 2 && rest.every((edge) => edge === first));
      });
      check(aligned, 'Recorded and planned durations align under their headers at minimum width');
      await page.screenshot({ path: join(output, 'history-minimum-window.png') });
    }
    if (name === 'Kho công việc') {
      await projectMenu.click();
      const menu = page.getByRole('menu');
      await expect(menu).toBeVisible();
      check(
        await menu.evaluate((node) => {
          const bounds = node.getBoundingClientRect();
          return (
            bounds.left >= 0 &&
            bounds.right <= innerWidth &&
            bounds.top >= 0 &&
            bounds.bottom <= innerHeight
          );
        }),
        'A menu on the last row stays inside the minimum window',
      );
      await page.screenshot({
        path: join(output, 'library-menu-minimum-window.png'),
        animations: 'disabled',
      });
      await page.keyboard.press('Escape');
    }
  }
  check(true, 'All five pages fit the minimum supported desktop window');
  check(
    await page.locator('.data-actions').evaluate((group) => {
      const buttons = [...group.querySelectorAll('button')];
      const tops = buttons.map((button) => button.getBoundingClientRect().top);
      return tops.length === 3 && tops.every((top) => top === tops[0]);
    }),
    'Backup, restore and clear data share one row at minimum width',
  );
  await page.screenshot({ path: join(output, '09-minimum-window.png') });
  await showPetDock();
  await pet.getByRole('button', { name: 'Ẩn pet', exact: true }).click();
  await expect(page.getByRole('switch', { name: 'Hiện pet trên màn hình' })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  check(
    await app.evaluate(
      ({ BrowserWindow }) =>
        !BrowserWindow.getAllWindows()
          .find((w) => w.webContents.getURL().includes('pet=1'))
          .isVisible(),
    ),
    'The pet hides from its own × button, and Settings reflects it',
  );
  state = await page.evaluate(() => window.pad.getState());
  const savedTime = state.tasks.reduce((s, t) => s + t.elapsed, 0);
  check(savedTime > 0, 'Recorded time exists before restart');
  await page.getByRole('navigation').getByRole('button', { name: 'Hôm nay', exact: true }).click();
  await page.locator('.focus-menu > .icon-button').hover();
  await page.locator('.focus-menu > .icon-button').click();
  await page.getByRole('menuitem', { name: 'Bỏ khỏi hôm nay', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await window.pad.getState()).tasks.find((t) => t.name === 'Học tiếng Anh').removed,
      ),
    )
    .toBe(true);
  await page.getByRole('navigation').getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await expect(page.locator('.history-task:not(.idle)')).toHaveCount(2);
  check(true, 'Removing the focused task preserves its recorded history');
  await page.getByRole('navigation').getByRole('button', { name: 'Hôm nay', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm Đọc sách vào hôm nay', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm Đọc sách vào hôm nay', exact: true }).click();
  await expect(
    page.locator('.daily-list').getByRole('button', { name: 'Đọc sách', exact: true }),
  ).toHaveCount(2);
  state = await page.evaluate(() => window.pad.getState());
  check(
    state.tasks.filter((t) => t.name === 'Đọc sách' && !t.removed).length === 2,
    'A library task can be added to today several times as separate parts',
  );
  await page.mouse.move(450, 30);
  await page.screenshot({ path: join(output, '10-today-parts.png') });
  await app.close();
  app = null;
  launched = await launch();
  app = launched.instance;
  page = launched.page;
  state = await page.evaluate(() => window.pad.getState());
  check(
    state.tasks.reduce((s, t) => s + t.elapsed, 0) === savedTime &&
      state.active === null &&
      !state.settings.petVisible &&
      state.settings.petKind === 'spitz' &&
      state.library.length === 9,
    'Restart retains tasks, sessions, settings and excludes offline time',
  );
  // Exercise the actual IPC and files using deterministic destinations in place of OS pickers.
  const backup = join(dataDir, 'smoke-backup.sqlite');
  const csv = join(dataDir, 'smoke-history.csv');
  await app.evaluate(
    ({ dialog }, paths) => {
      dialog.showSaveDialog = async (parent, options) => {
        if (!parent) throw new Error('File dialog has no parent window');
        return {
          canceled: false,
          filePath: options.title === 'Xuất lịch sử' ? paths.csv : paths.backup,
        };
      };
      dialog.showOpenDialog = async (parent) => {
        if (!parent) throw new Error('Restore dialog has no parent window');
        return { canceled: false, filePaths: [paths.backup] };
      };
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false });
    },
    { backup, csv },
  );
  const reopenedNav = page.getByRole('navigation');
  await reopenedNav.getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await page.getByRole('button', { name: 'Xuất CSV' }).click();
  await expect(page.getByRole('status')).toHaveText(/Đã xuất lịch sử CSV/);
  check(
    readFileSync(csv, 'utf8').includes('Lập trình') &&
      readFileSync(csv, 'utf8').includes('Điều chỉnh thủ công lúc'),
    'Export writes both sessions and manual adjustments as CSV',
  );
  await reopenedNav.getByRole('button', { name: 'Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Sao lưu' }).click();
  await expect(page.getByRole('status')).toHaveText(/Đã lưu bản sao lưu/);
  check(
    readFileSync(backup).subarray(0, 15).toString() === 'SQLite format 3',
    'Backup produces a real SQLite file',
  );
  await reopenedNav.getByRole('button', { name: 'Kho công việc', exact: true }).click();
  await page.getByRole('button', { name: 'Tùy chọn Dự án cá nhân' }).click();
  await page.getByRole('menuitem', { name: 'Xóa công việc' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.locator('.library-card')).toHaveCount(8);
  await reopenedNav.getByRole('button', { name: 'Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(/Đã khôi phục dữ liệu/);
  check(
    (await page.evaluate(() => window.pad.getState())).library.some(
      (task) => task.name === 'Dự án cá nhân',
    ),
    'Restore brings back the deleted library task',
  );
  const activeId = state.tasks.find((t) => !t.removed && !t.completed).id;
  await page.evaluate((id) => window.pad.command({ type: 'timer.start', id }), activeId);
  await page.getByRole('navigation').getByRole('button', { name: 'Cài đặt', exact: true }).click();
  const clear = page.getByRole('button', { name: 'Xóa dữ liệu', exact: true });
  await clear.click();
  const resetDialog = page.getByRole('dialog', { name: 'Xóa toàn bộ dữ liệu?' });
  await resetDialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(resetDialog).toHaveCount(0);
  state = await page.evaluate(() => window.pad.getState());
  check(
    state.library.length === 9 && state.active?.taskId === activeId,
    'Cancel leaves all data intact',
  );
  await clear.click();
  await page.screenshot({
    path: join(output, 'clear-data-confirmation.png'),
    animations: 'disabled',
  });
  await resetDialog.getByRole('button', { name: 'Xóa toàn bộ', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(/Đã xóa toàn bộ dữ liệu/);
  state = await page.evaluate(() => window.pad.getState());
  check(
    !state.library.length &&
      !state.tasks.length &&
      !state.sessions.length &&
      !state.active &&
      !state.currentTaskId &&
      state.settings.petVisible &&
      state.settings.petKind === 'otter' &&
      state.settings.petX === null,
    'Confirmed reset clears the library, history and running timer and restores settings',
  );
  check(errors.length === 0, `No renderer exceptions (${errors.join('; ')})`);
  const closed = app.waitForEvent('close');
  // The app can exit before Playwright hears back from the click: the close event is the proof.
  await page
    .getByRole('button', { name: 'Thoát hẳn' })
    .click()
    .catch((error) => {
      if (!/has been closed/.test(error.message)) throw error;
    });
  await closed;
  app = null;
  check(true, 'Quit exits all PADTracker windows');
  console.log(`\n${assertions} end-to-end checks passed. Screenshots: ${output}`);
} catch (error) {
  if (app)
    await app
      .windows()
      .find((w) => !/[?&](pet|flyout)=1/.test(w.url()))
      ?.screenshot({ path: join(output, 'failure.png') })
      .catch(() => {});
  console.error(error);
  process.exitCode = 1;
} finally {
  if (app) await app.close();
  try {
    rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    console.log(`Temporary test data: ${dataDir}`);
  }
}
