import { invoke, isTauri } from '@tauri-apps/api/core';
import { t as tr } from './i18n';

// The native side owns both pickers. The WebView sees a basename, not the path.
export function installDesktopBridge() {
  if (!isTauri()) return;
  window.s1 = {
    isDesktop: true,
    async openSong() {
      const packet = await invoke<ArrayBuffer>('open_song');
      if (!packet.byteLength) return null;
      const size = new DataView(packet).getUint32(0, true);
      const name = new TextDecoder().decode(new Uint8Array(packet, 4, size));
      return { name, data: packet.slice(4 + size) };
    },
    async saveFile({ defaultName, data }) {
      // Raw bytes, not a JSON array of numbers. A suggested name is not a path.
      const name = defaultName.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
      try {
        const saved = await invoke<boolean>('save_export', data, {
          headers: { 'x-songscope-name': encodeURIComponent(name) },
        });
        return saved ? name : null;
      } catch (error) {
        if (error === 'already-exists') throw new Error(tr('文件已存在，请另取文件名。'));
        if (error === 'wrong-extension') throw new Error(tr('请保留导出文件的扩展名。'));
        throw new Error(tr('无法保存文件，请检查目标文件夹权限。'));
      }
    },
    openCredit: url => invoke<void>('open_credit', { url }),
  };
}
