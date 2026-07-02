/**
 * Rutas de Autenticación
 * Responsabilidad: registro, login, perfil (con JWT)
 */

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');

module.exports = function(userService) {

  router.post('/register', async (req, res, next) => {
    try {
      const result = await userService.register(req.body);
      res.status(201).json(result);
    } catch (err) { next(err); }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const result = await userService.login(req.body);
      res.json(result);
    } catch (err) { next(err); }
  });

  router.get('/me', authMiddleware, async (req, res, next) => {
    try {
      const user = await userService.getProfile(req.user.id);
      res.json(user);
    } catch (err) { next(err); }
  });

  router.put('/me', authMiddleware, async (req, res, next) => {
    try {
      await userService.updateProfile(req.user.id, req.body);
      const user = await userService.getProfile(req.user.id);
      res.json(user);
    } catch (err) { next(err); }
  });

  return router;
};