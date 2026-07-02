/**
 * Rutas del Vendedor (multivendor)
 * Responsabilidad: Gestión de tienda, productos propios, órdenes recibidas
 */

const express = require('express');
const router = express.Router();
const { authMiddleware, vendedorMiddleware } = require('../middleware/auth');

module.exports = function({ tiendaService, productService, orderService, userService }) {

  // Todas las rutas requieren auth + rol vendedor
  router.use(authMiddleware, vendedorMiddleware);

  // ==================== TIENDA ====================

  router.post('/tienda', async (req, res, next) => {
    try {
      if (req.user.rol === 'cliente') {
        await userService.update(req.user.id, { ...req.user, rol: 'vendedor' });
      }
      const result = await tiendaService.create(req.user.id, req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.get('/tienda', async (req, res, next) => {
    try {
      const tienda = await tiendaService.getByVendedor(req.user.id);
      if (!tienda) return res.status(404).json({ error: 'Todavía no creaste tu tienda' });
      const cobertura = await tiendaService.getCobertura(tienda.id);
      res.json({ ...tienda, cobertura });
    } catch (err) { next(err); }
  });

  router.put('/tienda', async (req, res, next) => {
    try {
      const tienda = await tiendaService.getByVendedor(req.user.id);
      if (!tienda) return res.status(404).json({ error: 'Tienda no encontrada' });
      await tiendaService.update(tienda.id, req.body);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  router.post('/tienda/cobertura', async (req, res, next) => {
    try {
      const tienda = await tiendaService.getByVendedor(req.user.id);
      if (!tienda) return res.status(404).json({ error: 'Tienda no encontrada' });
      const result = await tiendaService.addCobertura(tienda.id, req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.delete('/tienda/cobertura/:id', async (req, res, next) => {
    try {
      await tiendaService.removeCobertura(req.params.id);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  // ==================== PRODUCTOS ====================

  router.get('/productos', async (req, res, next) => {
    try {
      const productos = await productService.getAll({ vendedor_id: req.user.id });
      res.json(productos);
    } catch (err) { next(err); }
  });

  router.post('/productos', async (req, res, next) => {
    try {
      const tienda = await tiendaService.getByVendedor(req.user.id);
      if (!tienda) return res.status(400).json({ error: 'Primero debés crear tu tienda' });
      const result = await productService.createByVendedor(req.user.id, tienda.id, req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.put('/productos/:id', async (req, res, next) => {
    try {
      const producto = await productService.getById(req.params.id);
      if (producto.vendedor_id !== req.user.id && req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'No tenés permiso para editar este producto' });
      }
      await productService.update(req.params.id, req.body);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  router.delete('/productos/:id', async (req, res, next) => {
    try {
      const producto = await productService.getById(req.params.id);
      if (producto.vendedor_id !== req.user.id && req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'No tenés permiso para eliminar este producto' });
      }
      await productService.delete(req.params.id);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  // ==================== ÓRDENES RECIBIDAS ====================

  router.get('/ordenes', async (req, res, next) => {
    try {
      const ordenes = await orderService.getByVendedor(req.user.id);
      res.json(ordenes);
    } catch (err) { next(err); }
  });

  router.get('/ordenes/:id', async (req, res, next) => {
    try {
      const orden = await orderService.getOrderById(req.params.id);
      if (orden.vendedor_id !== req.user.id && req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'No tenés permiso para ver esta orden' });
      }
      res.json(orden);
    } catch (err) { next(err); }
  });

  router.put('/ordenes/:id/status', async (req, res, next) => {
    try {
      const orden = await orderService.getOrderById(req.params.id);
      if (orden.vendedor_id !== req.user.id && req.user.rol !== 'admin') {
        return res.status(403).json({ error: 'No tenés permiso para modificar esta orden' });
      }
      await orderService.updateStatus(req.params.id, req.body.estado);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  // ==================== DASHBOARD VENDEDOR ====================

  router.get('/dashboard/stats', async (req, res, next) => {
    try {
      const stats = await orderService.getStatsByVendedor(req.user.id);
      const productos = await productService.getAll({ vendedor_id: req.user.id });
      res.json({ ...stats, totalProductos: productos.length });
    } catch (err) { next(err); }
  });

  return router;
};