/**
 * Servicio de Usuarios
 * Single Responsibility: Gestión de usuarios, autenticación JWT y roles
 */

const bcrypt = require('bcryptjs');
const { generateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

class UserService {
  constructor(db) {
    this.db = db;
  }

  async register({ email, password, nombre, rol = 'cliente', telefono, ciudad, provincia }) {
    if (!email || !password || !nombre) {
      throw new AppError('Complete todos los campos obligatorios', 400);
    }

    const existing = await this.db.get('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existing) {
      throw new AppError('El email ya está registrado', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await this.db.run(
      `INSERT INTO usuarios (email, password, nombre, rol, telefono, ciudad, provincia) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [email, hashedPassword, nombre, rol, telefono || '', ciudad || '', provincia || 'Santa Fe']
    );

    const user = await this.db.get(
      'SELECT id, email, nombre, rol, telefono, ciudad, provincia, avatar_url, verificado FROM usuarios WHERE id = ?',
      [result.lastInsertRowid]
    );
    const token = generateToken(user);
    return { token, user };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new AppError('Ingrese email y contraseña', 400);
    }

    const user = await this.db.get('SELECT * FROM usuarios WHERE email = ?', [email]);
    if (!user) {
      throw new AppError('Email o contraseña incorrectos', 401);
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      throw new AppError('Email o contraseña incorrectos', 401);
    }

    const sessionUser = {
      id: user.id, email: user.email, nombre: user.nombre, rol: user.rol,
      telefono: user.telefono, ciudad: user.ciudad, provincia: user.provincia,
      avatar_url: user.avatar_url, verificado: user.verificado
    };
    const token = generateToken(sessionUser);
    return { token, user: sessionUser };
  }

  async getProfile(userId) {
    const user = await this.db.get(
      `SELECT id, email, nombre, rol, telefono, ciudad, provincia, avatar_url, verificado, fecha_creacion 
       FROM usuarios WHERE id = ?`,
      [userId]
    );
    if (!user) throw new AppError('Usuario no encontrado', 404);
    return user;
  }

  async getAll() {
    return this.db.all(
      'SELECT id, email, nombre, rol, telefono, ciudad, verificado, fecha_creacion FROM usuarios ORDER BY nombre'
    );
  }

  async getSellers() {
    return this.db.all(
      `SELECT u.id, u.email, u.nombre, u.telefono, u.ciudad, u.verificado, u.fecha_creacion,
              t.id as tienda_id, t.nombre as tienda_nombre, t.activa as tienda_activa
       FROM usuarios u
       LEFT JOIN tiendas t ON t.vendedor_id = u.id
       WHERE u.rol = 'vendedor'
       ORDER BY u.fecha_creacion DESC`
    );
  }

  async create({ email, password, nombre, rol, telefono, ciudad }) {
    if (!email || !password || !nombre) {
      throw new AppError('Complete todos los campos obligatorios', 400);
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await this.db.run(
      `INSERT INTO usuarios (email, password, nombre, rol, telefono, ciudad) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [email, hashedPassword, nombre, rol || 'cliente', telefono || '', ciudad || '']
    );
    return { id: result.lastInsertRowid, success: true };
  }

  async update(id, { email, nombre, rol, password, telefono, ciudad, provincia, verificado }) {
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await this.db.run(
        `UPDATE usuarios SET email = ?, nombre = ?, rol = ?, password = ?, telefono = ?, ciudad = ?, provincia = ?, verificado = ? WHERE id = ?`,
        [email, nombre, rol, hashedPassword, telefono || '', ciudad || '', provincia || 'Santa Fe', verificado || 0, id]
      );
    } else {
      await this.db.run(
        `UPDATE usuarios SET email = ?, nombre = ?, rol = ?, telefono = ?, ciudad = ?, provincia = ?, verificado = ? WHERE id = ?`,
        [email, nombre, rol, telefono || '', ciudad || '', provincia || 'Santa Fe', verificado || 0, id]
      );
    }
    return { success: true };
  }

  async updateProfile(id, { nombre, telefono, ciudad, provincia, avatar_url }) {
    await this.db.run(
      'UPDATE usuarios SET nombre = ?, telefono = ?, ciudad = ?, provincia = ?, avatar_url = ? WHERE id = ?',
      [nombre, telefono || '', ciudad || '', provincia || 'Santa Fe', avatar_url || '', id]
    );
    return { success: true };
  }

  async delete(id) {
    await this.db.run('DELETE FROM usuarios WHERE id = ?', [id]);
    return { success: true };
  }
}

module.exports = UserService;