/// <reference types="vite/client" />
export {};

declare global {
  interface Window {
    s1?: {
      openSong: () => Promise<{ name: string; data: ArrayBuffer } | null>;
      saveFile: (payload: { defaultName: string; data: Uint8Array }) => Promise<string | null>;
      openCredit: (url: string) => Promise<void>;
      isDesktop: boolean;
    };
  }
}
