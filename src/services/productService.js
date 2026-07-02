/**
 * Servicio de Productos (Multivendor)
 * Single Responsibility: Gestión del catálogo con vendedor_id y filtros regionales
 */

const { AppError } = require('../middleware/errorHandler');

class ProductService {
  constructor(db) {
    this.db = db;
  }

  async getAll({ categoria_id, buscar, destacados, ciudad, vendedor_id, limite, pagina } = {}) {
    let query = `
      SELECT p.*, c.nombre as categoria_nombre, c.icono as categoria_icono,
             u.nombre as vendedor_nombre, t.nombre as tienda_nombre, t.slug as tienda_slug,
             (SELECT AVG(rating) FROM reseñas WHERE producto_id = p.id) as rating_promedio,
             (SELECT COUNT(*) FROM reseñas WHERE producto_id = p.id) as rating_count
      FROM productos p 
      LEFT JOIN categorias c ON p.categoria_id = c.id 
      LEFT JOIN usuarios u ON p.vendedor_id = u.id
      LEFT JOIN tiendas t ON p.tienda_id = t.id
      WHERE p.activo = 1
    `;
    const params = [];

    if (categoria_id) {
      query += ' AND p.categoria_id = ?';
      params.push(categoria_id);
    }

    if (buscar) {
      query += ' AND (p.nombre LIKE ? OR p.descripcion LIKE ? OR p.sku LIKE ?)';
      params.push(`%${buscar}%`, `%${buscar}%`, `%${buscar}%`);
    }

    if (destacados) {
      query += ' AND p.destacado = 1';
    }

    if (ciudad) {
      query += ' AND (p.ciudad = ? OR p.envio_gratis = 1)';
      params.push(ciudad);
    }

    if (vendedor_id) {
      query += ' AND p.vendedor_id = ?';
      params.push(vendedor_id);
    }

    query += ' ORDER BY p.destacado DESC, p.fecha_creacion DESC';

    if (limite && pagina) {
      const offset = (pagina - 1) * limite;
      query += ' LIMIT ? OFFSET ?';
      params.push(limite, offset);
    } else if (limite) {
      query += ' LIMIT ?';
      params.push(limite);
    }

    return this.db.all(query, params);
  }

  async getById(id) {
    const product = await this.db.get(`
      SELECT p.*, c.nombre as categoria_nombre, c.icono as categoria_icono,
             u.nombre as vendedor_nombre, u.verificado as vendedor_verificado,
             t.nombre as tienda_nombre, t.slug as tienda_slug, t.logo_url as tienda_logo,
             (SELECT AVG(rating) FROM reseñas WHERE producto_id = p.id) as rating_promedio,
             (SELECT COUNT(*) FROM reseñas WHERE producto_id = p.id) as rating_count
      FROM productos p 
      LEFT JOIN categorias c ON p.categoria_id = c.id 
      LEFT JOIN usuarios u ON p.vendedor_id = u.id
      LEFT JOIN tiendas t ON p.tienda_id = t.id
      WHERE p.id = ?
    `, [id]);
    if (!product) throw new AppError('Producto no encontrado', 404);
    return product;
  }

  async getRelated(id, limite = 4) {
    const product = await this.getById(id);
    return this.db.all(`
      SELECT p.*, c.nombre as categoria_nombre
      FROM productos p 
      LEFT JOIN categorias c ON p.categoria_id = c.id 
      WHERE p.categoria_id = ? AND p.id != ? AND p.activo = 1
      ORDER BY RANDOM() LIMIT ?
    `, [product.categoria_id, id, limite]);
  }

  async getReseñas(productoId) {
    return this.db.all(`
      SELECT r.*, u.nombre as usuario_nombre, u.avatar_url as usuario_avatar
      FROM reseñas r
      JOIN usuarios u ON r.usuario_id = u.id
      WHERE r.producto_id = ?
      ORDER BY r.fecha_creacion DESC
    `, [productoId]);
  }

  async createByVendedor(vendedorId, tiendaId, data) {
    const { nombre, descripcion, precio, precio_oferta, imagen_url, categoria_id, stock, sku, destacado, ciudad, envio_gratis } = data;
    if (!nombre || precio === undefined) {
      throw new AppError('Nombre y precio son requeridos', 400);
    }
    const result = await this.db.run(
      `INSERT INTO productos (vendedor_id, tienda_id, nombre, descripcion, precio, precio_oferta, imagen_url, categoria_id, stock, sku, destacado, ciudad, envio_gratis) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [vendedorId, tiendaId, nombre, descripcion || '', precio, precio_oferta || null, imagen_url || '', categoria_id || null, stock || 0, sku || '', destacado || 0, ciudad || '', envio_gratis || 0]
    );
    return { id: result.lastInsertRowid, success: true };
  }

  async create(data) {
    const { nombre, descripcion, precio, precio_oferta, imagen_url, categoria_id, stock, destacado, ciudad, envio_gratis } = data;
    if (!nombre || precio === undefined) {
      throw new AppError('Nombre y precio son requeridos', 400);
    }
    const result = await this.db.run(
      `INSERT INTO productos (nombre, descripcion, precio, precio_oferta, imagen_url, categoria_id, stock, destacado, ciudad, envio_gratis) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nombre, descripcion || '', precio, precio_oferta || null, imagen_url || '', categoria_id || null, stock || 0, destacado || 0, ciudad || '', envio_gratis || 0]
    );
    return { id: result.lastInsertRowid, success: true };
  }

  async update(id, data) {
    const { nombre, descripcion, precio, precio_oferta, imagen_url, categoria_id, stock, destacado, activo, ciudad, envio_gratis, sku } = data;
    await this.db.run(
      `UPDATE productos SET nombre = ?, descripcion = ?, precio = ?, precio_oferta = ?, imagen_url = ?, 
       categoria_id = ?, stock = ?, destacado = ?, activo = ?, ciudad = ?, envio_gratis = ?, sku = ? WHERE id = ?`,
      [nombre, descripcion || '', precio, precio_oferta || null, imagen_url || '', 
       categoria_id || null, stock || 0, destacado || 0, activo !== undefined ? activo : 1, ciudad || '', envio_gratis || 0, sku || '', id]
    );
    return { success: true };
  }

  async delete(id) {
    await this.db.run('UPDATE productos SET activo = 0 WHERE id = ?', [id]);
    return { success: true };
  }

  async count({ categoria_id, buscar, ciudad } = {}) {
    let query = 'SELECT COUNT(*) as total FROM productos WHERE activo = 1';
    const params = [];

    if (categoria_id) {
      query += ' AND categoria_id = ?';
      params.push(categoria_id);
    }
    if (buscar) {
      query += ' AND (nombre LIKE ? OR descripcion LIKE ?)';
      params.push(`%${buscar}%`, `%${buscar}%`);
    }
    if (ciudad) {
      query += ' AND (ciudad = ? OR envio_gratis = 1)';
      params.push(ciudad);
    }

    const result = await this.db.get(query, params);
    return result.total;
  }
}

module.exports = ProductService;