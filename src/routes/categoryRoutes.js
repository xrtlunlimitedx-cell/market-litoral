/**
 * Rutas de Categorías (públicas)
 */

const express = require('express');
const router = express.Router();

module.exports = function(categoryService) {
  router.get('/', async (req, res, next) => {
    try {
      const categorias = await categoryService.getAll();
      res.json(categorias);
    } catch (err) { next(err); }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const categoria = await categoryService.getById(req.params.id);
      res.json(categoria);
    } catch (err) { next(err); }
  });

  return router;
};