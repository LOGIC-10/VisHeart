import crypto from 'crypto';
import { logger } from '../utils/logger';

export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private keyLength = 32; // 256 bits
  private ivLength = 16; // 128 bits
  private tagLength = 16; // 128 bits
  private saltLength = 64; // 512 bits

  private deriveKey(password: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(password, salt, 100000, this.keyLength, 'sha256');
  }

  encrypt(buffer: Buffer, userId: string): { 
    encrypted: Buffer; 
    salt: string; 
    iv: string; 
    tag: string; 
  } {
    try {
      const salt = crypto.randomBytes(this.saltLength);
      const iv = crypto.randomBytes(this.ivLength);
      const key = this.deriveKey(userId + process.env.ENCRYPTION_SECRET, salt);

      const cipher = crypto.createCipheriv(this.algorithm, key, iv);
      
      const encrypted = Buffer.concat([
        cipher.update(buffer),
        cipher.final()
      ]);

      const tag = cipher.getAuthTag();

      return {
        encrypted,
        salt: salt.toString('base64'),
        iv: iv.toString('base64'),
        tag: tag.toString('base64')
      };
    } catch (error) {
      logger.error('Encryption failed:', error);
      throw new Error('Failed to encrypt file');
    }
  }

  decrypt(
    encryptedBuffer: Buffer, 
    userId: string, 
    salt: string, 
    iv: string, 
    tag: string
  ): Buffer {
    try {
      const saltBuffer = Buffer.from(salt, 'base64');
      const ivBuffer = Buffer.from(iv, 'base64');
      const tagBuffer = Buffer.from(tag, 'base64');
      
      const key = this.deriveKey(userId + process.env.ENCRYPTION_SECRET, saltBuffer);
      
      const decipher = crypto.createDecipheriv(this.algorithm, key, ivBuffer);
      decipher.setAuthTag(tagBuffer);

      const decrypted = Buffer.concat([
        decipher.update(encryptedBuffer),
        decipher.final()
      ]);

      return decrypted;
    } catch (error) {
      logger.error('Decryption failed:', error);
      throw new Error('Failed to decrypt file');
    }
  }
}