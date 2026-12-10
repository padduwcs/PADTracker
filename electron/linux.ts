import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Quotes one argument of an Exec key, as the Desktop Entry Specification asks. */
export function execArgument(value: string) {
  if (!/[\s"'\\`$<>|&;()*?#~=%]/.test(value)) return value;
  return `"${value.replace(/["`$\\]/g, '\\$&').replace(/%/g, '%%')}"`;
}

/**
 * The XDG autostart entry that opens PADTracker in the tray when the user logs in. A key file
 * unescapes backslashes before the Exec quoting is read, so they are doubled once more.
 */
export function autostartEntry(command: string[]) {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=PADTracker',
    'Comment=Personal Activity & Duration Tracker',
    `Exec=${command.map(execArgument).join(' ').replace(/\\/g, '\\\\')}`,
    'Terminal=false',
    'X-GNOME-Autostart-enabled=true',
    '',
  ].join('\n');
}

export function autostartPath(env: NodeJS.ProcessEnv = process.env) {
  const config = env.XDG_CONFIG_HOME?.startsWith('/')
    ? env.XDG_CONFIG_HOME
    : join(homedir(), '.config');
  return join(config, 'autostart', 'padtracker.desktop');
}

/**
 * Electron's login items do nothing on Linux: write or remove the autostart entry instead.
 * The file is only rewritten when its content changes.
 */
export function setAutostart(enabled: boolean, command: string[], path = autostartPath()) {
  if (!enabled) {
    rmSync(path, { force: true });
    return;
  }
  const entry = autostartEntry(command);
  if (existsSync(path) && readFileSync(path, 'utf8') === entry) return;
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, entry);
}
