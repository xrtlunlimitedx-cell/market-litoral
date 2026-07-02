/**
 * Servicio de Órdenes y Carrito (Multivendor)
 * Single Responsibility: Gestión de pedidos, carrito y envíos regionales
 */

const { AppError } = require('../middleware/errorHandler');

class OrderService {
  constructor(db) {
    this.db = db;
  }

  // ==================== CARRITO ====================

  async getCart(userId) {
    const items = await this.db.all(`
      SELECT ci.*, p.nombre, p.precio, p.precio_oferta, p.imagen_url, p.stock,
             p.vendedor_id, p.tienda_id, p.envio_gratis, p.ciudad as producto_ciudad,
             COALESCE(p.precio_oferta, p.precio) as precio_final
      FROM carrito_items ci
      JOIN productos p ON ci.producto_id = p.id
      WHERE ci.usuario_id = ? AND p.activo = 1
      ORDER BY ci.fecha_agregado DESC
    `, [userId]);

    const total = items.reduce((sum, item) => sum + (item.precio_final * item.cantidad), 0);
    const count = items.reduce((sum, item) => sum + item.cantidad, 0);

    return { items, total, count };
  }

  async addToCart(userId, productoId, cantidad = 1) {
    const producto = await this.db.get('SELECT * FROM productos WHERE id = ? AND activo = 1', [productoId]);
    if (!producto) throw new AppError('Producto no encontrado', 404);
    if (producto.stock < cantidad) throw new AppError('Stock insuficiente', 400);

    const existing = await this.db.get(
      'SELECT * FROM carrito_items WHERE usuario_id = ? AND producto_id = ?',
      [userId, productoId]
    );

    if (existing) {
      const newQty = existing.cantidad + cantidad;
      if (newQty > producto.stock) throw new AppError('Stock insuficiente', 400);
      await this.db.run(
        'UPDATE carrito_items SET cantidad = ? WHERE id = ?',
        [newQty, existing.id]
      );
    } else {
      await this.db.run(
        'INSERT INTO carrito_items (usuario_id, producto_id, cantidad) VALUES (?, ?, ?)',
        [userId, productoId, cantidad]
      );
    }

    return this.getCart(userId);
  }

  async updateCartItem(userId, productoId, cantidad) {
    if (cantidad <= 0) return this.removeFromCart(userId, productoId);

    const producto = await this.db.get('SELECT stock FROM productos WHERE id = ?', [productoId]);
    if (!producto) throw new AppError('Producto no encontrado', 404);
    if (cantidad > producto.stock) throw new AppError('Stock insuficiente', 400);

    await this.db.run(
      'UPDATE carrito_items SET cantidad = ? WHERE usuario_id = ? AND producto_id = ?',
      [cantidad, userId, productoId]
    );

    return this.getCart(userId);
  }

  async removeFromCart(userId, productoId) {
    await this.db.run(
      'DELETE FROM carrito_items WHERE usuario_id = ? AND producto_id = ?',
      [userId, productoId]
    );
    return this.getCart(userId);
  }

  async clearCart(userId) {
    await this.db.run('DELETE FROM carrito_items WHERE usuario_id = ?', [userId]);
    return { items: [], total: 0, count: 0 };
  }

  // ==================== ÓRDENES ====================

  async createOrder(userId, datosEnvio) {
    const { nombre_cliente, email_cliente, telefono, direccion_envio, ciudad, codigo_postal, metodo_pago, notas } = datosEnvio;

    if (!nombre_cliente || !email_cliente || !direccion_envio) {
      throw new AppError('Nombre, email y dirección de envío son obligatorios', 400);
    }

    const cart = await this.getCart(userId);
    if (cart.items.length === 0) throw new AppError('El carrito está vacío', 400);

    // Calcular costo de envío (simplificado por ahora)
    const costoEnvio = this.calcularCostoEnvio(cart.items, ciudad);
    const totalConEnvio = cart.total + costoEnvio;

    // Tomar vendedor_id del primer item (en MVP, carrito de un solo vendedor a la vez)
    const vendedorId = cart.items[0]?.vendedor_id;
    const tiendaId = cart.items[0]?.tienda_id;

    const orderId = await this.db.withTransaction(async (tx) => {
      const result = await tx.run(
        `INSERT INTO ordenes (usuario_id, vendedor_id, tienda_id, nombre_cliente, email_cliente, telefono, direccion_envio, ciudad, codigo_postal, total, costo_envio, estado, metodo_pago, notas)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, vendedorId, tiendaId, nombre_cliente, email_cliente, telefono || '', direccion_envio, ciudad || '', codigo_postal || '',
         totalConEnvio, costoEnvio, 'pendiente', metodo_pago || 'efectivo', notas || '']
      );
      const id = result.lastInsertRowid;

      for (const item of cart.items) {
        const precioFinal = item.precio_final;
        const subtotal = precioFinal * item.cantidad;

        await tx.run(
          `INSERT INTO orden_items (orden_id, producto_id, vendedor_id, nombre_producto, precio_unitario, cantidad, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [id, item.producto_id, item.vendedor_id, item.nombre, precioFinal, item.cantidad, subtotal]
        );

        await tx.run(
          'UPDATE productos SET stock = stock - ? WHERE id = ?',
          [item.cantidad, item.producto_id]
        );
      }

      await tx.run('DELETE FROM carrito_items WHERE usuario_id = ?', [userId]);
      return id;
    });

    return { id: orderId, total: totalConEnvio, costoEnvio, success: true };
  }

  calcularCostoEnvio(items, ciudadDestino) {
    // MVP: si algún producto tiene envío gratis, no se cobra
    if (items.some(i => i.envio_gratis === 1)) return 0;
    // Por ahora tarifa plana regional, luego se mejora con tiendas_cobertura
    return items.length > 0 ? 1500 : 0;
  }

  async getOrderById(id, userId = null) {
    const orden = await this.db.get('SELECT * FROM ordenes WHERE id = ?', [id]);
    if (!orden) throw new AppError('Orden no encontrada', 404);

    if (userId && orden.usuario_id !== userId) {
      throw new AppError('No tiene permiso para ver esta orden', 403);
    }

    const items = await this.db.all(
      'SELECT * FROM orden_items WHERE orden_id = ?',
      [id]
    );

    return { ...orden, items };
  }

  async getByUser(userId) {
    return this.db.all(
      'SELECT * FROM ordenes WHERE usuario_id = ? ORDER BY fecha_creacion DESC',
      [userId]
    );
  }

  async getByVendedor(vendedorId) {
    return this.db.all(
      'SELECT * FROM ordenes WHERE vendedor_id = ? ORDER BY fecha_creacion DESC',
      [vendedorId]
    );
  }

  async getAll({ estado, desde, hasta } = {}) {
    let query = 'SELECT * FROM ordenes WHERE 1=1';
    const params = [];

    if (estado) {
      query += ' AND estado = ?';
      params.push(estado);
    }
    if (desde) {
      query += ' AND fecha_creacion >= ?';
      params.push(desde);
    }
    if (hasta) {
      query += ' AND fecha_creacion <= ?';
      params.push(hasta);
    }

    query += ' ORDER BY fecha_creacion DESC';
    return this.db.all(query, params);
  }

  async updateStatus(id, estado) {
    const validStates = ['pendiente', 'confirmada', 'enviada', 'entregada', 'cancelada'];
    if (!validStates.includes(estado)) {
      throw new AppError(`Estado inválido. Válidos: ${validStates.join(', ')}`, 400);
    }
    await this.db.run('UPDATE ordenes SET estado = ? WHERE id = ?', [estado, id]);
    return { success: true };
  }

  async updatePayment(id, { payment_id, payment_status, estado }) {
    await this.db.run(
      'UPDATE ordenes SET payment_id = ?, payment_status = ?, estado = ? WHERE id = ?',
      [payment_id || '', payment_status || '', estado || 'pendiente', id]
    );
    return { success: true };
  }

  async getStats() {
    const totalOrders = await this.db.get('SELECT COUNT(*) as count FROM ordenes');
    const totalRevenue = await this.db.get("SELECT COALESCE(SUM(total), 0) as total FROM ordenes WHERE estado != 'cancelada'");
    const pendingOrders = await this.db.get("SELECT COUNT(*) as count FROM ordenes WHERE estado = 'pendiente'");
    const todayOrders = await this.db.get("SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as total FROM ordenes WHERE date(fecha_creacion) = date('now', 'localtime')");

    return {
      totalOrders: totalOrders.count,
      totalRevenue: totalRevenue.total,
      pendingOrders: pendingOrders.count,
      todayOrders: todayOrders.count,
      todayRevenue: todayOrders.total
    };
  }

  async getStatsByVendedor(vendedorId) {
    const totalOrders = await this.db.get('SELECT COUNT(*) as count FROM ordenes WHERE vendedor_id = ?', [vendedorId]);
    const totalRevenue = await this.db.get("SELECT COALESCE(SUM(total), 0) as total FROM ordenes WHERE vendedor_id = ? AND estado != 'cancelada'", [vendedorId]);
    const pendingOrders = await this.db.get("SELECT COUNT(*) as count FROM ordenes WHERE vendedor_id = ? AND estado = 'pendiente'", [vendedorId]);

    return {
      totalOrders: totalOrders.count,
      totalRevenue: totalRevenue.total,
      pendingOrders: pendingOrders.count
    };
  }
}

module.exports = OrderService;