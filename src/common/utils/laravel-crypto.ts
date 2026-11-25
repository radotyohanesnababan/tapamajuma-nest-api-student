import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

interface EncryptedPayload {
  iv: string;
  value: string;
  mac: string;
}

/**
 * Kompatibel dengan Laravel `Crypt::encrypt()` / `Crypt::encryptString()`.
 *
 * Format ciphertext: base64( JSON({ iv, value, mac }) )
 * - iv, value : base64 (value = ciphertext AES-256-CBC)
 * - mac       : hex HMAC-SHA256( iv_b64 + value_b64 ) pakai APP_KEY
 *
 * APP_KEY dari .env Laravel berbentuk: "base64:<44 char>" (32 byte key).
 */
@Injectable()
export class LaravelCryptService {
  private readonly key: Buffer;

  constructor(appKey: string) {
    if (!appKey) throw new Error('APP_KEY is required');
    if (!appKey.startsWith('base64:')) {
      throw new Error('APP_KEY must start with "base64:"');
    }
    this.key = Buffer.from(appKey.slice(7), 'base64');
    if (this.key.length !== 32) {
      throw new Error(
        `APP_KEY must decode to 32 bytes (got ${this.key.length}). ` +
          `Pastikan nilai base64 tidak terpotong.`,
      );
    }
  }

  /** Dekripsi payload Laravel. Auto-strip prefix serialize() jika ada. */
  decrypt(payload: string): string {
    const plain = this.decryptRaw(payload);
    return this.stripPhpSerialization(plain);
  }

  /** Dekripsi tanpa strip serialize — untuk debug. */
  decryptRaw(payload: string): string {
    const json = Buffer.from(payload, 'base64').toString('utf8');
    let data: EncryptedPayload;
    try {
      data = JSON.parse(json);
    } catch {
      throw new Error('Payload bukan JSON Laravel Crypt yang valid');
    }
    if (!data.iv || !data.value || !data.mac) {
      throw new Error('Payload Laravel Crypt tidak lengkap (iv/value/mac)');
    }

    // Verifikasi MAC dulu (timing-safe) — menolak payload tampered / key salah.
    const expectedMac = crypto
      .createHmac('sha256', this.key)
      .update(data.iv + data.value)
      .digest('hex');
    if (!this.timingSafeEqualHex(expectedMac, data.mac)) {
      throw new Error('MAC mismatch — payload tampered atau APP_KEY salah');
    }

    const iv = Buffer.from(data.iv, 'base64');
    const encrypted = Buffer.from(data.value, 'base64');
    if (iv.length !== 16) {
      throw new Error(`IV harus 16 byte (got ${iv.length})`);
    }

    const decipher = crypto.createDecipheriv('aes-256-cbc', this.key, iv);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  /** Enkripsi — untuk round-trip test saja (produksi tetap Laravel yang menulis). */
  encrypt(plain: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plain, 'utf8'),
      cipher.final(),
    ]);

    const ivB64 = iv.toString('base64');
    const valueB64 = encrypted.toString('base64');
    const mac = crypto
      .createHmac('sha256', this.key)
      .update(ivB64 + valueB64)
      .digest('hex');

    return Buffer.from(
      JSON.stringify({ iv: ivB64, value: valueB64, mac }),
      'utf8',
    ).toString('base64');
  }

  /**
   * Laravel `Crypt::encrypt()` (bukan `encryptString`) membungkus plaintext
   * dengan format serialize PHP: `s:N:"...";`. Deteksi & strip kalau ada.
   */
  private stripPhpSerialization(plain: string): string {
    const m = /^s:(\d+):"(.*)";$/s.exec(plain);
    if (m && m[2].length === parseInt(m[1], 10)) {
      return m[2];
    }
    return plain;
  }

  private timingSafeEqualHex(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }
}