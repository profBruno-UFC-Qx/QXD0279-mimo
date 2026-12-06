import { Router, type Request, type Response } from 'express';
import type { DispositionRule } from '../models/disposition-rule.js';
import { UserRole } from '../models/enums.js';
import { authenticate } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorization.js';
import { DispositionRuleService } from '../services/disposition-rule.service.js';
import type { ApiResponse } from '../shared/api-response.js';

const dispositionRuleService = new DispositionRuleService();
export const dispositionRuleRouter = Router();

dispositionRuleRouter.get(
  '/',
  /* #swagger.tags = ['Disposition Rules'] */
  /* #swagger.summary = 'Listar regras globais de destinação' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN ou SUPERADMIN.' */
  /* #swagger.parameters['active'] = { in: 'query', type: 'string', enum: ['true', 'false'], description: 'Filtra regras ativas ou inativas.' } */
  /* #swagger.responses[200] = { description: 'Regras ordenadas por prazo e ID', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Filtro active inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a ADMIN/SUPERADMIN', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const rules = await dispositionRuleService.list(req.query.active);
    const response: ApiResponse<DispositionRule[]> = { success: true, data: rules };
    res.json(response);
  },
);

dispositionRuleRouter.get(
  '/:id',
  /* #swagger.tags = ['Disposition Rules'] */
  /* #swagger.summary = 'Consultar regra de destinação' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN ou SUPERADMIN.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[200] = { description: 'Regra encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a ADMIN/SUPERADMIN', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Regra não encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const rule = await dispositionRuleService.getById(req.params.id);

    const response: ApiResponse<DispositionRule> = { success: true, data: rule };
    res.json(response);
  },
);

dispositionRuleRouter.post(
  '/',
  /* #swagger.tags = ['Disposition Rules'] */
  /* #swagger.summary = 'Criar regra global de destinação' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Requer ADMIN ou SUPERADMIN. destination aceita SOLD, AUCTIONED, DONATED ou DISCARDED. A regra é criada ativa e destravada; createdBy vem exclusivamente da identidade autenticada.' */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { days: 30, destination: 'DONATED' } } */
  /* #swagger.responses[201] = { description: 'Regra criada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'Payload inválido ou com campos internos', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Acesso restrito a ADMIN/SUPERADMIN', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Conflito de integridade ou concorrência', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const identity = res.locals.user;
    const rule = await dispositionRuleService.create(req.body, identity.id);
    const response: ApiResponse<DispositionRule> = { success: true, data: rule };
    res.status(201).json(response);
  },
);

dispositionRuleRouter.patch(
  '/:id',
  /* #swagger.tags = ['Disposition Rules'] */
  /* #swagger.summary = 'Atualizar regra de destinação' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'Aceita qualquer subconjunto não vazio de days, destination, active e locked. destination aceita SOLD, AUCTIONED, DONATED ou DISCARDED. locked=true torna a regra somente leitura para ADMIN: apenas SUPERADMIN pode alterar locked ou sobrescrever uma regra travada.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.parameters['body'] = { in: 'body', required: true, schema: { days: 45, destination: 'AUCTIONED', active: true, locked: false } } */
  /* #swagger.responses[200] = { description: 'Regra atualizada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[400] = { description: 'ID, payload ou campos inválidos', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Papel sem permissão ou regra travada para ADMIN', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Regra não encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Conflito com uma alteração simultânea', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const identity = res.locals.user;
    const rule = await dispositionRuleService.update(
      req.params.id,
      req.body,
      identity.role,
    );
    const response: ApiResponse<DispositionRule> = { success: true, data: rule };
    res.json(response);
  },
);

dispositionRuleRouter.delete(
  '/:id',
  /* #swagger.tags = ['Disposition Rules'] */
  /* #swagger.summary = 'Excluir regra de destinação' */
  /* #swagger.security = [{ "bearerAuth": [] }] */
  /* #swagger.description = 'ADMIN pode excluir apenas regras destravadas; SUPERADMIN pode excluir qualquer regra. A exclusão não altera itens elegíveis.' */
  /* #swagger.parameters['id'] = { in: 'path', required: true, type: 'integer' } */
  /* #swagger.responses[204] = { description: 'Regra excluída sem corpo' } */
  /* #swagger.responses[400] = { description: 'ID inválido', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[401] = { description: 'Identidade autenticada inválida', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[403] = { description: 'Regra travada para ADMIN', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[404] = { description: 'Regra não encontrada', schema: { $ref: '#/definitions/ApiResponse' } } */
  /* #swagger.responses[409] = { description: 'Conflito com uma alteração simultânea', schema: { $ref: '#/definitions/ApiResponse' } } */
  authenticate,
  authorize(UserRole.ADMIN, UserRole.SUPERADMIN),
  async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const identity = res.locals.user;
    await dispositionRuleService.remove(req.params.id, identity.role);
    res.status(204).end();
  },
);
