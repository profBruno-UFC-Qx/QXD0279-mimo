import type { Request, Response, NextFunction } from 'express';
import { HttpError } from './http-error.js';
import { authenticateUser } from '../services/auth.service.js';

export interface AuthenticatedIdentity {
  userId: number;
}

const BEARER_AUTH_REGEX = /^[Bb][Ee][Aa][Rr][Ee][Rr] ([^\s]+)$/;

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  // 1. Inspeciona req.rawHeaders para verificar duplicidade física do cabeçalho Authorization
  let authCount = 0;
  let rawHeaderValue: string | undefined;

  if (Array.isArray(req.rawHeaders) && req.rawHeaders.length > 0) {
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      if (req.rawHeaders[i]?.toLowerCase() === 'authorization') {
        authCount++;
        rawHeaderValue = req.rawHeaders[i + 1];
      }
    }
  } else {
    const header = req.header('Authorization');
    if (header) {
      authCount = 1;
      rawHeaderValue = header;
    }
  }

  if (authCount === 0 || !rawHeaderValue) {
    throw new HttpError(401, 'Credencial de autenticação não fornecida.');
  }

  if (authCount > 1) {
    throw new HttpError(401, 'Múltiplos cabeçalhos de autorização não permitidos.');
  }

  // 2. Validação sintática canônica: "Bearer" (case-insensitive) + exatamente 1 espaço + token
  const match = BEARER_AUTH_REGEX.exec(rawHeaderValue);
  if (!match) {
    throw new HttpError(401, 'Formato de cabeçalho Authorization inválido.');
  }

  const user = await authenticateUser(match[1]);
  res.locals.user = user;
  res.locals.auth = {
    userId: user.id,
  } satisfies AuthenticatedIdentity;

  next();
}
