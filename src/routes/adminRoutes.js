/**
 * Rutas de Administración (solo admin)
 * Responsabilidad: CRUD productos, categorías, usuarios, gestión de órdenes, dashboard
 */

const express = require('express');
const router = express.Router();
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

module.exports = function({ productService, categoryService, orderService, userService, tiendaService }) {

  // Todas las rutas admin requieren auth + admin
  router.use(authMiddleware, adminMiddleware);

  // ==================== DASHBOARD ====================

  router.get('/dashboard/stats', async (req, res, next) => {
    try {
      const stats = await orderService.getStats();
      const totalProducts = await productService.count();
      res.json({ ...stats, totalProducts });
    } catch (err) { next(err); }
  });

  // ==================== PRODUCTOS ====================

  router.get('/productos', async (req, res, next) => {
    try {
      const productos = await productService.getAll(req.query);
      res.json(productos);
    } catch (err) { next(err); }
  });

  router.post('/productos', async (req, res, next) => {
    try {
      const result = await productService.create(req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.put('/productos/:id', async (req, res, next) => {
    try {
      const result = await productService.update(req.params.id, req.body);
      res.json(result);
    } catch (err) { next(err); }
  });

  router.delete('/productos/:id', async (req, res, next) => {
    try {
      const result = await productService.delete(req.params.id);
      res.json(result);
    } catch (err) { next(err); }
  });

  // ==================== CATEGORÍAS ====================

  router.post('/categorias', async (req, res, next) => {
    try {
      const result = await categoryService.create(req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.put('/categorias/:id', async (req, res, next) => {
    try {
      const result = await categoryService.update(req.params.id, req.body);
      res.json(result);
    } catch (err) { next(err); }
  });

  router.delete('/categorias/:id', async (req, res, next) => {
    try {
      const result = await categoryService.delete(req.params.id);
      res.json(result);
    } catch (err) { next(err); }
  });

  // ==================== ÓRDENES ====================

  router.get('/ordenes', async (req, res, next) => {
    try {
      const { estado, desde, hasta } = req.query;
      const ordenes = await orderService.getAll({ estado, desde, hasta });
      res.json(ordenes);
    } catch (err) { next(err); }
  });

  router.get('/ordenes/:id', async (req, res, next) => {
    try {
      const orden = await orderService.getOrderById(req.params.id);
      res.json(orden);
    } catch (err) { next(err); }
  });

  router.put('/ordenes/:id/status', async (req, res, next) => {
    try {
      const result = await orderService.updateStatus(req.params.id, req.body.estado);
      res.json(result);
    } catch (err) { next(err); }
  });

  // ==================== TIENDAS ====================

  router.get('/tiendas', async (req, res, next) => {
    try {
      const tiendas = await tiendaService.getAll(req.query);
      res.json(tiendas);
    } catch (err) { next(err); }
  });

  router.put('/tiendas/:id/verify', async (req, res, next) => {
    try {
      await tiendaService.verify(req.params.id, req.body.verificada || 1);
      res.json({ success: true });
    } catch (err) { next(err); }
  });

  // ==================== USUARIOS ====================

  router.get('/usuarios', async (req, res, next) => {
    try {
      const usuarios = await userService.getAll();
      res.json(usuarios);
    } catch (err) { next(err); }
  });

  router.post('/usuarios', async (req, res, next) => {
    try {
      const result = await userService.create(req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.put('/usuarios/:id', async (req, res, next) => {
    try {
      const result = await userService.update(req.params.id, req.body);
      res.json(result);
    } catch (err) { next(err); }
  });

  router.delete('/usuarios/:id', async (req, res, next) => {
    try {
      const result = await userService.delete(req.params.id);
      res.json(result);
    } catch (err) { next(err); }
  });

  return router;
};