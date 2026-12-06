import { validate } from 'class-validator';
import { ItemStatus } from '../models/enums.js';
import { Item } from '../models/item.js';
import type { LostReport } from '../models/lost-report.js';
import { HttpError } from '../middlewares/http-error.js';
import { paginate, type Paginated } from '../shared/pagination.js';
import {
  AdminItemRepository,
  type AdminItemFilters,
  type CreateAdminItemData,
  type UpdateAdminItemData,
} from '../repository/admin-item.repository.js';
import type { ItemPhoto } from '../models/item-photo.js';

function parsePathId(rawId: string): number {
  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, 'O ID do item deve ser um número inteiro positivo.');
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, 'O ID do item deve ser um número inteiro positivo.');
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

function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new HttpError(400, `O campo ${field} deve ser texto.`);
  return value.trim();
}

function requirePositiveId(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    throw new HttpError(400, `O campo ${field} deve ser um inteiro positivo seguro.`);
  }
  return value;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDate(value: unknown, field: string): Date {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, `O campo ${field} deve usar o formato YYYY-MM-DD.`);
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new HttpError(400, `O campo ${field} deve conter uma data válida.`);
  }
  if (value > getTodayIsoDate()) {
    throw new HttpError(400, `O campo ${field} não pode ser uma data futura.`);
  }
  return date;
}

async function validateItemFields(data: Partial<Item>): Promise<void> {
  const errors = await validate(Object.assign(new Item(), data), { skipMissingProperties: true });
  if (errors.length > 0) {
    throw new HttpError(400, 'Um ou mais campos do item são inválidos.');
  }
}

function parsePhotoUrls(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) throw new HttpError(400, `O campo ${field} deve ser uma lista de URLs.`);

  const urls: string[] = [];
  for (const entry of value) {
    const url = requireText(entry, field);
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new HttpError(400, `O campo ${field} contém uma URL inválida.`);
    }
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      /\s/.test(url) ||
      url.length > 500
    ) {
      throw new HttpError(400, `O campo ${field} aceita somente URLs HTTP/HTTPS de até 500 caracteres.`);
    }

    urls.push(url);
  }
  return urls;
}

function parseOptionalText(payload: Record<string, unknown>, field: 'description' | 'foundLocation'):
  string | null {
  if (!Object.hasOwn(payload, field) || payload[field] === null) return null;
  return requireText(payload[field], field);
}

async function parseCreatePayload(body: unknown): Promise<CreateAdminItemData> {
  const payload = requireObject(body);
  const allowed = ['title', 'description', 'categoryId', 'buildingId', 'foundLocation', 'foundDate', 'photos'];
  rejectUnknownFields(payload, allowed);
  for (const field of ['title', 'categoryId', 'buildingId', 'foundDate', 'photos']) {
    if (!Object.hasOwn(payload, field)) throw new HttpError(400, `O campo ${field} é obrigatório.`);
  }

  const data: CreateAdminItemData = {
    title: requireText(payload.title, 'title'),
    description: parseOptionalText(payload, 'description'),
    categoryId: requirePositiveId(payload.categoryId, 'categoryId'),
    buildingId: requirePositiveId(payload.buildingId, 'buildingId'),
    foundLocation: parseOptionalText(payload, 'foundLocation'),
    foundDate: parseDate(payload.foundDate, 'foundDate'),
    photos: parsePhotoUrls(payload.photos, 'photos'),
  };
  await validateItemFields({
    title: data.title,
    description: data.description,
    foundLocation: data.foundLocation,
  });
  return data;
}

async function parseUpdatePayload(body: unknown): Promise<UpdateAdminItemData> {
  const payload = requireObject(body);
  const allowed = [
    'title', 'description', 'categoryId', 'buildingId', 'foundLocation', 'foundDate',
    'photosToAdd', 'photosToRemove',
  ];
  rejectUnknownFields(payload, allowed);
  if (Object.keys(payload).length === 0) throw new HttpError(400, 'Informe ao menos um campo para atualização.');

  const data: UpdateAdminItemData = {};
  if (Object.hasOwn(payload, 'title')) data.title = requireText(payload.title, 'title');
  if (Object.hasOwn(payload, 'description')) {
    data.description = payload.description === null ? null : requireText(payload.description, 'description');
  }
  if (Object.hasOwn(payload, 'categoryId')) data.categoryId = requirePositiveId(payload.categoryId, 'categoryId');
  if (Object.hasOwn(payload, 'buildingId')) data.buildingId = requirePositiveId(payload.buildingId, 'buildingId');
  if (Object.hasOwn(payload, 'foundLocation')) {
    data.foundLocation = payload.foundLocation === null ? null : requireText(payload.foundLocation, 'foundLocation');
  }
  if (Object.hasOwn(payload, 'foundDate')) data.foundDate = parseDate(payload.foundDate, 'foundDate');
  if (Object.hasOwn(payload, 'photosToAdd')) {
    data.photosToAdd = parsePhotoUrls(payload.photosToAdd, 'photosToAdd');
  }
  if (Object.hasOwn(payload, 'photosToRemove')) {
    if (!Array.isArray(payload.photosToRemove)) {
      throw new HttpError(400, 'O campo photosToRemove deve ser uma lista de IDs.');
    }
    data.photosToRemove = payload.photosToRemove.map((id) => requirePositiveId(id, 'photosToRemove'));
    if (new Set(data.photosToRemove).size !== data.photosToRemove.length) {
      throw new HttpError(400, 'photosToRemove não pode conter IDs duplicados.');
    }
  }

  await validateItemFields({
    title: data.title,
    description: data.description,
    foundLocation: data.foundLocation,
  });
  return data;
}

function parseListQuery(query: Record<string, unknown>): {
  filters: AdminItemFilters;
  page: number;
  perPage: number;
} {
  const allowed = ['status', 'categoryId', 'buildingId', 'search', 'page', 'per_page'];
  rejectUnknownFields(query, allowed);

  const filters: AdminItemFilters = {};
  if (query.status !== undefined) {
    if (typeof query.status !== 'string' || !Object.values(ItemStatus).includes(query.status as ItemStatus)) {
      throw new HttpError(400, 'O filtro status é inválido.');
    }
    filters.status = query.status as ItemStatus;
  }
  for (const field of ['categoryId', 'buildingId'] as const) {
    if (query[field] !== undefined) {
      if (typeof query[field] !== 'string' || !/^\d+$/.test(query[field])) {
        throw new HttpError(400, `O filtro ${field} deve ser um inteiro positivo.`);
      }
      filters[field] = requirePositiveId(Number(query[field]), field);
    }
  }
  if (query.search !== undefined) {
    if (typeof query.search !== 'string' || query.search.length > 2000) {
      throw new HttpError(400, 'O filtro search deve ser texto com até 2000 caracteres.');
    }
    filters.search = query.search.trim();
  }

  const parsePage = (value: unknown, field: string, fallback: number): number => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
      throw new HttpError(400, `O parâmetro ${field} deve ser um inteiro positivo.`);
    }
    return requirePositiveId(Number(value), field);
  };

  const page = parsePage(query.page, 'page', 1);
  const perPage = parsePage(query.per_page, 'per_page', 20);
  if (perPage > 100) throw new HttpError(400, 'O parâmetro per_page deve ser no máximo 100.');
  return { filters, page, perPage };
}

export class AdminItemService {
  constructor(private readonly repository = new AdminItemRepository()) {}

  async create(body: unknown, createdBy: number): Promise<Item> {
    const data = await parseCreatePayload(body);
    const item = await this.repository.create(data, createdBy);
    if (!item) throw new HttpError(404, 'A categoria ou o prédio informado não foi encontrado.');
    return item;
  }

  async list(query: Record<string, unknown>): Promise<Paginated<Item>> {
    const { filters, page, perPage } = parseListQuery(query);
    const [items, total] = await this.repository.list(filters, page, perPage);
    return paginate(items, total, { page, per_page: perPage });
  }

  async getDetails(rawId: string): Promise<{ item: Item; photos: ItemPhoto[] }> {
    const details = await this.repository.getDetails(parsePathId(rawId));
    if (!details) throw new HttpError(404, 'O item não foi encontrado.');
    return details;
  }

  async getPossibleOwners(rawId: string): Promise<LostReport[]> {
    const reports = await this.repository.getPossibleOwners(parsePathId(rawId));
    if (!reports) throw new HttpError(404, 'O item não foi encontrado.');
    return reports;
  }

  async update(rawId: string, body: unknown): Promise<Item> {
    const id = parsePathId(rawId);
    const data = await parseUpdatePayload(body);
    const result = await this.repository.update(id, data);
    if (result === 'not_found') throw new HttpError(404, 'O item não foi encontrado.');
    if (result === 'not_editable') {
      throw new HttpError(409, 'Itens entregues ou destinados não podem ser atualizados.');
    }
    if (result === 'reference_not_found') {
      throw new HttpError(404, 'A categoria ou o prédio informado não foi encontrado.');
    }
    if (result === 'photo_not_found') {
      throw new HttpError(404, 'Uma ou mais fotos não pertencem a este item.');
    }
    return result;
  }

  async remove(rawId: string): Promise<void> {
    const result = await this.repository.delete(parsePathId(rawId));
    if (result === 'not_found') throw new HttpError(404, 'O item não foi encontrado.');
    if (result !== 'deleted') {
      throw new HttpError(409, 'Itens entregues, destinados ou com histórico não podem ser excluídos.');
    }
  }
}
