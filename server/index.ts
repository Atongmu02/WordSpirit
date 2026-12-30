import fs from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { WordSpiritService } from '../src/core/appService';
import { LocalFileCredentialStore } from './credentials';

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const PACKS_DIR = path.resolve(ROOT_DIR, 'packs');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

function readJsonBody(req: IncomingMessage, maxBytes = 8 * 1024 * 1024): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function serveStaticFile(reqPath: string, res: ServerResponse): boolean {
  if (!fs.existsSync(DIST_DIR)) return false;

  const cleanPath = reqPath === '/' ? '/index.html' : reqPath.split('?')[0];
  let filePath = path.resolve(DIST_DIR, `.${cleanPath}`);
  if (!filePath.startsWith(DIST_DIR)) {
    return false;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback to index.html
    filePath = path.join(DIST_DIR, 'index.html');
    if (!fs.existsSync(filePath)) return false;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

async function handleRpcMethod(
  svc: WordSpiritService,
  method: string,
  args: unknown[]
): Promise<unknown> {
  switch (method) {
    case 'getDashboard':
      return svc.getDashboard();
    case 'getSettings':
      return svc.getSettings();
    case 'saveSettings':
      return svc.saveSettings(args[0] as never);
    case 'getScenarioStages':
      return svc.getScenarioStagesWithStatus(String(args[0]));
    case 'getWordsByIds':
      return svc.getWordsByIds(args[0] as string[]);
    case 'getAudioDataUrl':
      return svc.getWordAudioDataUrl(String(args[0]), args[1] as string | undefined);
    case 'startSession':
      return svc.startSession(args[0] as string, args[1] as never, args[2] as never);
    case 'markWordIntroduced':
      svc.markWordIntroduced(String(args[0]), String(args[1]), args[2] as never);
      return null;
    case 'submitAnswer':
      return svc.submitAnswer(args[0] as never);
    case 'finishSession':
      return svc.finishSession(String(args[0]));
    case 'startStageTest':
      return svc.startStageTest(String(args[0]), args[1] as never, Number(args[2]));
    case 'evaluateStageTestAnswer':
      return svc.evaluateStageTestAnswer(
        String(args[0]),
        Number(args[1]),
        String(args[2]),
        Number(args[3])
      );
    case 'completeStageTest':
      return svc.completeStageTest(String(args[0]), args[1] as never);
    case 'flagExample':
      return svc.flagExample(String(args[0]), String(args[1]), String(args[2]));
    case 'testModelConnection':
      return svc.testModelConnection(args[0] as never);
    case 'getCoachSpeechAudio':
      return svc.getCoachSpeechAudio(String(args[0]));
    case 'importPackJson':
      return svc.importContentPackJson(
        String(args[0]),
        path.join(DATA_DIR, 'imported-packs')
      );
    case 'clearAudioCache':
      return svc.clearAudioCache(String(args[0]));
    case 'resetProgress':
      return svc.resetProgress(String(args[0]), args[1] as never);
    case 'getSpiritChatHistory':
      return svc.getSpiritChatHistory();
    case 'sendSpiritChat':
      return svc.sendSpiritChat(args[0] as never);
    case 'clearSpiritChat':
      return svc.clearSpiritChat();
    case 'getProfileTraits':
      return svc.getProfileTraits();
    case 'addProfileTrait':
      return svc.addProfileTrait(String(args[0]));
    case 'deleteProfileTrait':
      return svc.deleteProfileTrait(Number(args[0]));
    case 'getPreparedDeepDiveStatus':
      return svc.getPreparedDeepDiveStatus(String(args[0]), args[1] as never);
    case 'prepareDeepDiveNow':
      return svc.prepareDeepDiveNow(String(args[0]), args[1] as never);
    default:
      throw new Error(`Unknown RPC method: ${method}`);
  }
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const dbFilePath = path.join(DATA_DIR, 'wordspirit.sqlite');
  const credentials = new LocalFileCredentialStore(DATA_DIR);

  const service = await WordSpiritService.create({
    dbFilePath,
    packsRootDir: PACKS_DIR,
    credentials,
  });

  const server = http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/health') {
      sendJson(res, 200, { ok: true, app: 'WordSpirit' });
      return;
    }

    if (req.method === 'POST' && urlPath === '/api/ws') {
      try {
        const body = (await readJsonBody(req)) as { method?: string; args?: unknown[] };
        const method = body.method ?? '';
        const args = Array.isArray(body.args) ? body.args : [];
        const result = await handleRpcMethod(service, method, args);
        sendJson(res, 200, { ok: true, result });
      } catch (err) {
        sendJson(res, 400, {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    if (req.method === 'GET' && serveStaticFile(urlPath, res)) {
      return;
    }

    sendJson(res, 404, {
      ok: false,
      error: 'Not found. In development, visit http://localhost:5173 (or run `npm run build` first).',
    });
  });

  server.listen(PORT, HOST, () => {
    console.log(`[WordSpirit] Server ready at http://${HOST}:${PORT}`);
    console.log(`[WordSpirit] SQLite database: ${dbFilePath}`);
  });

  const shutdown = () => {
    service.close();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[WordSpirit] Failed to start server:', err);
  process.exit(1);
});
