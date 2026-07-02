/**
 * Servicio de Tiendas (Multivendor)
 * Single Responsibility: Gestión de tiendas de vendedores y cobertura de envíos
 */

const { AppError } = require('../middleware/errorHandler');

class TiendaService {
  constructor(db) {
    this.db = db;
  }

  async getByVendedor(vendedorId) {
    return this.db.get('SELECT * FROM tiendas WHERE vendedor_id = ?', [vendedorId]);
  }

  async getBySlug(slug) {
    const tienda = await this.db.get(`
      SELECT t.*, u.nombre as vendedor_nombre, u.verificado as vendedor_verificado
      FROM tiendas t
      JOIN usuarios u ON t.vendedor_id = u.id
      WHERE t.slug = ?
    `, [slug]);
    if (!tienda) throw new AppError('Tienda no encontrada', 404);
    return tienda;
  }

  async getAll({ activa, verificada } = {}) {
    let query = `
      SELECT t.*, u.nombre as vendedor_nombre, u.verificado as vendedor_verificado,
             (SELECT COUNT(*) FROM productos WHERE tienda_id = t.id AND activo = 1) as total_productos
      FROM tiendas t
      JOIN usuarios u ON t.vendedor_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (activa !== undefined) {
      query += ' AND t.activa = ?';
      params.push(activa);
    }
    if (verificada !== undefined) {
      query += ' AND t.verificada = ?';
      params.push(verificada);
    }

    query += ' ORDER BY t.fecha_creacion DESC';
    return this.db.all(query, params);
  }

  async create(vendedorId, { nombre, descripcion, logo_url, banner_url, ciudad }) {
    if (!nombre) throw new AppError('El nombre de la tienda es obligatorio', 400);

    // Verificar que no tenga ya una tienda
    const existing = await this.getByVendedor(vendedorId);
    if (existing) throw new AppError('Ya tenés una tienda creada', 400);

    const slug = this.generateSlug(nombre);
    const result = await this.db.run(
      `INSERT INTO tiendas (vendedor_id, nombre, slug, descripcion, logo_url, banner_url, ciudad)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [vendedorId, nombre, slug, descripcion || '', logo_url || '', banner_url || '', ciudad || '']
    );

    return { id: result.lastInsertRowid, slug, success: true };
  }

  async update(id, { nombre, descripcion, logo_url, banner_url, ciudad, activa }) {
    await this.db.run(
      `UPDATE tiendas SET nombre = ?, descripcion = ?, logo_url = ?, banner_url = ?, ciudad = ?, activa = ? WHERE id = ?`,
      [nombre, descripcion || '', logo_url || '', banner_url || '', ciudad || '', activa !== undefined ? activa : 1, id]
    );
    return { success: true };
  }

  async verify(id, verificada = 1) {
    await this.db.run('UPDATE tiendas SET verificada = ? WHERE id = ?', [verificada, id]);
    return { success: true };
  }

  async getCobertura(tiendaId) {
    return this.db.all('SELECT * FROM tiendas_cobertura WHERE tienda_id = ?', [tiendaId]);
  }

  async addCobertura(tiendaId, { ciudad, costo_envio, envio_gratis_desde, tiempo_entrega }) {
    const result = await this.db.run(
      `INSERT INTO tiendas_cobertura (tienda_id, ciudad, costo_envio, envio_gratis_desde, tiempo_entrega)
       VALUES (?, ?, ?, ?, ?)`,
      [tiendaId, ciudad, costo_envio || 0, envio_gratis_desde || null, tiempo_entrega || '24-48hs']
    );
    return { id: result.lastInsertRowid, success: true };
  }

  async removeCobertura(id) {
    await this.db.run('DELETE FROM tiendas_cobertura WHERE id = ?', [id]);
    return { success: true };
  }

  generateSlug(nombre) {
    return nombre
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
}

module.exports = TiendaService;