import { Router, type Request, type Response } from 'express';
import type { Item } from '../models/item.js';
import type { ItemPhoto } from '../models/item-photo.js';
import type { LostReport } from '../models/lost-report.js';
import { UserRole } from '../models/enums.js';
import { authenticate } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorization.js';
import { AdminItemService } from '../services/admin-item.service.js';
import type { ApiResponse } from '../shared/api-response.js';
import type { Paginated } from '../shared/pagination.js';

const adminItemService = new AdminItemService();
export const adminItemRouter = Router();

adminItemRouter.post(
  '/',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Cadastrar item encontrado' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { title: 'Chaves', description: 'Chaves encontradas no saguão', categoryId: 1, buildingId: 1, foundLocation: 'Saguão', foundDate: '2026-10-23', photos: ['https://example.com/photo.jpg'] } } */
  /* #swagger.responses[201] = { description: 'Item cadastrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Categoria ou prédio não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Conflito de integridade ou concorrência', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const createdBy = res.locals.user.id;
    const item = await adminItemService.create(req.body, createdBy);
    const response: ApiResponse<Item> = { success: true, data: item };
    res.status(201).json(response);
  },
);

adminItemRouter.get(
  '/',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Listar itens de todos os status para administração' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['status'] = { in: 'query', type: 'string', enum: ['AVAILABLE', 'ELIGIBLE', 'HANDED_OVER', 'SOLD', 'AUCTIONED', 'DONATED', 'DISCARDED'] } */
  /* #swagger.parameters['categoryId'] = { in: 'query', type: 'integer' } */
  /* #swagger.parameters['buildingId'] = { in: 'query', type: 'integer' } */
  /* #swagger.parameters['search'] = { in: 'query', type: 'string' } */
  /* #swagger.parameters['page'] = { in: 'query', type: 'integer', default: 1 } */
  /* #swagger.parameters['per_page'] = { in: 'query', type: 'integer', default: 20, minimum: 1, maximum: 100 } */
  /* #swagger.responses[200] = { description: 'Itens paginados', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Filtros ou paginação inválidos', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const data = await adminItemService.list(req.query);
    const response: ApiResponse<Paginated<Item>> = { success: true, data };
    res.json(response);
  },
);

adminItemRouter.get(
  '/:id/possible-owners',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Listar perdas compatíveis com um item' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Compatibilidade determinística: mesma categoria, prédio igual quando indicado e lossDate até foundDate. Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[200] = { description: 'Perdas abertas compatíveis', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Item não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const reports = await adminItemService.getPossibleOwners(req.params.id);

    const response: ApiResponse<LostReport[]> = { success: true, data: reports };
    res.json(response);
  },
);

adminItemRouter.get(
  '/:id',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Consultar item no painel administrativo' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[200] = { description: 'Item e fotos', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Item não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const details = await adminItemService.getDetails(req.params.id);

    const response: ApiResponse<{ item: Item; photos: ItemPhoto[] }> = { success: true, data: details };
    res.json(response);
  },
);

adminItemRouter.patch(
  '/:id',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Atualizar item e suas fotos' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { title: 'Chaves', description: 'Descrição', categoryId: 1, buildingId: 1, foundLocation: 'Saguão', foundDate: '2026-10-23', photosToAdd: ['https://example.com/photo.jpg'], photosToRemove: [2] } } */
  /* #swagger.responses[200] = { description: 'Item atualizado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID ou payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Item, referência ou foto não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Item não pode ser atualizado neste estado', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const item = await adminItemService.update(req.params.id, req.body);
    const response: ApiResponse<Item> = { success: true, data: item };
    res.json(response);
  },
);

adminItemRouter.delete(
  '/:id',
  /* #swagger.tags = ['Admin - Items'] */
  /* #swagger.summary = 'Excluir item' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN/SUPERADMIN.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[204] = { description: 'Item excluído sem corpo' } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão administrativa', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Item não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Item já entregue/destinado ou com histórico', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    await adminItemService.remove(req.params.id);
    res.status(204).end();
  },
);
