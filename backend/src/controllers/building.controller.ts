import { Router, type Request, type Response } from 'express';
import type { Building } from '../models/building.js';
import { UserRole } from '../models/enums.js';
import { authenticate } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorization.js';
import { BuildingService } from '../services/building.service.js';
import type { ApiResponse } from '../shared/api-response.js';

const buildingService = new BuildingService();
export const buildingRouter = Router();

buildingRouter.get(
  '/',
  /* #swagger.tags = ['Buildings'] */
  /* #swagger.summary = 'Listar prédios para consulta pública' */
  /* #swagger.responses[200] = { description: 'Prédios ordenados por nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  async (_req: Request, res: Response): Promise<void> => {
    const buildings = await buildingService.list();
    const response: ApiResponse<Building[]> = { success: true, data: buildings };
    res.json(response);
  },
);

buildingRouter.post(
  '/',
  /* #swagger.tags = ['Buildings'] */
  /* #swagger.summary = 'Criar prédio' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['body'] = {
    in: 'body',
    required: true,
    schema: {
      name: 'Campus Central',
      address: 'Rua Exemplo, 123',
      pickupPoint: 'Recepção principal',
      serviceHours: 'Segunda a sexta, das 9h às 17h'
    }
  } */
  /* #swagger.responses[201] = { description: 'Prédio criado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Já existe um prédio com esse nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const building = await buildingService.create(req.body);
    const response: ApiResponse<Building> = { success: true, data: building };
    res.status(201).json(response);
  },
);

buildingRouter.get(
  '/:id',
  /* #swagger.tags = ['Buildings'] */
  /* #swagger.summary = 'Consultar prédio por ID' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[200] = { description: 'Prédio encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID inválido' } */
  /* #swagger.responses[404] = { description: 'Prédio não encontrado' } */
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const building = await buildingService.getById(req.params.id);

    res.json({ success: true, data: building });
  },
);

buildingRouter.patch(
  '/:id',
  /* #swagger.tags = ['Buildings'] */
  /* #swagger.summary = 'Atualizar prédio' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { name: 'Campus Central', address: 'Rua Exemplo, 123', pickupPoint: 'Recepção principal', serviceHours: 'Segunda a sexta, das 9h às 17h' } } */
  /* #swagger.responses[200] = { description: 'Prédio atualizado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID ou payload inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Prédio não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Já existe um prédio com esse nome', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const building = await buildingService.update(req.params.id, req.body);

    const response: ApiResponse<Building> = { success: true, data: building };
    res.json(response);
  },
);

buildingRouter.delete(
  '/:id',
  /* #swagger.tags = ['Buildings'] */
  /* #swagger.summary = 'Excluir prédio' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Operação administrativa.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[204] = { description: 'Prédio excluído sem corpo de resposta' } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Não autenticado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a administradores', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Prédio não encontrado', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Prédio possui itens ou perdas vinculados', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    await buildingService.delete(req.params.id);
    res.status(204).end();
  },
);
