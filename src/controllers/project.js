const project = {
  name: 'Учёт личных финансов',
  description: 'Курсовая работа, вариант 5. Счета, категории, доходы, расходы и история операций.',
  status: 'ok',
  routes: {
    health: 'GET /api/health',
    register: 'POST /api/auth/register',
    login: 'POST /api/auth/login',
    accounts: '/api/accounts',
    categories: '/api/categories',
    transactions: '/api/transactions',
    administration: '/api/admin/transactions',
  },
};

export function describeProject(req, res) {
  res.json(project);
}
