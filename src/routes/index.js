import { Router } from 'express';
import { describeProject } from '../controllers/project.js';
import * as auth from '../controllers/auth.js';
import * as catalog from '../controllers/catalog.js';
import * as transactions from '../controllers/transactions.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const api = Router();
api.get('/health', describeProject);
api.post('/auth/register', auth.register);
api.post('/auth/login', auth.login);

api.use('/accounts', requireAuth);
api.get('/accounts', catalog.listAccounts);
api.post('/accounts', catalog.createAccount);
api.get('/accounts/:id', catalog.getAccount);

api.use('/categories', requireAuth);
api.get('/categories', catalog.listCategories);
api.post('/categories', catalog.createCategory);
api.get('/categories/:id', catalog.getCategory);

api.use('/transactions', requireAuth);
api.get('/transactions', transactions.list);
api.post('/transactions', transactions.create);
api.get('/transactions/:id', transactions.get);
api.patch('/transactions/:id', transactions.update);
api.delete('/transactions/:id', transactions.remove);

api.use('/admin', requireAuth, requireRole('admin'));
api.get('/admin/transactions', transactions.listAll);
api.delete('/admin/transactions/:id', transactions.removeAny);
