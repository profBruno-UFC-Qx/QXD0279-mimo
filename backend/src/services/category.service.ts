import { validate } from 'class-validator';
import { HttpError } from '../middlewares/http-error.js';
import { Category } from '../models/category.js';
import { CategoryRepository } from '../repository/category.repository.js';

async function validateCategoryBody(body: unknown): Promise<string> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON com o campo name.');
  }

  const payload = body as Record<string, unknown>;
  const keys = Object.keys(payload);
  if (keys.length !== 1 || keys[0] !== 'name' || !Object.hasOwn(payload, 'name')) {
    throw new HttpError(400, 'Informe somente o campo name.');
  }

  if (typeof payload.name !== 'string') {
    throw new HttpError(400, 'O nome da categoria deve ser um texto.');
  }

  const name = payload.name.trim();
  const validationErrors = await validate(Object.assign(new Category(), { name }));
  if (validationErrors.length > 0) {
    throw new HttpError(400, 'O nome da categoria deve ter entre 2 e 100 caracteres.');
  }

  return name;
}

function parseCategoryId(rawId: string): number {
  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, 'O ID da categoria deve ser um número inteiro positivo.');
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, 'O ID da categoria deve ser um número inteiro positivo.');
  }

  return id;
}

export class CategoryService {
  constructor(private readonly repository = new CategoryRepository()) {}

  async list(): Promise<Category[]> {
    return this.repository.list();
  }

  async create(body: unknown): Promise<Category> {
    return this.repository.create(await validateCategoryBody(body));
  }

  async update(rawId: string, body: unknown): Promise<Category> {
    const id = parseCategoryId(rawId);
    const category = await this.repository.update(id, await validateCategoryBody(body));
    if (!category) throw new HttpError(404, 'Não existe categoria cadastrada com esse ID.');
    return category;
  }

  async delete(rawId: string): Promise<void> {
    const result = await this.repository.deleteIfUnlinked(parseCategoryId(rawId));
    if (result === 'not_found') {
      throw new HttpError(404, 'Não existe categoria cadastrada com esse ID.');
    }
    if (result === 'linked') {
      throw new HttpError(409, 'Não é possível excluir uma categoria com itens ou perdas vinculados.');
    }
  }
}
