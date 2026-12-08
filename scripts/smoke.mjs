import { _electron as electron, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const dataDir = mkdtempSync(join(tmpdir(), 'padtracker-e2e-'));
const output = resolve('test-results');
mkdirSync(output, { recursive: true });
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
    args: process.env.PAD_TEST_EXECUTABLE ? [] : [resolve('.')],
    env,
    timeout: 30000,
  });
  instance.on('window', (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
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
try {
  let launched = await launch();
  app = launched.instance;
  let page = launched.page;
  await page.screenshot({ path: join(output, '01-today-empty.png') });
  check(
    await page.getByRole('heading', { name: 'Hôm nay', exact: true }).isVisible(),
    'Today renders in a sandboxed Electron window',
  );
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
  await page.getByRole('dialog').locator('#duration-input').fill('90');
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await window.pad.getState()).tasks.find((t) => t.name === 'Lập trình').duration,
      ),
    )
    .toBe(90);
  check(true, 'Current task remains editable from its compact focus-card menu');
  await page.locator('.add-daily').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên công việc').fill('Việc phát sinh');
  await dialog.getByRole('button', { name: '30 phút', exact: true }).click();
  await dialog.getByRole('button', { name: 'Thêm công việc', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).tasks.length))
    .toBe(3);
  check(true, 'Create a standalone daily task with a custom duration');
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
  const pet = app.windows().find((w) => w.url().includes('pet=1'));
  if (!pet) throw new Error('Pet did not open');
  await pet.waitForSelector('.desktop-pet');
  check(
    await pet.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor === 'rgba(0, 0, 0, 0)',
    ),
    'Pet background is transparent',
  );
  await expect
    .poll(() => pet.locator('.current-task-text > span').innerText())
    .toBe('Học tiếng Anh');
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await pet.getByRole('button', { name: 'Tạm dừng', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active))
    .toBeNull();
  check(true, 'Pet and main window share one timer in real time');
  await pet.getByRole('button', { name: 'Mở bảng điều khiển pet', exact: true }).click();
  await pet.getByRole('button', { name: 'Bắt đầu Lập trình', exact: true }).click();
  await expect
    .poll(() => page.evaluate(async () => (await window.pad.getState()).active?.taskId))
    .toBe(coding.id);
  check(true, 'Switch back from the expanded pet panel');
  const petBounds = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().includes('pet=1'))
        .getBounds(),
    );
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
  await page.locator('.toast .icon-button').click();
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
  await page.getByRole('button', { name: 'Đóng vào khay hệ thống', exact: true }).click();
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
  await page
    .locator('.focus-controls')
    .getByRole('button', { name: 'Hoàn thành Lập trình', exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          (await window.pad.getState()).tasks.find((t) => t.name === 'Lập trình').completed,
      ),
    )
    .toBe(true);
  check(true, 'Complete the focused task from the focus card');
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
  await page.getByRole('button', { name: 'Xóa tìm kiếm' }).click();
  check(true, 'Library search filters real tasks');
  await page.locator('.toast .icon-button').click();
  const todayCount = () =>
    page.evaluate(async () => {
      const s = await window.pad.getState();
      return s.tasks.filter((t) => t.date === s.today && !t.removed).length;
    });
  const countBefore = await todayCount();
  await page.getByRole('button', { name: 'Thêm Thiền vào hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore + 1);
  await page.locator('.toast').getByRole('button', { name: 'Hoàn tác' }).click();
  await expect.poll(todayCount).toBe(countBefore);
  check(true, 'Adding from a library card can be undone from the notice');
  await page.getByRole('button', { name: 'Thêm Thiền vào hôm nay' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Thêm vào hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore + 1);
  await page.getByRole('button', { name: 'Thêm Thiền vào hôm nay' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Bỏ khỏi hôm nay' }).click();
  await expect.poll(todayCount).toBe(countBefore);
  check(true, 'Right-click on a library card adds or removes one part');
  if (await page.locator('.toast .icon-button').count())
    await page.locator('.toast .icon-button').click();
  await page.getByRole('navigation').getByRole('button', { name: 'Lịch sử', exact: true }).click();
  await expect(page.locator('.history-task:not(.idle)')).toHaveCount(2);
  await page.locator('.history-task-summary').first().click();
  await expect(page.locator('.session-list')).toBeVisible();
  await page.locator('.history-task-summary').first().click();
  await page.mouse.move(450, 30);
  await page.screenshot({ path: join(output, '05-history.png') });
  check(true, 'History displays recorded sessions and completion');
  await page.getByRole('navigation').getByRole('button', { name: 'Thống kê', exact: true }).click();
  await expect(page.locator('.stats-table tbody tr')).toHaveCount(2);
  await page.screenshot({ path: join(output, '06-statistics.png') });
  check(true, 'Statistics uses actual recorded sessions');
  const statsFilter = page.getByRole('button', { name: 'Lọc thống kê theo công việc' });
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
  await expect(page.locator('.emoji-picker .task-glyph')).toHaveCount(8);
  await page.screenshot({ path: join(output, 'task-editor-dark.png'), animations: 'disabled' });
  await page.keyboard.press('Escape');
  await pet.getByRole('button', { name: 'Thu gọn bảng điều khiển', exact: true }).click();
  await expect(pet.locator('.pet-popup')).toHaveCount(0);
  await expect(pet.locator('html')).toHaveAttribute('data-theme', 'dark');
  await pet.mouse.move(1, 1);
  await pet.screenshot({ path: join(output, 'pet-dark.png'), omitBackground: true });
  await nav.getByRole('button', { name: 'Cài đặt', exact: true }).click();
  await page.getByRole('button', { name: 'Sáng', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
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
      state.library.length === 9,
    'Restart retains tasks, sessions, settings and excludes offline time',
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
      state.settings.petX === null,
    'Confirmed reset clears the library, history and running timer and restores settings',
  );
  check(errors.length === 0, `No renderer exceptions (${errors.join('; ')})`);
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
