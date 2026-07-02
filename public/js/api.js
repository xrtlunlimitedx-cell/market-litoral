/**
 * API Client - Market Litoral
 * Single Responsibility: Manejar todas las llamadas HTTP
 */

class ApiClient {
  constructor() {
    this.baseUrl = '/api';
    this.token = localStorage.getItem('ml_token');
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('ml_token', token);
    else localStorage.removeItem('ml_token');
  }

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    return headers;
  }

  async request(method, endpoint, body = null) {
    const options = { method, headers: this.getHeaders() };
    if (body) options.body = JSON.stringify(body);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, options);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Error en la solicitud');
      return data;
    } catch (err) {
      if (err.message === 'Failed to fetch') throw new Error('Error de conexión con el servidor');
      throw err;
    }
  }

  get(endpoint) { return this.request('GET', endpoint); }
  post(endpoint, body) { return this.request('POST', endpoint, body); }
  put(endpoint, body) { return this.request('PUT', endpoint, body); }
  delete(endpoint) { return this.request('DELETE', endpoint); }

  // AUTH
  login(email, password) { return this.post('/auth/login', { email, password }); }
  register(data) { return this.post('/auth/register', data); }
  getProfile() { return this.get('/auth/me'); }
  updateProfile(data) { return this.put('/auth/me', data); }

  // PRODUCTOS
  getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/productos?${query}`);
  }
  getProduct(id) { return this.get(`/productos/${id}`); }

  // CATEGORÍAS
  getCategories() { return this.get('/categorias'); }

  // CARRITO
  getCart() { return this.get('/ordenes/cart'); }
  addToCart(productoId, cantidad = 1) { return this.post('/ordenes/cart/add', { producto_id: productoId, cantidad }); }
  updateCartItem(productoId, cantidad) { return this.put('/ordenes/cart/update', { producto_id: productoId, cantidad }); }
  removeFromCart(productoId) { return this.delete(`/ordenes/cart/remove/${productoId}`); }

  // ÓRDENES
  checkout(data) { return this.post('/ordenes/checkout', data); }
  getMyOrders() { return this.get('/ordenes/my-orders'); }

  // REGIONES
  getCiudades() { return this.get('/regiones/ciudades'); }

  // PAGOS
  createPaymentPreference(ordenId) { return this.post('/pagos/mercadopago/preference', { ordenId }); }

  // IA
  chatSoporte(mensaje, contexto = {}) { return this.post('/pagos/soporte', { mensaje, contexto }); }
  generarDescripcion(data) { return this.post('/pagos/generar-descripcion', data); }

  // VENDEDOR
  getMiTienda() { return this.get('/vendedor/tienda'); }
  crearTienda(data) { return this.post('/vendedor/tienda', data); }
  updateTienda(data) { return this.put('/vendedor/tienda', data); }
  getVendedorProductos() { return this.get('/vendedor/productos'); }
  createVendedorProducto(data) { return this.post('/vendedor/productos', data); }
  updateVendedorProducto(id, data) { return this.put(`/vendedor/productos/${id}`, data); }
  deleteVendedorProducto(id) { return this.delete(`/vendedor/productos/${id}`); }
  getVendedorOrdenes() { return this.get('/vendedor/ordenes'); }
  updateVendedorOrdenStatus(id, estado) { return this.put(`/vendedor/ordenes/${id}/status`, { estado }); }
  getVendedorStats() { return this.get('/vendedor/dashboard/stats'); }

  // ADMIN
  getDashboardStats() { return this.get('/admin/dashboard/stats'); }
  getAdminProducts() { return this.get('/admin/productos'); }
  createProduct(data) { return this.post('/admin/productos', data); }
  updateProduct(id, data) { return this.put(`/admin/productos/${id}`, data); }
  deleteProduct(id) { return this.delete(`/admin/productos/${id}`); }
  createCategory(data) { return this.post('/admin/categorias', data); }
  updateCategory(id, data) { return this.put(`/admin/categorias/${id}`, data); }
  deleteCategory(id) { return this.delete(`/admin/categorias/${id}`); }
  getAdminOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.get(`/admin/ordenes?${query}`);
  }
  getAdminOrder(id) { return this.get(`/admin/ordenes/${id}`); }
  updateOrderStatus(id, estado) { return this.put(`/admin/ordenes/${id}/status`, { estado }); }
  getUsers() { return this.get('/admin/usuarios'); }
  createUser(data) { return this.post('/admin/usuarios', data); }
  updateUser(id, data) { return this.put(`/admin/usuarios/${id}`, data); }
  deleteUser(id) { return this.delete(`/admin/usuarios/${id}`); }
}

const api = new ApiClient();