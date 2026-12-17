// Pastel Studio Pro, served for the Figma capture: its backend and its window in the browser, from the
// checkout beside this repository (../pastel-studio-pro), on a workspace of its own. Nothing in that
// checkout is written and the workspace people use (backend/.data there, or the installed app's) is
// never opened: the database, the thumbnails and the logs of this run go to a folder in the temp
// directory, with the checkout's own sample pictures (backend/sample_media) copied in as the media.
//
//   node tools/figma-capture/studio-pro-serve.mjs            (stays up until stopped: Ctrl+C)
//   node tools/figma-capture/capture.mjs --screens=tools/figma-capture/screens-studio-pro.mjs
//
// --workspace=<folder>   another folder for the workspace (default: <temp>/pastel-studio-figma)
// --pro=<folder>         another checkout of Pastel Studio Pro
//
// The backend is on 127.0.0.1:8010 and the window on http://localhost:5193, not the ports the app
// itself uses (8000, 5173), so it can run beside the app. Vite is started from here with the same
// settings as the checkout's vite.config.ts but without reading it: reading it would write a
// temporary file there.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const opt = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };
const PRO = path.resolve(opt('pro') || path.join(ROOT, '..', 'pastel-studio-pro'));
const WORKSPACE = path.resolve(opt('workspace') || path.join(os.tmpdir(), 'pastel-studio-figma'));
const BACKEND_PORT = 8010;
const PORT = 5193;

// The media: the sample pictures, in a folder with two folders inside, so a folder page has both
const media = path.join(WORKSPACE, 'Pictures');
const samples = path.join(PRO, 'backend', 'sample_media');
const put = (folder, names) => {
  fs.mkdirSync(folder, { recursive: true });
  for (const name of names) if (!fs.existsSync(path.join(folder, name))) fs.copyFileSync(path.join(samples, name), path.join(folder, name));
};
put(media, fs.readdirSync(samples));
put(path.join(media, 'Landscapes'), ['mountain_sunset_4k.jpg', 'ultrawide_panorama.jpg', 'classic_landscape.webp']);
put(path.join(media, 'Portraits'), ['editorial_portrait.jpg', 'neon_cyber_vertical.png']);

let stopping = false;
const backend = spawn('python', ['backend/run.py'], {
  cwd: PRO,
  windowsHide: true,
  stdio: ['ignore', fs.openSync(path.join(WORKSPACE, 'backend-console.log'), 'a'), fs.openSync(path.join(WORKSPACE, 'backend-console.log'), 'a')],
  env: {
    ...process.env,
    PYTHONDONTWRITEBYTECODE: '1',
    PASTEL_PORT: String(BACKEND_PORT),
    PASTEL_BASE_DIR: WORKSPACE,
    PASTEL_DATA_DIR: path.join(WORKSPACE, '.data'),
    PASTEL_CACHE_DIR: path.join(WORKSPACE, '.cache'),
    PASTEL_THUMBNAILS_DIR: path.join(WORKSPACE, '.cache', 'thumbnails'),
    PASTEL_DB_PATH: path.join(WORKSPACE, '.data', 'media_workspace.db'),
  },
});
backend.on('exit', (code) => { if (!stopping) { console.error(`The backend stopped (${code}); see ${path.join(WORKSPACE, 'backend-console.log')}`); process.exit(1); } });

const { createServer } = await import(pathToFileURL(path.join(PRO, 'node_modules/vite/dist/node/index.js')).href);
const react = (await import(pathToFileURL(path.join(PRO, 'node_modules/@vitejs/plugin-react/dist/index.js')).href)).default;
const vite = await createServer({
  root: PRO,
  configFile: false,
  cacheDir: path.join(WORKSPACE, '.vite'),
  plugins: [react()],
  resolve: { alias: { '@': path.join(PRO, 'src') }, dedupe: ['react', 'react-dom'] },
  server: {
    port: PORT,
    strictPort: true,
    open: false,
    fs: { allow: [PRO, ROOT] },
    watch: { ignored: ['**/backend/**', '**/src-tauri/**'] },
    proxy: { '/api': { target: `http://127.0.0.1:${BACKEND_PORT}`, changeOrigin: true, secure: false } },
  },
  clearScreen: false,
  logLevel: 'error',
});
await vite.listen();
console.log(`Pastel Studio Pro: http://localhost:${PORT} (backend 127.0.0.1:${BACKEND_PORT}, workspace ${WORKSPACE})`);
console.log(`Media: ${media}`);

const stop = async () => {
  if (stopping) return;
  stopping = true;
  await vite.close().catch(() => {});
  backend.kill();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
