import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("jkrStudio", {
  obsConnect: (url: string, password?: string) => ipcRenderer.invoke("obs:connect", url, password),
  obsSetStream: (action: "start" | "stop") => ipcRenderer.invoke("obs:set-stream", action),
  obsSetRecord: (action: "start" | "stop") => ipcRenderer.invoke("obs:set-record", action),
  obsConfigureStream: (ingestUrl: string, streamKey: string) =>
    ipcRenderer.invoke("obs:configure-stream", ingestUrl, streamKey),
  displayDoubtOnMaxhub: (payload: { studentName: string; slideNumber: number; question: string }) =>
    ipcRenderer.invoke("maxhub:display-doubt", payload),
  pickPresentation: () => ipcRenderer.invoke("studio:pick-presentation"),
});
