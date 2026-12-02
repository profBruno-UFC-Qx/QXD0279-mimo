import { HttpError } from '../middlewares/http-error.js';
import { UserRole } from '../models/enums.js';
import type { User } from '../models/user.js';
import { deleteAdminById, findAdminById, findAdminUsers, insertAdminUser } from '../repository/admin.repository.js';
import { hashPassword } from '../shared/password.js';
import { requireUserRole, validateRegistrationInput, type PublicUser } from './auth.service.js';

const superAdminOnly = [UserRole.SUPERADMIN];

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listAdmins(requester: User): Promise<PublicUser[]> {
  requireUserRole(requester, superAdminOnly);
  const admins = await findAdminUsers();
  return admins.map(toPublicUser);
}

function parseAdminId(rawId: unknown): number {
  if (typeof rawId !== 'string' && typeof rawId !== 'number') {
    throw new HttpError(400, 'ID inválido.');
  }
  const str = String(rawId).trim();
  if (!/^[1-9]\d*$/.test(str)) {
    throw new HttpError(400, 'ID inválido.');
  }
  const parsed = Number(str);
  if (!Number.isSafeInteger(parsed) || String(parsed) !== str) {
    throw new HttpError(400, 'ID inválido.');
  }
  return parsed;
}

export async function getAdminDetail(
  requester: User,
  rawId: unknown,
): Promise<PublicUser> {
  requireUserRole(requester, superAdminOnly);
  const adminId = parseAdminId(rawId);

  const admin = await findAdminById(adminId);
  if (!admin) {
    throw new HttpError(404, 'Administrador não encontrado.');
  }
  return toPublicUser(admin);
}

export async function deleteAdmin(requester: User, rawId: unknown): Promise<void> {
  requireUserRole(requester, superAdminOnly);
  const adminId = parseAdminId(rawId);

  const affected = await deleteAdminById(adminId);
  if (affected === 0) {
    throw new HttpError(404, 'Administrador não encontrado.');
  }
}

export async function createAdmin(requester: User, input: unknown): Promise<PublicUser> {
  requireUserRole(requester, superAdminOnly);

  const body =
    typeof input === 'object' && input !== null && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  const data = validateRegistrationInput({
    name: body.name,
    email: body.email,
    password: body.initialPassword,
  });

  const passwordHash = await hashPassword(data.password);
  const saved = await insertAdminUser({
    name: data.name,
    email: data.email,
    passwordHash,
  });

  return toPublicUser(saved);
}
