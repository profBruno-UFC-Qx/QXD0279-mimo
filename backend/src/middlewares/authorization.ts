import type { Request, Response, NextFunction } from 'express';
import { UserRole } from '../models/enums.js';
import { requireUserRole } from '../services/auth.service.js';

export function authorize(...roles: UserRole[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    requireUserRole(res.locals.user, roles);
    next();
  };
}
