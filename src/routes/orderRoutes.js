/**
 * Rutas de Órdenes y Carrito (autenticadas)
 * Responsabilidad: carrito, checkout, mis pedidos
 */

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');

module.exports = function(orderService) {
  // ==================== CARRITO ====================

  router.get('/cart', authMiddleware, async (req, res, next) => {
    try {
      const cart = await orderService.getCart(req.user.id);
      res.json(cart);
    } catch (err) { next(err); }
  });

  router.post('/cart/add', authMiddleware, async (req, res, next) => {
    try {
      const { producto_id, cantidad } = req.body;
      const cart = await orderService.addToCart(req.user.id, producto_id, cantidad);
      res.json(cart);
    } catch (err) { next(err); }
  });

  router.put('/cart/update', authMiddleware, async (req, res, next) => {
    try {
      const { producto_id, cantidad } = req.body;
      const cart = await orderService.updateCartItem(req.user.id, producto_id, cantidad);
      res.json(cart);
    } catch (err) { next(err); }
  });

  router.delete('/cart/remove/:producto_id', authMiddleware, async (req, res, next) => {
    try {
      const cart = await orderService.removeFromCart(req.user.id, req.params.producto_id);
      res.json(cart);
    } catch (err) { next(err); }
  });

  router.delete('/cart/clear', authMiddleware, async (req, res, next) => {
    try {
      const result = await orderService.clearCart(req.user.id);
      res.json(result);
    } catch (err) { next(err); }
  });

  // ==================== CHECKOUT ====================

  router.post('/checkout', authMiddleware, async (req, res, next) => {
    try {
      const result = await orderService.createOrder(req.user.id, req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  // ==================== MIS PEDIDOS ====================

  router.get('/my-orders', authMiddleware, async (req, res, next) => {
    try {
      const ordenes = await orderService.getByUser(req.user.id);
      res.json(ordenes);
    } catch (err) { next(err); }
  });

  router.get('/my-orders/:id', authMiddleware, async (req, res, next) => {
    try {
      const orden = await orderService.getOrderById(req.params.id, req.user.id);
      res.json(orden);
    } catch (err) { next(err); }
  });

  return router;
};