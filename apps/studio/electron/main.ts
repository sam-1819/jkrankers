import { app, BrowserWindow, ipcMain, dialog } from "electron";
import path from "path";
import OBSWebSocket from "obs-websocket-js";

const obs = new OBSWebSocket();
let mainWindow: BrowserWindow | null = null;
let doubtOverlayWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    backgroundColor: "#15121C",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// OBS WebSocket v5 IPC
ipcMain.handle("obs:connect", async (_e, url: string, password?: string) => {
  await obs.connect(url, password);
  return { connected: true };
});

ipcMain.handle("obs:set-stream", async (_e, action: "start" | "stop") => {
  if (action === "start") await obs.call("StartStream");
  else await obs.call("StopStream");
  return { ok: true };
});

ipcMain.handle("obs:set-record", async (_e, action: "start" | "stop") => {
  if (action === "start") await obs.call("StartRecord");
  else await obs.call("StopRecord");
  return { ok: true };
});

ipcMain.handle("obs:configure-stream", async (_e, ingestUrl: string, streamKey: string) => {
  await obs.call("SetStreamServiceSettings", {
    streamServiceType: "rtmp_custom",
    streamServiceSettings: {
      server: ingestUrl,
      key: streamKey,
    },
  });
  return { ok: true };
});

// MAXHUB Note3 Always-On-Top Doubt Display Overlay (Windows OPS compatible)
ipcMain.handle("maxhub:display-doubt", async (_e, payload: { studentName: string; slideNumber: number; question: string }) => {
  if (doubtOverlayWindow && !doubtOverlayWindow.isDestroyed()) {
    doubtOverlayWindow.close();
  }
  doubtOverlayWindow = new BrowserWindow({
    width: 560,
    height: 220,
    alwaysOnTop: true,
    frame: true,
    backgroundColor: "#211C2B",
    title: "JK Rankers — Doubt on MAXHUB Note3",
  });
  const html = `
    <html><body style="margin:0;padding:20px;background:#211C2B;color:#fff;font-family:Inter,sans-serif;">
      <div style="color:#B5EB00;font-size:12px;font-weight:700;">SLIDE #${payload.slideNumber} • ${payload.studentName}</div>
      <div style="margin-top:10px;font-size:18px;line-height:1.4;">${payload.question}</div>
    </body></html>
  `;
  doubtOverlayWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  return { displayed: true };
});

ipcMain.handle("studio:pick-presentation", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: "Presentations", extensions: ["pdf", "ppt", "pptx"] }],
  });
  return result.canceled ? null : result.filePaths[0];
});
