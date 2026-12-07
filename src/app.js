import express from 'express';
import cors from 'cors';
import { api } from './routes/index.js';
import { describeProject } from './controllers/project.js';
import { errorHandler, HttpError } from './middleware/errorHandler.js';

export const app = express();
app.disable('x-powered-by');
app.set('json spaces', 2);
app.use(cors());
app.use(express.json());
app.get('/', describeProject);
app.use('/api', api);
app.use((req, res, next) => next(new HttpError(404, 'Маршрут не найден')));
app.use(errorHandler);
