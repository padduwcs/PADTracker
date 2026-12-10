import { contextBridge, ipcRenderer } from 'electron';
import type { Bridge, PetAlarmSide, Snapshot } from '../shared/model';
const bridge: Bridge = {
  platform: process.platform,
  getState: () => ipcRenderer.invoke('state:get'),
  command: (command) => ipcRenderer.invoke('command', command),
  onState: (callback) => {
    const listener = (_: unknown, state: Snapshot) => callback(state);
    ipcRenderer.on('state:changed', listener);
    return () => ipcRenderer.removeListener('state:changed', listener);
  },
  window: (action) => ipcRenderer.invoke('window', action),
  backup: () => ipcRenderer.invoke('backup'),
  restore: () => ipcRenderer.invoke('restore'),
  clearData: () => ipcRenderer.invoke('clear-data'),
  exportCsv: () => ipcRenderer.invoke('export:csv'),
  petResize: (mode) => ipcRenderer.invoke('pet:resize', mode),
  onPetAlarmSide: (callback) => {
    const listener = (_: unknown, side: PetAlarmSide) => callback(side);
    ipcRenderer.on('pet:alarm-side', listener);
    return () => ipcRenderer.removeListener('pet:alarm-side', listener);
  },
  petDrag: (phase) => ipcRenderer.invoke('pet:drag', phase),
};
contextBridge.exposeInMainWorld('pad', bridge);
