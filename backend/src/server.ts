import 'dotenv/config';
import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import fs from 'node:fs';
import { AppDataSource } from './data-source.js';
import { errorHandler } from './middlewares/error-handler.js';
import { apiRouter } from './routes/index.js';
import { runDispositionEligibilityJob } from './services/job.service.js';

const app: Application = express();
const PORT: number = 3000;

app.use(express.json());
app.use(morgan('tiny'));
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

AppDataSource.initialize()
  .then(async () => {
    console.log("Banco de dados conectado com sucesso.");
    try {
      await runDispositionEligibilityJob();
    } catch (err) {
      console.error("Erro ao executar o job de elegibilidade:", err);
    }
  })
  .catch((err) => console.error("Erro ao conectar ao banco de dados:", err));

try {
  const swaggerDocument = JSON.parse(fs.readFileSync(new URL('../swagger-output.json', import.meta.url), 'utf-8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
} catch (e) {
  console.warn("Documento Swagger não encontrado ou falha ao carregar.");
}

app.use('/api/v1', apiRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`Documentação Swagger em http://localhost:${PORT}/docs`);
});

export default app;
