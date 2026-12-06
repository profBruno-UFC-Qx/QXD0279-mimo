import { validate } from 'class-validator';
import { HttpError } from '../middlewares/http-error.js';
import { Building } from '../models/building.js';
import {
  BuildingRepository,
  type CreateBuildingData,
} from '../repository/building.repository.js';

const buildingFields: (keyof CreateBuildingData)[] = [
  'name',
  'address',
  'pickupPoint',
  'serviceHours',
];

async function validateBuildingData(
  body: unknown,
  partial: boolean,
): Promise<Partial<CreateBuildingData>> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'O corpo da requisição deve ser um objeto JSON.');
  }

  const payload = body as Record<string, unknown>;
  const keys = Object.keys(payload);

  if (partial && keys.length === 0) {
    throw new HttpError(400, 'Informe ao menos um campo para atualização.');
  }

  if (keys.some((key) => !buildingFields.includes(key as keyof CreateBuildingData))) {
    throw new HttpError(400, 'O corpo contém campos não permitidos.');
  }

  if (!partial && buildingFields.some((field) => !Object.hasOwn(payload, field))) {
    throw new HttpError(400, 'Todos os campos do prédio são obrigatórios.');
  }

  const data: Partial<CreateBuildingData> = {};
  for (const field of buildingFields) {
    if (!Object.hasOwn(payload, field)) continue;
    if (typeof payload[field] !== 'string') {
      throw new HttpError(400, 'Todos os campos informados devem ser textos válidos.');
    }
    data[field] = payload[field];
  }

  const building = Object.assign(new Building(), data);
  const validationErrors = await validate(building, { skipMissingProperties: partial });
  if (validationErrors.length > 0) {
    throw new HttpError(400, 'Um ou mais campos possuem tamanho ou formato inválido.');
  }

  return data;
}

function parseBuildingId(rawId: string): number {
  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, 'O ID do prédio deve ser um número inteiro positivo.');
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, 'O ID do prédio deve ser um número inteiro positivo.');
  }

  return id;
}

export class BuildingService {
  constructor(private readonly repository = new BuildingRepository()) {}

  async create(body: unknown): Promise<Building> {
    const data = await validateBuildingData(body, false);
    return this.repository.create(data as CreateBuildingData);
  }

  async getById(rawId: string): Promise<Building> {
    const building = await this.repository.getById(parseBuildingId(rawId));
    if (!building) throw new HttpError(404, 'Não existe prédio cadastrado com esse ID.');
    return building;
  }

  async list(): Promise<Building[]> {
    return this.repository.list();
  }

  async update(rawId: string, body: unknown): Promise<Building> {
    const id = parseBuildingId(rawId);
    const data = await validateBuildingData(body, true);
    const building = await this.repository.update(id, data);
    if (!building) throw new HttpError(404, 'Não existe prédio cadastrado com esse ID.');
    return building;
  }

  async delete(rawId: string): Promise<void> {
    const result = await this.repository.deleteIfUnlinked(parseBuildingId(rawId));
    if (result === 'not_found') {
      throw new HttpError(404, 'Não existe prédio cadastrado com esse ID.');
    }
    if (result === 'linked') {
      throw new HttpError(409, 'Não é possível excluir um prédio com itens ou perdas vinculados.');
    }
  }
}
