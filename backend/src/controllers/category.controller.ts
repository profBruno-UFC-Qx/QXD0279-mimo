import { Router, type Request, type Response } from 'express';
import type { Category } from '../models/category.js';
import { UserRole } from '../models/enums.js';
import { authenticate } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorization.js';
import { CategoryService } from '../services/category.service.js';
import type { ApiResponse } from '../shared/api-response.js';

const categoryService = new CategoryService();
export const categoryRouter = Router();

categoryRouter.get(
  '/',
  /* #swagger.tags = ['Categories'] */
  /* #swagger.summary = 'Listar categorias para consulta pública' */
  /* #swagger.responses[200] = { description: 'Categorias ordenadas por nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  async (_req: Request, res: Response): Promise<void> => {
    const categories = await categoryService.list();
    const response: ApiResponse<Category[]> = { success: true, data: categories };
    res.json(response);
  },
);

categoryRouter.post(
  '/',
  /* #swagger.tags = ['Categories'] */
  /* #swagger.summary = 'Criar categoria' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { name: 'Acessórios' } } */
  /* #swagger.responses[201] = { description: 'Categoria criada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Já existe uma categoria com esse nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const category = await categoryService.create(req.body);
    const response: ApiResponse<Category> = { success: true, data: category };
    res.status(201).json(response);
  },
);

categoryRouter.patch(
  '/:id',
  /* #swagger.tags = ['Categories'] */
  /* #swagger.summary = 'Renomear categoria' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { name: 'Acessórios' } } */
  /* #swagger.responses[200] = { description: 'Categoria renomeada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID ou payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Categoria não encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Já existe uma categoria com esse nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const category = await categoryService.update(req.params.id, req.body);

    const response: ApiResponse<Category> = { success: true, data: category };
    res.json(response);
  },
);

categoryRouter.delete(
  '/:id',
  /* #swagger.tags = ['Categories'] */
  /* #swagger.summary = 'Excluir categoria' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[204] = { description: 'Categoria excluída sem corpo de resposta' } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Categoria não encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Categoria possui itens ou perdas vinculados', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    await categoryService.delete(req.params.id);
    res.status(204).end();
  },
);
