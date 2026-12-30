import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CredentialStore } from '../src/core/appService';

/**
 * Local encrypted credential store for the self-hosted Web server.
 * Stores the user's API key encrypted with AES-256-GCM inside `data/` (gitignored),
 * and also respects `OPENAI_API_KEY` / `WORDSPIRIT_API_KEY` environment variables.
 */
export class LocalFileCredentialStore implements CredentialStore {
  private keyPath: string;
  private encPath: string;

  constructor(private dataDir: string) {
    this.keyPath = path.join(dataDir, '.secret.key');
    this.encPath = path.join(dataDir, 'credentials.enc');
  }

  private getOrCreateMasterKey(): Buffer {
    fs.mkdirSync(this.dataDir, { recursive: true });
    if (fs.existsSync(this.keyPath)) {
      const existing = Buffer.from(fs.readFileSync(this.keyPath, 'utf-8').trim(), 'hex');
      if (existing.length === 32) return existing;
    }
    const key = crypto.randomBytes(32);
    fs.writeFileSync(this.keyPath, key.toString('hex'), { encoding: 'utf-8', mode: 0o600 });
    return key;
  }

  getApiKey(): string | null {
    const envKey = process.env.WORDSPIRIT_API_KEY || process.env.OPENAI_API_KEY;
    if (fs.existsSync(this.encPath)) {
      try {
        const key = this.getOrCreateMasterKey();
        const payload = JSON.parse(fs.readFileSync(this.encPath, 'utf-8')) as {
          iv: string;
          tag: string;
          data: string;
        };
        const decipher = crypto.createDecipheriv(
          'aes-256-gcm',
          key,
          Buffer.from(payload.iv, 'hex')
        );
        decipher.setAuthTag(Buffer.from(payload.tag, 'hex'));
        const decrypted = Buffer.concat([
          decipher.update(Buffer.from(payload.data, 'hex')),
          decipher.final(),
        ]);
        const text = decrypted.toString('utf-8').trim();
        if (text) return text;
      } catch {
        // Fall through to env variable
      }
    }
    return envKey?.trim() || null;
  }

  setApiKey(apiKey: string): void {
    const key = this.getOrCreateMasterKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(apiKey, 'utf-8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    fs.writeFileSync(
      this.encPath,
      JSON.stringify({
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        data: encrypted.toString('hex'),
      }),
      { encoding: 'utf-8', mode: 0o600 }
    );
  }

  clearApiKey(): void {
    if (fs.existsSync(this.encPath)) {
      fs.rmSync(this.encPath, { force: true });
    }
  }
}
