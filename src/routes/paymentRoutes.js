/**
 * Rutas de Pagos y Soporte IA
 * Responsabilidad: Mercado Pago checkout + webhooks + agente IA
 */

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const config = require('../config');

module.exports = function({ paymentService, orderService, aiService }) {

  // ==================== PAGOS (Mercado Pago) ====================

  // Crear preferencia de pago después de crear la orden
  router.post('/mercadopago/preference', authMiddleware, async (req, res, next) => {
    try {
      const { ordenId } = req.body;
      const orden = await orderService.getOrderById(ordenId, req.user.id);

      const result = await paymentService.createPreference({
        ordenId: orden.id,
        items: orden.items,
        total: orden.total,
        cliente: { nombre: orden.nombre_cliente, email: orden.email_cliente },
        baseUrl: config.app.baseUrl
      });

      res.json(result);
    } catch (err) { next(err); }
  });

  // Webhook de Mercado Pago (sin auth, lo llama MP)
  router.post('/mercadopago/webhook', async (req, res, next) => {
    try {
      await paymentService.processWebhook(req.body, orderService);
      res.status(200).json({ received: true });
    } catch (err) {
      // MP requiere 200 siempre para no reintentar
      console.error('Webhook error:', err.message);
      res.status(200).json({ received: true, error: true });
    }
  });

  // ==================== AGENTE IA (GLM 5.2) ====================

  router.post('/soporte', async (req, res, next) => {
    try {
      const { mensaje, contexto } = req.body;
      if (!mensaje) return res.status(400).json({ error: 'Mensaje requerido' });

      const result = await aiService.soporte(mensaje, contexto || {});
      res.json(result);
    } catch (err) { next(err); }
  });

  router.post('/generar-descripcion', authMiddleware, async (req, res, next) => {
    try {
      const result = await aiService.generarDescripcion(req.body);
      res.json(result);
    } catch (err) { next(err); }
  });

  return router;
};