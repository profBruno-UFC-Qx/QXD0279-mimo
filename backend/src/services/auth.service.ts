import { isEmail } from 'class-validator';
import { HttpError } from '../middlewares/http-error.js';
import type { UserRole } from '../models/enums.js';
import type { User } from '../models/user.js';
import { buildUser, findUserById, findUserWithPasswordByEmail, insertUser } from '../repository/user.repository.js';
import { hashPassword, verifyPassword } from '../shared/password.js';
import { generateToken, verifyToken, type TokenPayload } from '../shared/token.js';

export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'phone' | 'role' | 'createdAt' | 'updatedAt'>;

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export interface ValidatedRegistrationData {
  name: string;
  email: string;
  password: string;
  phone: string | null;
}

export interface ValidatedLoginData {
  email: string;
  password: string;
}

const EMAIL_MAX_LENGTH = 180;
const PASSWORD_MAX_BYTES = 1024;
const PHONE_REGEX = /^\+?[0-9()\s-]{8,20}$/;
const MIN_JWT_SECRET_BYTES = 32;

// Hash fictício estático válido para proteção de temporização contra enumeração de usuários
const DUMMY_HASH = 'scrypt:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000';

export async function authenticateUser(token: string): Promise<User> {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < MIN_JWT_SECRET_BYTES) {
    throw new HttpError(500, 'Configuração interna de autenticação inválida.');
  }

  let payload: TokenPayload;
  try {
    payload = verifyToken(token, secret);
  } catch {
    throw new HttpError(401, 'Token de autenticação inválido ou expirado.');
  }

  const user = await findUserById(Number(payload.sub));
  if (!user) throw new HttpError(401, 'Usuário não encontrado ou inativo.');
  return user;
}

export function requireUserRole(
  user: User | undefined,
  roles: UserRole[],
  forbiddenMessage = 'Acesso negado.',
): void {
  if (!user) throw new HttpError(401, 'Não autenticado.');
  if (roles.length > 0 && !roles.includes(user.role)) throw new HttpError(403, forbiddenMessage);
}

export function validateRegistrationInput(input: unknown): ValidatedRegistrationData {
  const body = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const { name, email, password, phone } = body;

  if (typeof name !== 'string' || name.length < 3 || name.length > 150) {
    throw new HttpError(400, 'Dados inválidos: name deve ter entre 3 e 150 caracteres.');
  }

  if (typeof email !== 'string') {
    throw new HttpError(400, 'E-mail inválido.');
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > EMAIL_MAX_LENGTH || !isEmail(normalizedEmail)) {
    throw new HttpError(400, 'E-mail inválido.');
  }

  if (typeof password !== 'string') {
    throw new HttpError(400, 'A senha é obrigatória.');
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes === 0 || passwordBytes > PASSWORD_MAX_BYTES) {
    throw new HttpError(400, 'A senha deve ter entre 1 e 1024 bytes UTF-8.');
  }

  let normalizedPhone: string | null = null;
  if (phone !== undefined && phone !== null) {
    if (typeof phone !== 'string' || !PHONE_REGEX.test(phone)) {
      throw new HttpError(400, 'Telefone inválido.');
    }
    normalizedPhone = phone;
  }

  return {
    name,
    email: normalizedEmail,
    password,
    phone: normalizedPhone,
  };
}

export function validateLoginInput(input: unknown): ValidatedLoginData {
  const body = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const { email, password } = body;

  if (typeof email !== 'string') {
    throw new HttpError(400, 'E-mail inválido.');
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > EMAIL_MAX_LENGTH || !isEmail(normalizedEmail)) {
    throw new HttpError(400, 'E-mail inválido.');
  }

  if (typeof password !== 'string') {
    throw new HttpError(400, 'A senha é obrigatória.');
  }
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes === 0 || passwordBytes > PASSWORD_MAX_BYTES) {
    throw new HttpError(400, 'A senha deve ter entre 1 e 1024 bytes UTF-8.');
  }

  return {
    email: normalizedEmail,
    password,
  };
}

export async function registerUser(
  input: unknown,
  hashFn: (password: string) => Promise<string> = hashPassword,
): Promise<PublicUser> {
  const data = validateRegistrationInput(input);

  const passwordHash = await hashFn(data.password);

  const user = buildUser({
    name: data.name,
    email: data.email,
    passwordHash,
    phone: data.phone,
  });

  const saved = await insertUser(user);

  return {
    id: saved.id,
    name: saved.name,
    email: saved.email,
    phone: saved.phone,
    role: saved.role,
    createdAt: saved.createdAt,
    updatedAt: saved.updatedAt,
  };
}

export async function loginUser(input: unknown): Promise<LoginResult> {
  const data = validateLoginInput(input);

  const user = await findUserWithPasswordByEmail(data.email);

  // Proteção contra enumeração: executa verificação de senha mesmo se o usuário não existir
  const hashToVerify = user?.passwordHash ?? DUMMY_HASH;
  const passwordMatches = await verifyPassword(data.password, hashToVerify);

  if (!user || !passwordMatches) {
    throw new HttpError(401, 'Credenciais inválidas.');
  }

  const token = generateToken({ sub: String(user.id) });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
}
