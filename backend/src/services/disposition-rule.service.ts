import type { DispositionRule } from '../models/disposition-rule.js';
import { DispositionType, UserRole } from '../models/enums.js';
import { HttpError } from '../middlewares/http-error.js';
import { runDispositionEligibilityJob } from './job.service.js';
import {
  DispositionRuleRepository,
  type CreateDispositionRuleData,
  type UpdateDispositionRuleData,
} from '../repository/disposition-rule.repository.js';

function parseRuleId(rawId: string): number {
  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, 'O ID da regra deve ser um inteiro positivo seguro.');
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, 'O ID da regra deve ser um inteiro positivo seguro.');
  }
  return id;
}

function requireObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON.');
  }
  return body as Record<string, unknown>;
}

function rejectUnknownFields(payload: Record<string, unknown>, allowed: string[]): void {
  if (Object.keys(payload).some((field) => !allowed.includes(field))) {
    throw new HttpError(400, 'O corpo contém campos não permitidos.');
  }
}

function parseDays(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new HttpError(400, 'days deve ser um inteiro positivo seguro.');
  }
  return value;
}

function parseDestination(value: unknown): DispositionType {
  if (typeof value !== 'string' || !Object.values(DispositionType).includes(value as DispositionType)) {
    throw new HttpError(400, 'destination deve ser um destino de destinação válido.');
  }
  return value as DispositionType;
}

function parseCreatePayload(body: unknown): CreateDispositionRuleData {
  const payload = requireObject(body);
  rejectUnknownFields(payload, ['days', 'destination']);
  if (!Object.hasOwn(payload, 'days') || !Object.hasOwn(payload, 'destination')) {
    throw new HttpError(400, 'Informe os campos days e destination.');
  }

  return {
    days: parseDays(payload.days),
    destination: parseDestination(payload.destination),
  };
}

function parseUpdatePayload(body: unknown): UpdateDispositionRuleData {
  const payload = requireObject(body);
  rejectUnknownFields(payload, ['days', 'destination', 'active', 'locked']);
  if (Object.keys(payload).length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo para atualização.');
  }

  const data: UpdateDispositionRuleData = {};
  if (Object.hasOwn(payload, 'days')) data.days = parseDays(payload.days);
  if (Object.hasOwn(payload, 'destination')) data.destination = parseDestination(payload.destination);
  if (Object.hasOwn(payload, 'active')) {
    if (typeof payload.active !== 'boolean') throw new HttpError(400, 'active deve ser um booleano.');
    data.active = payload.active;
  }
  if (Object.hasOwn(payload, 'locked')) {
    if (typeof payload.locked !== 'boolean') throw new HttpError(400, 'locked deve ser um booleano.');
    data.locked = payload.locked;
  }

  return data;
}

function parseActiveFilter(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new HttpError(400, 'O filtro active aceita somente true ou false.');
}

export class DispositionRuleService {
  constructor(private readonly repository = new DispositionRuleRepository()) {}

  async list(rawActive: unknown): Promise<DispositionRule[]> {
    return this.repository.list(parseActiveFilter(rawActive));
  }

  async getById(rawId: string): Promise<DispositionRule> {
    const rule = await this.repository.getById(parseRuleId(rawId));
    if (!rule) throw new HttpError(404, 'A regra de destinação não foi encontrada.');
    return rule;
  }

  async create(body: unknown, createdBy: number): Promise<DispositionRule> {
    const result = await this.repository.create(parseCreatePayload(body), createdBy);
    if (result.type === 'duplicate_days') {
      throw new HttpError(409, 'Já existe uma regra de destinação cadastrada com este prazo em dias.');
    }
    if (result.type === 'duplicate_destination') {
      throw new HttpError(409, 'Já existe uma regra de destinação cadastrada para este destino.');
    }
    await runDispositionEligibilityJob();
    return result.rule;
  }

  async update(
    rawId: string,
    body: unknown,
    role: UserRole.ADMIN | UserRole.SUPERADMIN,
  ): Promise<DispositionRule> {
    const id = parseRuleId(rawId);
    const data = parseUpdatePayload(body);
    if (role === UserRole.ADMIN && Object.hasOwn(data, 'locked')) {
      throw new HttpError(403, 'ADMIN não pode alterar o campo locked.');
    }

    const result = await this.repository.update(id, data, role === UserRole.SUPERADMIN);
    if (result.type === 'not_found') throw new HttpError(404, 'A regra de destinação não foi encontrada.');
    if (result.type === 'locked') {
      throw new HttpError(403, 'ADMIN não pode alterar uma regra travada.');
    }
    if (result.type === 'duplicate_days') {
      throw new HttpError(409, 'Já existe uma regra de destinação cadastrada com este prazo em dias.');
    }
    if (result.type === 'duplicate_destination') {
      throw new HttpError(409, 'Já existe uma regra de destinação cadastrada para este destino.');
    }
    if (result.type === 'conflict') {
      throw new HttpError(409, 'A regra foi alterada simultaneamente; atualize e tente novamente.');
    }
    await runDispositionEligibilityJob();
    return result.rule;
  }

  async remove(
    rawId: string,
    role: UserRole.ADMIN | UserRole.SUPERADMIN,
  ): Promise<void> {
    const result = await this.repository.remove(parseRuleId(rawId), role === UserRole.SUPERADMIN);
    if (result === 'not_found') throw new HttpError(404, 'A regra de destinação não foi encontrada.');
    if (result === 'locked') throw new HttpError(403, 'ADMIN não pode excluir uma regra travada.');
    if (result === 'conflict') {
      throw new HttpError(409, 'A regra foi alterada simultaneamente; atualize e tente novamente.');
    }
  }
}
