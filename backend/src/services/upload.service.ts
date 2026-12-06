import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../middlewares/http-error.js';

const DEFAULT_PUBLIC_BASE_URL = 'http://localhost:3000';

const uploadsDir = fileURLToPath(new URL('../../data/uploads/', import.meta.url));
const mediaFilenamePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

interface ImageFormat {
  mime: string;
  extension: string;
  matches: (buffer: Buffer) => boolean;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const imageFormats: ImageFormat[] = [
  {
    mime: 'image/jpeg',
    extension: 'jpg',
    matches: (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  },
  {
    mime: 'image/png',
    extension: 'png',
    matches: (buffer) => buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE),
  },
  {
    mime: 'image/webp',
    extension: 'webp',
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

function resolvePublicBaseUrl(): string {
  const configured = process.env.PUBLIC_BASE_URL?.trim();
  if (!configured) return DEFAULT_PUBLIC_BASE_URL;

  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error();
  } catch {
    throw new HttpError(500, 'Configuração interna de URL pública inválida.');
  }

  return configured.replace(/\/+$/, '');
}

export async function savePhotos(
  files: { buffer: Buffer; mimetype: string }[] | undefined,
): Promise<string[]> {
  if (!Array.isArray(files) || files.length === 0) {
    throw new HttpError(400, 'Envie ao menos uma imagem no campo photos.');
  }

  const publicBaseUrl = resolvePublicBaseUrl();

  const validated = files.map((file) => {
    const format = imageFormats.find(
      (candidate) => candidate.mime === file.mimetype && candidate.matches(file.buffer),
    );
    if (!format) {
      throw new HttpError(400, 'As imagens devem ser JPEG, PNG ou WebP válidos.');
    }
    return { buffer: file.buffer, filename: `${randomUUID()}.${format.extension}` };
  });

  await fs.mkdir(uploadsDir, { recursive: true });

  const written: string[] = [];
  try {
    for (const photo of validated) {
      const target = path.join(uploadsDir, photo.filename);
      await fs.writeFile(target, photo.buffer, { flag: 'wx' });
      written.push(target);
    }
  } catch {
    await Promise.all(written.map((file) => fs.unlink(file).catch(() => undefined)));
    throw new HttpError(500, 'Não foi possível salvar as imagens.');
  }

  return validated.map(
    (photo) => `${publicBaseUrl}/api/v1/media/${photo.filename}`,
  );
}

export async function getMediaFilePath(filename: string): Promise<string> {
  if (!mediaFilenamePattern.test(filename)) {
    throw new HttpError(404, 'Imagem não encontrada.');
  }

  const filePath = path.join(uploadsDir, filename);
  try {
    await fs.access(filePath);
  } catch {
    throw new HttpError(404, 'Imagem não encontrada.');
  }

  return filePath;
}
