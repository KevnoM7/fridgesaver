const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const { createItemController } = require('../controllers/items');

function itemRoutes(jwtSecret, items) {
  const router = express.Router();
  const auth = requireAuth(jwtSecret);
  const handler = createItemController(items);

  router.param('id', (_req, res, next, id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid item ID.' });
    return next();
  });

  router.use('/items', auth);
  router.get('/items/expiring', handler.expiring);
  router.get('/items', handler.list);
  router.post('/items', handler.create);
  router.put('/items/:id', handler.update);
  router.delete('/items/:id', handler.remove);
  router.patch('/items/:id/used', handler.markUsed);
  router.get('/stats', auth, handler.stats);
  return router;
}

module.exports = itemRoutes;
