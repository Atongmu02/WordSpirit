import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { ContentPack, ContentPackManifest } from './types';
import type { WordSpiritDB } from './db';

export function computeStagesChecksum(pack: ContentPack): string {
  return crypto.createHash('sha256').update(JSON.stringify(pack.stages), 'utf-8').digest('hex');
}

export function validateContentPack(pack: ContentPack): { valid: boolean; error?: string } {
  if (!pack || !pack.manifest || !Array.isArray(pack.stages)) {
    return { valid: false, error: '内容包格式无效：缺少 manifest 或 stages。' };
  }
  if (!pack.manifest.packId || !pack.manifest.scenarioId || !pack.manifest.version) {
    return { valid: false, error: '内容包清单缺少必要元数据（packId / scenarioId / version）。' };
  }
  if (pack.stages.length === 0) {
    return { valid: false, error: '内容包至少需要包含一个阶段。' };
  }
  const actualChecksum = computeStagesChecksum(pack);
  if (pack.manifest.checksum && pack.manifest.checksum !== actualChecksum) {
    return {
      valid: false,
      error: `内容包校验和不一致（期望 ${pack.manifest.checksum.slice(0, 12)}，实际 ${actualChecksum.slice(0, 12)}）。`,
    };
  }
  for (const stage of pack.stages) {
    if (!Array.isArray(stage.words) || stage.words.length === 0) {
      return { valid: false, error: `阶段 ${stage.stageId} 缺少词条。` };
    }
    for (const w of stage.words) {
      if (!w.wordId || !w.word || !w.meaningShort) {
        return { valid: false, error: `词条缺少稳定 wordId 或释义。` };
      }
    }
  }
  return { valid: true };
}

export function computeDirAudioSize(packDir: string): { available: boolean; sizeBytes: number } {
  const audioDir = path.join(packDir, 'audio');
  if (!fs.existsSync(audioDir)) {
    return { available: false, sizeBytes: 0 };
  }
  let sizeBytes = 0;
  let count = 0;
  for (const file of fs.readdirSync(audioDir)) {
    if (file.endsWith('.wav') || file.endsWith('.mp3') || file.endsWith('.ogg')) {
      sizeBytes += fs.statSync(path.join(audioDir, file)).size;
      count += 1;
    }
  }
  return { available: count > 0, sizeBytes };
}

export function importPackObject(
  db: WordSpiritDB,
  pack: ContentPack,
  packDir: string
): ContentPackManifest {
  const check = validateContentPack(pack);
  if (!check.valid) {
    throw new Error(check.error ?? '内容包校验失败');
  }

  const audioStats = computeDirAudioSize(packDir);
  pack.manifest.audioAvailable = audioStats.available;
  pack.manifest.audioSizeBytes = audioStats.sizeBytes;
  if (!pack.manifest.checksum) {
    pack.manifest.checksum = computeStagesChecksum(pack);
  }

  db.upsertContentPack(pack, packDir);
  return pack.manifest;
}

export function importPackFromFile(
  db: WordSpiritDB,
  packJsonPath: string
): ContentPackManifest {
  const raw = fs.readFileSync(packJsonPath, 'utf-8');
  const pack = JSON.parse(raw) as ContentPack;
  return importPackObject(db, pack, path.dirname(packJsonPath));
}

export function loadBundledPacks(db: WordSpiritDB, packsRootDir: string): ContentPackManifest[] {
  if (!fs.existsSync(packsRootDir)) return [];
  const imported: ContentPackManifest[] = [];
  for (const entry of fs.readdirSync(packsRootDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const packDir = path.join(packsRootDir, entry.name);
    const packJson = path.join(packDir, 'pack.json');
    const manifestJson = path.join(packDir, 'manifest.json');
    if (fs.existsSync(packJson)) {
      const existing = db.getContentPackRecord(entry.name);
      // Fast path: check tiny manifest.json checksum first to avoid re-parsing multi-MB pack.json on startup
      let diskChecksum: string | null = null;
      if (fs.existsSync(manifestJson)) {
        try {
          const m = JSON.parse(fs.readFileSync(manifestJson, 'utf-8')) as ContentPackManifest;
          diskChecksum = m.checksum || null;
        } catch {
          diskChecksum = null;
        }
      }

      if (existing && diskChecksum && existing.manifest.checksum === diskChecksum) {
        const audioStats = computeDirAudioSize(packDir);
        if (
          audioStats.available !== existing.manifest.audioAvailable ||
          audioStats.sizeBytes !== existing.manifest.audioSizeBytes
        ) {
          db.updatePackAudioStatus(entry.name, audioStats.available, audioStats.sizeBytes);
        }
        imported.push({ ...existing.manifest, ...audioStats });
      } else {
        imported.push(importPackFromFile(db, packJson));
      }
    }
  }
  return imported;
}

export function clearPackAudioCache(
  db: WordSpiritDB,
  scenarioId: string
): { freedBytes: number } {
  const rec = db.getContentPackRecord(scenarioId);
  if (!rec) return { freedBytes: 0 };
  const audioDir = path.join(rec.packDir, 'audio');
  let freedBytes = 0;
  if (fs.existsSync(audioDir)) {
    for (const file of fs.readdirSync(audioDir)) {
      if (file.endsWith('.wav') || file.endsWith('.mp3') || file.endsWith('.ogg')) {
        const full = path.join(audioDir, file);
        freedBytes += fs.statSync(full).size;
        fs.rmSync(full, { force: true });
      }
    }
  }
  db.updatePackAudioStatus(scenarioId, false, 0);
  return { freedBytes };
}
