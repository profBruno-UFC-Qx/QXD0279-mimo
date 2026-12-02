import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import { authenticate } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorization.js';
import { HttpError } from '../middlewares/http-error.js';
import { UserRole } from '../models/enums.js';
import { getMediaFilePath, savePhotos } from '../services/upload.service.js';
import type { ApiResponse } from '../shared/api-response.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 5;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
});

function uploadFiles(req: Request, res: Response, next: NextFunction): void {
  upload.array('photos', MAX_FILES)(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(new HttpError(413, 'Cada imagem deve ter no máximo 5 MB.'));
      return;
    }
    if (error instanceof multer.MulterError) {
      next(new HttpError(400, 'Envie no máximo 5 imagens no campo photos.'));
      return;
    }
    next(error);
  });
}

export const uploadRouter = Router();

uploadRouter.post(
  '/',
  /* #swagger.tags = ['Uploads'] */
  /* #swagger.summary = 'Enviar fotos de itens encontrados' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Recebe até 5 imagens JPEG, PNG ou WebP de até 5 MB no campo multipart photos. Requer ADMIN/SUPERADMIN.' */
  /* #swagger.responses[201] = { description: 'URLs públicas das imagens salvas', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Arquivos ausentes, inválidos ou em quantidade acima do limite', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[413] = { description: 'Imagem acima de 5 MB', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  uploadFiles,
  async (req: Request, res: Response): Promise<void> => {
    const urls = await savePhotos(req.files as Express.Multer.File[] | undefined);
    const response: ApiResponse<{ urls: string[] }> = { success: true, data: { urls } };
    res.status(201).json(response);
  },
);

export const mediaRouter = Router();

mediaRouter.get('/:filename', async (req: Request<{ filename: string }>, res: Response): Promise<void> => {
  const filePath = await getMediaFilePath(req.params.filename);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.type(path.extname(filePath));
  res.sendFile(filePath);
});
