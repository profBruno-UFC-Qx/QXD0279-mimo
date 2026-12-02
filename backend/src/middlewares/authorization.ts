import type { Request, Response, NextFunction } from 'express';
import { UserRole } from '../models/enums.js';
import { requireUserRole } from '../services/auth.service.js';

function authorizeRoles(roles: UserRole[], forbiddenMessage?: string) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    requireUserRole(res.locals.user, roles, forbiddenMessage);
    next();
  };
}

export function authorize(...roles: UserRole[]) {
  return authorizeRoles(roles);
}

export const authorizeAdmin = authorizeRoles(
  [UserRole.ADMIN, UserRole.SUPERADMIN],
  'Acesso restrito a administradores.',
);
