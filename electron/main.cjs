const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, BrowserWindow, protocol, net } = require("electron");

const isDev = process.env.NODE_ENV === "development";

// O Chromium recusa carregar <script type="module"> via file://, protocolo
// que o Electron usaria por padrão para abrir o build de produção — os módulos
// ES sempre disparam uma checagem de CORS que file:// não suporta, deixando a
// janela em branco sem nenhum erro visível ao usuário. Servimos o build via um
// protocolo customizado (com CORS habilitado) para que os assets carreguem
// normalmente, como fariam num servidor http comum.
protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#f7f4ef",
    title: "FN Texturas | Sistema de Gestão",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setMenuBarVisibility(false);

  if (isDev) {
    win.loadURL("http://localhost:8080");
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadURL("app://bundle/index.html");
  }
}

app.whenReady().then(() => {
  if (!isDev) {
    const distPath = path.join(__dirname, "..", "dist");
    protocol.handle("app", (request) => {
      const requestUrl = new URL(request.url);
      let pathname = decodeURIComponent(requestUrl.pathname);
      if (pathname === "" || pathname === "/") pathname = "/index.html";
      const filePath = path.join(distPath, pathname);
      return net.fetch(pathToFileURL(filePath).toString());
    });
  }

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
