import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { autostartEntry, autostartPath, execArgument, setAutostart } from '../electron/linux';

describe('Linux autostart', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'padtracker-autostart-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('quotes Exec arguments as the desktop entry specification asks', () => {
    expect(execArgument('/opt/PADTracker/padtracker')).toBe('/opt/PADTracker/padtracker');
    expect(execArgument('--background')).toBe('--background');
    expect(execArgument('--ozone-platform=x11')).toBe('--ozone-platform=x11');
    expect(execArgument('/home/an/Tải về/PADTracker.AppImage')).toBe(
      '"/home/an/Tải về/PADTracker.AppImage"',
    );
    expect(execArgument('/tmp/a "b" $c `d` \\e 100%')).toBe(
      '"/tmp/a \\"b\\" \\$c \\`d\\` \\\\e 100%%"',
    );
  });

  it('starts PADTracker in the tray', () => {
    const entry = autostartEntry(['/opt/PADTracker/padtracker', '--background']);
    expect(entry).toContain('[Desktop Entry]\nType=Application\nName=PADTracker\n');
    expect(entry).toContain('\nExec=/opt/PADTracker/padtracker --background\n');
    expect(autostartEntry(['/tmp/a"b\\c'])).toContain('\nExec="/tmp/a\\\\"b\\\\\\\\c"\n');
  });

  it('follows XDG_CONFIG_HOME when it is an absolute path', () => {
    expect(autostartPath({ XDG_CONFIG_HOME: '/srv/config' })).toBe(
      join('/srv/config', 'autostart', 'padtracker.desktop'),
    );
    expect(autostartPath({ XDG_CONFIG_HOME: 'relative' })).toBe(
      join(homedir(), '.config', 'autostart', 'padtracker.desktop'),
    );
  });

  it('writes the entry when enabled and removes it when disabled', () => {
    const path = join(dir, 'autostart', 'padtracker.desktop');
    setAutostart(true, ['/opt/PADTracker/padtracker', '--background'], path);
    expect(readFileSync(path, 'utf8')).toBe(
      autostartEntry(['/opt/PADTracker/padtracker', '--background']),
    );
    setAutostart(true, ['/opt/PADTracker/padtracker', '--background'], path);
    setAutostart(false, [], path);
    expect(existsSync(path)).toBe(false);
    setAutostart(false, [], path);
  });
});
