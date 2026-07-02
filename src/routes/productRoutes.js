/**
 * Rutas Públicas de Productos (tienda)
 * Responsabilidad: catálogo, búsqueda, detalle de producto
 */

const express = require('express');
const router = express.Router();

module.exports = function(productService) {
  // Listar productos con filtros
  router.get('/', async (req, res, next) => {
    try {
      const { categoria_id, buscar, destacados, ciudad, limite, pagina } = req.query;
      const productos = await productService.getAll({
        categoria_id, buscar, destacados, ciudad,
        limite: limite ? parseInt(limite) : undefined,
        pagina: pagina ? parseInt(pagina) : undefined
      });
      const total = await productService.count({ categoria_id, buscar, ciudad });
      res.json({ productos, total });
    } catch (err) { next(err); }
  });

  // Detalle de un producto
  router.get('/:id', async (req, res, next) => {
    try {
      const producto = await productService.getById(req.params.id);
      res.json(producto);
    } catch (err) { next(err); }
  });

  // Productos relacionados
  router.get('/:id/relacionados', async (req, res, next) => {
    try {
      const productos = await productService.getRelated(req.params.id, parseInt(req.query.limite) || 4);
      res.json(productos);
    } catch (err) { next(err); }
  });

  return router;
};