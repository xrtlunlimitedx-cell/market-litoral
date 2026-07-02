/**
 * Servicio de Categorías
 * Single Responsibility: Gestión de categorías de productos
 */

const { AppError } = require('../middleware/errorHandler');

class CategoryService {
  constructor(db) {
    this.db = db;
  }

  async getAll() {
    return this.db.all('SELECT * FROM categorias WHERE activa = 1 ORDER BY nombre');
  }

  async getById(id) {
    const category = await this.db.get('SELECT * FROM categorias WHERE id = ?', [id]);
    if (!category) throw new AppError('Categoría no encontrada', 404);
    return category;
  }

  async create({ nombre, descripcion, icono }) {
    if (!nombre) throw new AppError('El nombre es requerido', 400);
    const result = await this.db.run(
      'INSERT INTO categorias (nombre, descripcion, icono) VALUES (?, ?, ?)',
      [nombre, descripcion || '', icono || '📦']
    );
    return { id: result.lastInsertRowid, nombre, descripcion, icono };
  }

  async update(id, { nombre, descripcion, activa, icono }) {
    await this.db.run(
      'UPDATE categorias SET nombre = ?, descripcion = ?, activa = ?, icono = ? WHERE id = ?',
      [nombre, descripcion || '', activa !== undefined ? activa : 1, icono || '📦', id]
    );
    return { success: true };
  }

  async delete(id) {
    const products = await this.db.get('SELECT COUNT(*) as count FROM productos WHERE categoria_id = ?', [id]);
    if (products.count > 0) {
      throw new AppError('No se puede eliminar una categoría con productos asociados', 400);
    }
    await this.db.run('DELETE FROM categorias WHERE id = ?', [id]);
    return { success: true };
  }
}

module.exports = CategoryService;