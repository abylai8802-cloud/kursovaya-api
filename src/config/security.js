import 'dotenv/config';

export const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret?.trim()) throw new Error('Задайте JWT_SECRET в .env');
