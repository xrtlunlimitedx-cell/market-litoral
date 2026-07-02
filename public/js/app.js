/**
 * Market Litoral - App Controller
 * Orquesta la UI del marketplace regional
 */

class App {
  constructor() {
    this.user = null;
    this.cart = { items: [], total: 0, count: 0 };
    this.currentPage = 'home';
    this.categories = [];
    this.ciudades = [];
    this.ciudadSeleccionada = localStorage.getItem('ml_ciudad') || '';
    this.lastPage = 'home';
  }

  async init() {
    if (api.token) {
      try { this.user = await api.getProfile(); } catch { api.setToken(null); }
    }
    this.updateUserUI();
    await this.loadCiudades();
    await this.loadCategories();
    await this.loadHome();
    this.updateCartUI();
    const homePage = document.getElementById('page-home');
    if (homePage) { void homePage.offsetWidth; homePage.classList.add('visible'); }
  }

  // ==================== NAVIGATION ====================
  navigate(page, filterOfertas = false) {
    if (this.currentPage === page && page !== 'catalogo' && page !== 'producto') return false;
    this.lastPage = this.currentPage;
    this.currentPage = page;
    const currentVisible = document.querySelector('.page.visible');
    if (currentVisible) currentVisible.classList.remove('visible');
    const target = document.getElementById(`page-${page}`);
    if (!target) return false;
    setTimeout(() => {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      target.classList.add('active');
      void target.offsetWidth;
      target.classList.add('visible');
    }, 150);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.updateSEO(page);
    switch (page) {
      case 'home': this.loadHome(); break;
      case 'catalogo': this.loadCatalogo(filterOfertas); break;
      case 'checkout': this.loadCheckout(); break;
      case 'mis-pedidos': this.loadMisPedidos(); break;
      case 'vender': this.loadVender(); break;
      case 'admin': this.loadAdmin(); break;
    }
    return false;
  }

  goBack() { this.navigate(this.lastPage || 'home'); }
  toggleMobileMenu() { document.getElementById('main-nav').classList.toggle('show'); }

  // ==================== REGIONAL ====================
  async loadCiudades() {
    try {
      this.ciudades = await api.getCiudades();
      const opts = '<option value="">Todas las ciudades</option>' + this.ciudades.map(c => `<option value="${c}" ${c === this.ciudadSeleccionada ? 'selected' : ''}>${c}</option>`).join('');
      ['regional-ciudad', 'filter-ciudad', 'chk-ciudad', 'reg-ciudad'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = opts;
      });
    } catch (e) { console.error('loadCiudades', e); }
  }

  cambiarCiudad(ciudad) {
    this.ciudadSeleccionada = ciudad;
    localStorage.setItem('ml_ciudad', ciudad);
    if (this.currentPage === 'catalogo') this.filterProducts();
  }

  // ==================== HOME ====================
  async loadHome() {
    try {
      const { productos } = await api.getProducts({ destacados: 1, limite: 8 });
      document.getElementById('featured-products').innerHTML = productos.map(p => this.productCardHTML(p)).join('');
      this.renderCategories();
    } catch (err) { console.error(err); }
  }

  async renderCategories() {
    try {
      const cats = await api.getCategories();
      this.categories = cats;
      const html = cats.map(c => `<div class="category-card" onclick="app.navigate('catalogo'); document.getElementById('filter-categoria').value=${c.id}; app.filterProducts();"><div class="cat-icon">${c.icono || '📦'}</div><h4>${this.esc(c.nombre)}</h4><p>${this.esc(c.descripcion)}</p></div>`).join('');
      document.getElementById('home-categories').innerHTML = html;
      this.updateCategoryFilters();
    } catch (err) { console.error(err); }
  }

  async loadCategories() { await this.renderCategories(); }

  // ==================== CATÁLOGO ====================
  async loadCatalogo(ofertasOnly = false) {
    document.getElementById('catalogo-title').textContent = ofertasOnly ? '⭐ Productos en Oferta' : 'Todos los Productos';
    await this.filterProducts();
  }

  async filterProducts() {
    try {
      const params = {};
      const cat = document.getElementById('filter-categoria')?.value;
      const buscar = document.getElementById('filter-buscar')?.value;
      const ofertas = document.getElementById('filter-ofertas')?.checked;
      const ciudad = document.getElementById('filter-ciudad')?.value || this.ciudadSeleccionada;
      if (cat) params.categoria_id = cat;
      if (buscar) params.buscar = buscar;
      if (ofertas) params.destacados = '1';
      if (ciudad) params.ciudad = ciudad;
      const data = await api.getProducts(params);
      const productos = data.productos || data;
      const total = data.total || productos.length;
      document.getElementById('catalogo-products').innerHTML = productos.length ? productos.map(p => this.productCardHTML(p)).join('') : '<p style="text-align:center;color:#5A6B7D;padding:40px;">No se encontraron productos</p>';
      document.getElementById('catalogo-count').textContent = `${total} producto${total !== 1 ? 's' : ''}`;
    } catch (err) { this.toast(err.message, 'error'); }
  }

  clearFilters() {
    document.getElementById('filter-categoria').value = '';
    document.getElementById('filter-buscar').value = '';
    document.getElementById('filter-ofertas').checked = false;
    document.getElementById('filter-ciudad').value = '';
    this.filterProducts();
  }

  updateCategoryFilters() {
    const sel = document.getElementById('filter-categoria');
    if (sel) sel.innerHTML = '<option value="">Todas</option>' + this.categories.map(c => `<option value="${c.id}">${c.icono || ''} ${this.esc(c.nombre)}</option>`).join('');
  }

  handleSearch(event) { if (event.key === 'Enter') this.searchProducts(); }
  async searchProducts() {
    const q = document.getElementById('header-search-input').value.trim();
    if (!q) return;
    this.navigate('catalogo');
    document.getElementById('filter-buscar').value = q;
    await this.filterProducts();
  }

  // ==================== PRODUCT DETAIL ====================
  async showProduct(id) {
    try {
      const p = await api.getProduct(id);
      const precio = p.precio_oferta || p.precio;
      const stockClass = p.stock > 10 ? 'stock-ok' : p.stock > 0 ? 'stock-low' : 'stock-out';
      const stockText = p.stock > 10 ? '✅ En stock' : p.stock > 0 ? `⚠️ Quedan ${p.stock}` : '❌ Sin stock';
      const rating = p.rating_promedio ? `<div class="product-rating"><span class="stars">★</span> ${parseFloat(p.rating_promedio).toFixed(1)} (${p.rating_count})</div>` : '';
      const vendedor = p.vendedor_nombre ? `<div class="seller-box"><div class="seller-avatar">${p.vendedor_nombre.charAt(0).toUpperCase()}</div><div><div class="seller-name">${this.esc(p.vendedor_nombre)} ${p.vendedor_verificado ? '<span class="seller-verified">✓ Verificado</span>' : ''}</div><div class="seller-ciudad">📍 ${this.esc(p.ciudad || 'Santa Fe')}</div>${p.tienda_nombre ? `<div style="font-size:0.8rem;color:#6200EE;">🏪 ${this.esc(p.tienda_nombre)}</div>` : ''}</div></div>` : '';
      const envioGratis = p.envio_gratis ? '<div class="stock-info stock-ok">🚚 Envío gratis</div>' : '';

      document.getElementById('product-detail').innerHTML = `
        <div class="product-detail-img">${p.imagen_url ? `<img src="${p.imagen_url}" alt="${this.esc(p.nombre)}" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius);">` : '📦'}</div>
        <div class="product-detail-info">
          <p class="category">${this.esc(p.categoria_nombre || 'Sin categoría')}</p>
          <h1>${this.esc(p.nombre)}</h1>
          ${rating}
          <div>${p.precio_oferta ? `<span class="detail-price">$ ${this.fmt(p.precio_oferta)}</span> <span class="detail-original">$ ${this.fmt(p.precio)}</span>` : `<span class="detail-price">$ ${this.fmt(p.precio)}</span>`}</div>
          <div class="stock-info ${stockClass}">${stockText}</div>
          ${envioGratis}
          <p class="description">${this.esc(p.descripcion)}</p>
          ${vendedor}
          ${p.stock > 0 ? `<div class="detail-qty"><button onclick="app.changeDetailQty(-1)">−</button><input type="number" id="detail-qty-input" value="1" min="1" max="${p.stock}"><button onclick="app.changeDetailQty(1)">+</button></div><button class="btn btn-primary btn-lg" onclick="app.addToCartFromDetail(${p.id})">🛒 Agregar al Carrito</button>` : '<button class="btn btn-secondary btn-lg" disabled>Sin stock</button>'}
        </div>`;
      this.navigate('producto');
      this.updateSEO('producto', { product: p });
    } catch (err) { this.toast(err.message, 'error'); }
  }

  changeDetailQty(delta) {
    const input = document.getElementById('detail-qty-input');
    const newVal = parseInt(input.value) + delta;
    if (newVal >= 1 && newVal <= parseInt(input.max)) input.value = newVal;
  }

  async addToCartFromDetail(productId) {
    if (!this.requireAuth()) return;
    const qty = parseInt(document.getElementById('detail-qty-input').value);
    await this.addToCart(productId, qty);
  }

  // ==================== CART ====================
  toggleCart() { document.getElementById('cart-sidebar').classList.toggle('hidden'); document.getElementById('cart-overlay').classList.toggle('hidden'); }

  async addToCart(productId, qty = 1) {
    try { this.cart = await api.addToCart(productId, qty); this.updateCartUI(); this.toast('Producto agregado al carrito', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async updateCartQty(productId, qty) {
    try { if (qty <= 0) { this.cart = await api.removeFromCart(productId); } else { this.cart = await api.updateCartItem(productId, qty); } this.updateCartUI(); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async removeCartItem(productId) {
    try { this.cart = await api.removeFromCart(productId); this.updateCartUI(); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async loadCart() {
    if (!this.user) return;
    try { this.cart = await api.getCart(); this.updateCartUI(); } catch {}
  }

  updateCartUI() {
    const count = this.cart.count || 0;
    document.getElementById('cart-count').textContent = count;
    const itemsEl = document.getElementById('cart-items');
    const footerEl = document.getElementById('cart-footer');
    if (!this.cart.items || this.cart.items.length === 0) {
      itemsEl.innerHTML = '<div class="cart-empty"><p>Tu carrito está vacío</p><button class="btn btn-primary btn-sm" onclick="app.navigate(\'catalogo\'); app.toggleCart();">Ver Productos</button></div>';
      footerEl.classList.add('hidden');
      return;
    }
    footerEl.classList.remove('hidden');
    document.getElementById('cart-total').textContent = `$ ${this.fmt(this.cart.total)}`;
    itemsEl.innerHTML = this.cart.items.map(item => `<div class="cart-item"><div class="cart-item-img">${item.imagen_url ? `<img src="${item.imagen_url}" style="width:100%;height:100%;object-fit:cover;">` : '📦'}</div><div class="cart-item-info"><h4>${this.esc(item.nombre)}</h4><div class="price">$ ${this.fmt(item.precio_final)}</div><div class="cart-item-qty"><button onclick="app.updateCartQty(${item.producto_id}, ${item.cantidad - 1})">−</button><span>${item.cantidad}</span><button onclick="app.updateCartQty(${item.producto_id}, ${item.cantidad + 1})">+</button></div></div><button class="cart-item-remove" onclick="app.removeCartItem(${item.producto_id})">🗑️</button></div>`).join('');
  }

  // ==================== CHECKOUT ====================
  async loadCheckout() {
    if (!this.requireAuth()) return;
    await this.loadCart();
    if (this.user) { document.getElementById('chk-nombre').value = this.user.nombre || ''; document.getElementById('chk-email').value = this.user.email || ''; }
    document.getElementById('checkout-items').innerHTML = this.cart.items.map(item => `<div class="checkout-item"><span>${this.esc(item.nombre)} x${item.cantidad}</span><span>$ ${this.fmt(item.precio_final * item.cantidad)}</span></div>`).join('');
    document.getElementById('checkout-total').textContent = `$ ${this.fmt(this.cart.total)}`;
  }

  async placeOrder() {
    try {
      const data = {
        nombre_cliente: document.getElementById('chk-nombre').value.trim(),
        email_cliente: document.getElementById('chk-email').value.trim(),
        telefono: document.getElementById('chk-telefono').value.trim(),
        direccion_envio: document.getElementById('chk-direccion').value.trim(),
        ciudad: document.getElementById('chk-ciudad').value.trim(),
        codigo_postal: document.getElementById('chk-cp').value.trim(),
        metodo_pago: document.getElementById('chk-pago').value,
        notas: document.getElementById('chk-notas').value.trim()
      };
      if (!data.nombre_cliente || !data.email_cliente || !data.direccion_envio || !data.ciudad) {
        this.toast('Complete los campos obligatorios (*)', 'error'); return;
      }
      const result = await api.checkout(data);
      this.cart = { items: [], total: 0, count: 0 };
      this.updateCartUI();
      document.getElementById('order-confirm-details').innerHTML = `<p><strong>N° de Pedido:</strong> #${result.id}</p><p><strong>Total:</strong> $ ${this.fmt(result.total)}</p>${result.costoEnvio ? `<p><strong>Envío:</strong> $ ${this.fmt(result.costoEnvio)}</p>` : ''}<p><strong>Método de pago:</strong> ${data.metodo_pago}</p>`;
      // Si es Mercado Pago, crear preferencia
      if (data.metodo_pago === 'mercadopago') {
        try {
          const pref = await api.createPaymentPreference(result.id);
          if (pref.init_point && !pref.isDemo) {
            document.getElementById('payment-button-container').innerHTML = `<a href="${pref.init_point}" class="btn btn-primary btn-lg" style="margin:10px;">💳 Pagar con Mercado Pago</a>`;
          } else if (pref.isDemo) {
            document.getElementById('payment-button-container').innerHTML = `<p style="color:#5A6B7D;font-size:0.85rem;margin:10px;">⚠️ Mercado Pago en modo demo. Configurar MP_ACCESS_TOKEN para pagos reales.</p>`;
          }
        } catch (e) { console.error('MP preference error:', e); }
      }
      this.navigate('order-confirm');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  // ==================== MIS PEDIDOS ====================
  async loadMisPedidos() {
    if (!this.requireAuth()) return;
    try {
      const orders = await api.getMyOrders();
      const el = document.getElementById('mis-pedidos-list');
      el.innerHTML = orders.length ? orders.map(o => `<div class="order-card"><div class="order-card-info"><h3>Pedido #${o.id}</h3><p>${this.formatDate(o.fecha_creacion)} · ${o.metodo_pago}</p></div><div class="order-card-right"><div class="total">$ ${this.fmt(o.total)}</div><span class="badge badge-${o.estado}">${o.estado}</span></div></div>`).join('') : '<p style="text-align:center;padding:40px;color:#5A6B7D;">No tenés pedidos todavía</p>';
    } catch (err) { this.toast(err.message, 'error'); }
  }

  // ==================== VENDER ====================
  async loadVender() {
    if (!this.requireAuth()) return;
    const el = document.getElementById('vender-content');
    try {
      const tienda = await api.getMiTienda().catch(() => null);
      if (!tienda || tienda.error) {
        // Formulario crear tienda
        el.innerHTML = `<div style="max-width:600px;margin:30px auto;"><h1>🏪 Abrí tu tienda en Market Litoral</h1><p style="color:#5A6B7D;margin:12px 0 24px;">Vendé tus productos a toda la provincia de Santa Fe.</p>
        <div class="form-group"><label>Nombre de la tienda *</label><input type="text" id="tienda-nombre" placeholder="Ej: Tecnología Rosario"></div>
        <div class="form-group"><label>Descripción</label><textarea id="tienda-desc" rows="3" placeholder="Contá sobre tu negocio..."></textarea></div>
        <div class="form-group"><label>Ciudad</label><select id="tienda-ciudad"><option value="">Seleccionar...</option></select></div>
        <button class="btn btn-primary btn-lg btn-full" onclick="app.crearTienda()">✅ Crear Mi Tienda</button></div>`;
        this.llenarSelectCiudades('tienda-ciudad');
      } else {
        // Dashboard vendedor
        const stats = await api.getVendedorStats().catch(() => ({}));
        const productos = await api.getVendedorProductos().catch(() => []);
        const ordenes = await api.getVendedorOrdenes().catch(() => []);
        el.innerHTML = `
          <div class="section-header"><h2>🏪 ${this.esc(tienda.nombre)}</h2><span class="badge ${tienda.verificada ? 'badge-entregada' : 'badge-pendiente'}">${tienda.verificada ? '✓ Verificada' : 'Pendiente'}</span></div>
          <div class="stats-grid">
            <div class="stat-card"><div class="stat-icon">📦</div><div class="stat-value">${stats.totalProductos || productos.length}</div><div class="stat-label">Productos</div></div>
            <div class="stat-card"><div class="stat-icon">📋</div><div class="stat-value">${stats.totalOrders || 0}</div><div class="stat-label">Ventas</div></div>
            <div class="stat-card"><div class="stat-icon">💰</div><div class="stat-value">$ ${this.fmt(stats.totalRevenue || 0)}</div><div class="stat-label">Ingresos</div></div>
            <div class="stat-card"><div class="stat-icon">⏳</div><div class="stat-value">${stats.pendingOrders || 0}</div><div class="stat-label">Pendientes</div></div>
          </div>
          <div class="admin-section-header"><h3>📦 Mis Productos</h3><button class="btn btn-primary" onclick="app.showVendedorProductModal()">+ Nuevo Producto</button></div>
          <div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Producto</th><th>Precio</th><th>Stock</th><th>Acciones</th></tr></thead><tbody>${productos.map(p => `<tr><td>${p.id}</td><td>${p.imagen_url ? `<img src="${p.imagen_url}" style="width:32px;height:32px;object-fit:cover;border-radius:4px;"> ` : '📦 '}<strong>${this.esc(p.nombre)}</strong></td><td>$ ${this.fmt(p.precio)}</td><td>${p.stock}</td><td class="actions"><button class="btn btn-sm btn-primary" onclick="app.editVendedorProduct(${p.id})">✏️</button><button class="btn btn-sm btn-danger" onclick="app.deleteVendedorProduct(${p.id})">🗑️</button></td></tr>`).join('')}</tbody></table></div>
          <div class="admin-section-header" style="margin-top:30px;"><h3>📋 Ventas Recibidas</h3></div>
          <div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Acción</th></tr></thead><tbody>${ordenes.map(o => `<tr><td>#${o.id}</td><td>${this.formatDate(o.fecha_creacion)}</td><td>${this.esc(o.nombre_cliente)}</td><td>$ ${this.fmt(o.total)}</td><td><span class="badge badge-${o.estado}">${o.estado}</span></td><td>${o.estado === 'pendiente' || o.estado === 'confirmada' ? `<button class="btn btn-sm btn-success" onclick="app.avanzarVendedorOrden(${o.id})">▶</button>` : '-'}</td></tr>`).join('')}</tbody></table></div>`;
      }
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async crearTienda() {
    const data = { nombre: document.getElementById('tienda-nombre').value.trim(), descripcion: document.getElementById('tienda-desc').value.trim(), ciudad: document.getElementById('tienda-ciudad').value };
    if (!data.nombre) { this.toast('El nombre es obligatorio', 'error'); return; }
    try {
      await api.crearTienda(data);
      this.user.rol = 'vendedor';
      this.toast('¡Tienda creada! Ya podés cargar productos', 'success');
      this.loadVender();
    } catch (err) { this.toast(err.message, 'error'); }
  }

  showVendedorProductModal(product = null) {
    const isEdit = !!product;
    document.getElementById('modal-title').textContent = isEdit ? 'Editar Producto' : 'Nuevo Producto';
    document.getElementById('modal-body').innerHTML = `
      <div class="form-group"><label>Imagen</label><div style="display:flex;align-items:center;gap:12px;"><div id="prod-img-preview" style="width:80px;height:80px;background:#f0f0f0;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:2rem;">${isEdit && product.imagen_url ? `<img src="${product.imagen_url}" style="width:100%;height:100%;object-fit:cover;">` : '📦'}</div><div style="flex:1;"><input type="file" id="prod-imagen" accept="image/*" onchange="app.previewProductImage(event)"><input type="hidden" id="prod-imagen-url" value="${isEdit && product.imagen_url ? product.imagen_url : ''}"><small style="color:#999;">JPG, PNG, WEBP. Max 5MB.</small></div></div></div>
      <div class="form-group"><label>Nombre *</label><input type="text" id="prod-nombre" value="${isEdit ? this.esc(product.nombre) : ''}"></div>
      <div class="form-group"><label>Descripción</label><textarea id="prod-descripcion" rows="3">${isEdit ? this.esc(product.descripcion) : ''}</textarea></div>
      <div class="form-row"><div class="form-group"><label>Precio *</label><input type="number" id="prod-precio" step="0.01" value="${isEdit ? product.precio : ''}"></div><div class="form-group"><label>Precio Oferta</label><input type="number" id="prod-oferta" step="0.01" value="${isEdit && product.precio_oferta ? product.precio_oferta : ''}"></div></div>
      <div class="form-row"><div class="form-group"><label>Categoría</label><select id="prod-categoria"><option value="">Sin categoría</option>${this.categories.map(c => `<option value="${c.id}" ${isEdit && product.categoria_id == c.id ? 'selected' : ''}>${c.icono || ''} ${this.esc(c.nombre)}</option>`).join('')}</select></div><div class="form-group"><label>Stock</label><input type="number" id="prod-stock" value="${isEdit ? product.stock : 0}"></div></div>
      <div class="form-row"><div class="form-group"><label>Ciudad</label><select id="prod-ciudad"><option value="">Seleccionar...</option>${this.ciudades.map(c => `<option value="${c}" ${isEdit && product.ciudad === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div><div class="form-group"><label><input type="checkbox" id="prod-envio-gratis" ${isEdit && product.envio_gratis ? 'checked' : ''}> 🚚 Envío gratis</label></div></div>
      <button class="btn btn-innovation btn-sm btn-full" onclick="app.generarDescripcionIA()">✨ Generar descripción con IA</button>`;
    document.getElementById('modal-confirm').onclick = () => this.saveVendedorProduct(product?.id);
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  async saveVendedorProduct(id) {
    const data = {
      nombre: document.getElementById('prod-nombre').value.trim(),
      descripcion: document.getElementById('prod-descripcion').value.trim(),
      precio: parseFloat(document.getElementById('prod-precio').value),
      precio_oferta: document.getElementById('prod-oferta').value ? parseFloat(document.getElementById('prod-oferta').value) : null,
      categoria_id: document.getElementById('prod-categoria').value || null,
      stock: parseInt(document.getElementById('prod-stock').value),
      ciudad: document.getElementById('prod-ciudad').value,
      envio_gratis: document.getElementById('prod-envio-gratis').checked ? 1 : 0,
      imagen_url: document.getElementById('prod-imagen-url').value || null
    };
    if (!data.nombre || isNaN(data.precio)) { this.toast('Nombre y precio son obligatorios', 'error'); return; }
    try {
      if (id) await api.updateVendedorProducto(id, data); else await api.createVendedorProducto(data);
      this.closeModal(); this.loadVender();
      this.toast(id ? 'Producto actualizado' : 'Producto creado', 'success');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async editVendedorProduct(id) {
    try { const p = await api.getProduct(id); this.showVendedorProductModal(p); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async deleteVendedorProduct(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    try { await api.deleteVendedorProducto(id); this.loadVender(); this.toast('Producto eliminado', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async avanzarVendedorOrden(id) {
    const states = ['pendiente', 'confirmada', 'enviada', 'entregada'];
    try {
      const orden = await api.getAdminOrder(id);
      const idx = states.indexOf(orden.estado);
      if (idx < states.length - 1) { const next = states[idx + 1]; await api.updateVendedorOrdenStatus(id, next); this.loadVender(); this.toast(`Orden #${id} → ${next}`, 'success'); }
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async generarDescripcionIA() {
    const nombre = document.getElementById('prod-nombre').value.trim();
    if (!nombre) { this.toast('Ingresá el nombre primero', 'error'); return; }
    this.toast('Generando descripción con IA...', 'info');
    try {
      const cat = this.categories.find(c => c.id == document.getElementById('prod-categoria').value);
      const result = await api.generarDescripcion({ nombre, categoria: cat?.nombre || '', caracteristicas: document.getElementById('prod-descripcion').value });
      if (result.content) document.getElementById('prod-descripcion').value = result.content;
      this.toast('Descripción generada', 'success');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  // ==================== AUTH ====================
  requireAuth() { if (!this.user) { this.navigate('auth'); return false; } return true; }

  showAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
  }

  async handleLogin(event) {
    event.preventDefault();
    try {
      const result = await api.login(document.getElementById('login-email').value.trim(), document.getElementById('login-password').value);
      api.setToken(result.token); this.user = result.user; this.updateUserUI(); await this.loadCart(); this.navigate('home');
      this.toast(`¡Bienvenido ${this.user.nombre}!`, 'success');
    } catch (err) { document.getElementById('login-error').textContent = err.message; document.getElementById('login-error').classList.remove('hidden'); }
  }

  async handleRegister(event) {
    event.preventDefault();
    try {
      const result = await api.register({ nombre: document.getElementById('reg-nombre').value.trim(), email: document.getElementById('reg-email').value.trim(), password: document.getElementById('reg-password').value, ciudad: document.getElementById('reg-ciudad').value });
      api.setToken(result.token); this.user = result.user; this.updateUserUI(); this.navigate('home');
      this.toast('¡Cuenta creada exitosamente!', 'success');
    } catch (err) { document.getElementById('register-error').textContent = err.message; document.getElementById('register-error').classList.remove('hidden'); }
  }

  handleLogout() {
    api.setToken(null); this.user = null; this.cart = { items: [], total: 0, count: 0 };
    this.updateUserUI(); this.loadHome(); this.updateCartUI(); this.navigate('home');
  }

  updateUserUI() {
    const el = document.getElementById('user-actions');
    if (this.user) {
      const isAdmin = this.user.rol === 'admin';
      const isVendedor = this.user.rol === 'vendedor';
      el.innerHTML = `<div style="display:flex;align-items:center;gap:8px;"><span style="font-size:0.85rem;font-weight:600;color:white;">${this.esc(this.user.nombre)}</span>${isVendedor ? '<button class="btn btn-sm btn-innovation" onclick="app.navigate(\'vender\')">Mi Tienda</button>' : ''}${isAdmin ? '<button class="btn btn-sm btn-innovation" onclick="app.navigate(\'admin\')">Admin</button>' : ''}<button class="btn btn-sm btn-secondary" onclick="app.handleLogout()">Salir</button></div>`;
    } else {
      el.innerHTML = `<button class="btn btn-primary btn-sm" onclick="app.navigate('auth')">Ingresar</button>`;
    }
  }

  // ==================== CHAT IA ====================
  async enviarChat() {
    const input = document.getElementById('chat-input');
    const mensaje = input.value.trim();
    if (!mensaje) return;
    document.getElementById('chat-messages').innerHTML += `<div class="chat-msg user">${this.esc(mensaje)}</div>`;
    input.value = '';
    const msgContainer = document.getElementById('chat-messages');
    msgContainer.innerHTML += `<div class="chat-msg bot" id="chat-loading">⏳ Escribiendo...</div>`;
    msgContainer.scrollTop = msgContainer.scrollHeight;
    try {
      const contexto = this.user ? { ciudad: this.user.ciudad } : {};
      const result = await api.chatSoporte(mensaje, contexto);
      document.getElementById('chat-loading').textContent = result.content || 'Lo siento, no pude procesar tu consulta.';
    } catch (err) {
      document.getElementById('chat-loading').textContent = 'Error: ' + err.message;
    }
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  // ==================== ADMIN ====================
  async loadAdmin() {
    if (!this.user || this.user.rol !== 'admin') { this.toast('Acceso denegado', 'error'); this.navigate('home'); return; }
    this.showAdminTab('dashboard');
  }

  showAdminTab(tab) {
    document.querySelectorAll('.admin-nav-item').forEach(i => i.classList.remove('active'));
    event?.target?.classList.add('active');
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.getElementById(`admin-${tab}`).classList.add('active');
    switch (tab) {
      case 'dashboard': this.loadAdminDashboard(); break;
      case 'productos': this.loadAdminProducts(); break;
      case 'categorias': this.loadAdminCategories(); break;
      case 'tiendas': this.loadAdminTiendas(); break;
      case 'ordenes': this.loadAdminOrders(); break;
      case 'usuarios': this.loadAdminUsers(); break;
    }
  }

  async loadAdminDashboard() {
    try {
      const stats = await api.getDashboardStats();
      document.getElementById('stats-grid').innerHTML = `<div class="stat-card"><div class="stat-icon">📦</div><div class="stat-value">${stats.totalProducts || 0}</div><div class="stat-label">Productos</div></div><div class="stat-card"><div class="stat-icon">📋</div><div class="stat-value">${stats.totalOrders}</div><div class="stat-label">Órdenes</div></div><div class="stat-card"><div class="stat-icon">💰</div><div class="stat-value">$ ${this.fmt(stats.totalRevenue)}</div><div class="stat-label">Ingresos</div></div><div class="stat-card"><div class="stat-icon">⏳</div><div class="stat-value">${stats.pendingOrders}</div><div class="stat-label">Pendientes</div></div>`;
      const orders = await api.getAdminOrders();
      document.getElementById('dashboard-orders').innerHTML = orders.length ? `<table class="data-table"><thead><tr><th>ID</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th></tr></thead><tbody>${orders.slice(0, 5).map(o => `<tr><td>#${o.id}</td><td>${this.formatDate(o.fecha_creacion)}</td><td>${this.esc(o.nombre_cliente)}</td><td>$ ${this.fmt(o.total)}</td><td><span class="badge badge-${o.estado}">${o.estado}</span></td></tr>`).join('')}</tbody></table>` : '<p style="padding:20px;text-align:center;color:#5A6B7D;">No hay órdenes todavía</p>';
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async loadAdminProducts() {
    try {
      const productos = await api.getAdminProducts();
      document.getElementById('admin-productos-body').innerHTML = productos.map(p => `<tr><td>${p.id}</td><td>${p.imagen_url ? `<img src="${p.imagen_url}" style="width:32px;height:32px;object-fit:cover;border-radius:4px;"> ` : '📦 '}<strong>${this.esc(p.nombre)}</strong></td><td>${this.esc(p.vendedor_nombre || '-')}</td><td>${this.esc(p.categoria_nombre || '-')}</td><td>$ ${this.fmt(p.precio)}</td><td>${p.stock}</td><td class="actions"><button class="btn btn-sm btn-danger" onclick="app.deleteProductConfirm(${p.id})">🗑️</button></td></tr>`).join('');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async loadAdminCategories() {
    try {
      const cats = await api.getCategories();
      document.getElementById('admin-categorias-body').innerHTML = cats.map(c => `<tr><td>${c.id}</td><td style="font-size:1.5rem;">${c.icono || '📦'}</td><td><strong>${this.esc(c.nombre)}</strong></td><td>${this.esc(c.descripcion)}</td><td class="actions"><button class="btn btn-sm btn-primary" onclick="app.editCategory(${c.id}, '${this.esc(c.nombre)}', '${this.esc(c.descripcion)}', '${c.icono || ''}')">✏️</button><button class="btn btn-sm btn-danger" onclick="app.deleteCategoryConfirm(${c.id})">🗑️</button></td></tr>`).join('');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async loadAdminTiendas() {
    try {
      const res = await fetch('/api/admin/tiendas', { headers: api.getHeaders() });
      const tiendas = res.ok ? await res.json() : [];
      document.getElementById('admin-tiendas-body').innerHTML = tiendas.length ? tiendas.map(t => `<tr><td>${t.id}</td><td><strong>${this.esc(t.nombre)}</strong></td><td>${this.esc(t.vendedor_nombre || '-')}</td><td>${this.esc(t.ciudad || '-')}</td><td><span class="badge ${t.verificada ? 'badge-entregada' : 'badge-pendiente'}">${t.verificada ? 'Verificada' : 'Pendiente'}</span></td><td class="actions"><button class="btn btn-sm btn-success" onclick="app.verificarTienda(${t.id})">✓</button></td></tr>`).join('') : '<tr><td colspan="6" style="text-align:center;padding:20px;color:#5A6B7D;">No hay tiendas</td></tr>';
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async verificarTienda(id) {
    try { await fetch(`/api/admin/tiendas/${id}/verify`, { method: 'PUT', headers: api.getHeaders() }); this.loadAdminTiendas(); this.toast('Tienda verificada', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async loadAdminOrders() {
    try {
      const estado = document.getElementById('admin-filter-estado').value;
      const orders = await api.getAdminOrders(estado ? { estado } : {});
      document.getElementById('admin-ordenes-body').innerHTML = orders.map(o => `<tr><td>#${o.id}</td><td>${this.formatDate(o.fecha_creacion)}</td><td>${this.esc(o.nombre_cliente)}</td><td><strong>$ ${this.fmt(o.total)}</strong></td><td><span class="badge badge-${o.estado}">${o.estado}</span></td><td class="actions"><button class="btn btn-sm btn-primary" onclick="app.showAdminOrder(${o.id})">👁️</button><button class="btn btn-sm btn-success" onclick="app.updateOrderStatusConfirm(${o.id})" ${o.estado === 'entregada' ? 'disabled' : ''}>▶</button></td></tr>`).join('');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  async showAdminOrder(id) {
    try {
      const o = await api.getAdminOrder(id);
      document.getElementById('order-modal-body').innerHTML = `<div style="display:flex;gap:20px;margin-bottom:20px;"><div style="flex:1"><strong>Pedido #${o.id}</strong><br>${this.formatDate(o.fecha_creacion)}<br><span class="badge badge-${o.estado}">${o.estado}</span></div><div style="flex:1"><strong>Cliente:</strong><br>${this.esc(o.nombre_cliente)}<br>${this.esc(o.email_cliente)}<br>${this.esc(o.telefono || '-')}</div><div style="flex:1"><strong>Envío:</strong><br>${this.esc(o.direccion_envio)}<br>${this.esc(o.ciudad)} ${this.esc(o.codigo_postal)}</div></div><table class="data-table"><thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th>Subtotal</th></tr></thead><tbody>${o.items.map(i => `<tr><td>${this.esc(i.nombre_producto)}</td><td>$ ${this.fmt(i.precio_unitario)}</td><td>${i.cantidad}</td><td>$ ${this.fmt(i.subtotal)}</td></tr>`).join('')}</tbody></table><div style="text-align:right;margin-top:16px;font-size:1.2rem;"><strong>Total: $ ${this.fmt(o.total)}</strong></div>${o.notas ? `<p style="margin-top:12px;color:#5A6B7D;"><strong>Notas:</strong> ${this.esc(o.notas)}</p>` : ''}`;
      document.getElementById('order-modal-overlay').classList.remove('hidden');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  closeOrderModal() { document.getElementById('order-modal-overlay').classList.add('hidden'); }

  async updateOrderStatusConfirm(id) {
    const states = ['pendiente', 'confirmada', 'enviada', 'entregada'];
    try { const order = await api.getAdminOrder(id); const idx = states.indexOf(order.estado); if (idx < states.length - 1) { const next = states[idx + 1]; await api.updateOrderStatus(id, next); this.loadAdminOrders(); this.toast(`Orden #${id} → ${next}`, 'success'); } }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async loadAdminUsers() {
    try {
      const users = await api.getUsers();
      document.getElementById('admin-usuarios-body').innerHTML = users.map(u => `<tr><td>${u.id}</td><td>${this.esc(u.email)}</td><td>${this.esc(u.nombre)}</td><td><span class="badge badge-${u.rol === 'admin' ? 'entregada' : u.rol === 'vendedor' ? 'confirmada' : 'pendiente'}">${u.rol}</span></td><td>${this.esc(u.ciudad || '-')}</td><td class="actions"><button class="btn btn-sm btn-primary" onclick="app.editUser(${u.id}, '${this.esc(u.email)}', '${this.esc(u.nombre)}', '${u.rol}')">✏️</button><button class="btn btn-sm btn-danger" onclick="app.deleteUserConfirm(${u.id})">🗑️</button></td></tr>`).join('');
    } catch (err) { this.toast(err.message, 'error'); }
  }

  showUserModal(user = null) {
    const isEdit = !!user;
    document.getElementById('modal-title').textContent = isEdit ? 'Editar Usuario' : 'Nuevo Usuario';
    document.getElementById('modal-body').innerHTML = `<div class="form-group"><label>Nombre *</label><input type="text" id="user-nombre" value="${isEdit ? this.esc(user.nombre) : ''}"></div><div class="form-group"><label>Email *</label><input type="email" id="user-email" value="${isEdit ? this.esc(user.email) : ''}"></div><div class="form-group"><label>${isEdit ? 'Nueva Contraseña' : 'Contraseña *'}</label><input type="password" id="user-password"></div><div class="form-group"><label>Rol</label><select id="user-rol"><option value="cliente" ${isEdit && user.rol === 'cliente' ? 'selected' : ''}>Cliente</option><option value="vendedor" ${isEdit && user.rol === 'vendedor' ? 'selected' : ''}>Vendedor</option><option value="admin" ${isEdit && user.rol === 'admin' ? 'selected' : ''}>Admin</option></select></div>`;
    document.getElementById('modal-confirm').onclick = () => this.saveUser(user);
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  async saveUser(user) {
    const data = { nombre: document.getElementById('user-nombre').value.trim(), email: document.getElementById('user-email').value.trim(), password: document.getElementById('user-password').value, rol: document.getElementById('user-rol').value };
    if (!data.nombre || !data.email) { this.toast('Nombre y email obligatorios', 'error'); return; }
    try { if (user) await api.updateUser(user.id, data); else await api.createUser(data); this.closeModal(); this.loadAdminUsers(); this.toast(user ? 'Usuario actualizado' : 'Usuario creado', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  editUser(id, email, nombre, rol) { this.showUserModal({ id, email, nombre, rol }); }

  async deleteUserConfirm(id) {
    if (!confirm('¿Eliminar este usuario?')) return;
    try { await api.deleteUser(id); this.loadAdminUsers(); this.toast('Usuario eliminado', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  showCategoryModal(cat = null) {
    const isEdit = !!cat;
    document.getElementById('modal-title').textContent = isEdit ? 'Editar Categoría' : 'Nueva Categoría';
    document.getElementById('modal-body').innerHTML = `<div class="form-group"><label>Icono (emoji)</label><input type="text" id="cat-icono" value="${isEdit ? cat.icono : '📦'}" maxlength="2"></div><div class="form-group"><label>Nombre *</label><input type="text" id="cat-nombre" value="${isEdit ? this.esc(cat.nombre) : ''}"></div><div class="form-group"><label>Descripción</label><input type="text" id="cat-descripcion" value="${isEdit ? this.esc(cat.descripcion) : ''}"></div>`;
    document.getElementById('modal-confirm').onclick = () => this.saveCategory(cat);
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  async saveCategory(cat) {
    const data = { nombre: document.getElementById('cat-nombre').value.trim(), descripcion: document.getElementById('cat-descripcion').value.trim(), icono: document.getElementById('cat-icono').value.trim() || '📦' };
    if (!data.nombre) { this.toast('El nombre es obligatorio', 'error'); return; }
    try { if (cat) await api.updateCategory(cat.id, data); else await api.createCategory(data); this.closeModal(); this.loadAdminCategories(); await this.loadCategories(); this.toast(cat ? 'Categoría actualizada' : 'Categoría creada', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  editCategory(id, nombre, descripcion, icono) { this.showCategoryModal({ id, nombre, descripcion, icono }); }

  async deleteCategoryConfirm(id) {
    if (!confirm('¿Eliminar esta categoría?')) return;
    try { await api.deleteCategory(id); this.loadAdminCategories(); this.toast('Categoría eliminada', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async deleteProductConfirm(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    try { await api.deleteProduct(id); this.loadAdminProducts(); this.toast('Producto eliminado', 'success'); }
    catch (err) { this.toast(err.message, 'error'); }
  }

  async previewProductImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => { document.getElementById('prod-img-preview').innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;">`; };
    reader.readAsDataURL(file);
    try {
      const formData = new FormData();
      formData.append('imagen', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Error subiendo imagen');
      const data = await res.json();
      document.getElementById('prod-imagen-url').value = data.url;
    } catch { this.toast('Error al subir imagen', 'error'); }
  }

  // ==================== MODALS & UI ====================
  closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); }

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  // ==================== SEO ====================
  updateSEO(page, data = {}) {
    const BASE = 'https://www.marketlitoral.com.ar';
    const titles = { home: 'Market Litoral - Marketplace de Santa Fe | Comprá y Vendé Online', catalogo: 'Catálogo - Market Litoral', producto: data.product ? `${data.product.nombre} | Market Litoral` : 'Producto | Market Litoral', checkout: 'Finalizar Compra - Market Litoral', auth: 'Ingresar - Market Litoral', vender: 'Vender en Market Litoral', admin: 'Admin - Market Litoral' };
    document.title = titles[page] || titles.home;
    this.setMeta('robots', page === 'admin' ? 'noindex, nofollow' : 'index, follow');
    if (page === 'producto' && data.product) { this.setLink('canonical', `${BASE}/producto/${data.product.id}`); }
  }

  setMeta(name, content) { let el = document.querySelector(`meta[name="${name}"]`); if (el) el.setAttribute('content', content); }
  setLink(rel, href) { let el = document.querySelector(`link[rel="${rel}"]`); if (el) el.setAttribute('href', href); }

  // ==================== HELPERS ====================
  productCardHTML(p) {
    const precio = p.precio_oferta || p.precio;
    const badges = [];
    if (p.precio_oferta) badges.push('<span class="product-badge">OFERTA</span>');
    if (p.destacado && !p.precio_oferta) badges.push('<span class="product-badge featured">⭐</span>');
    if (p.envio_gratis) badges.push('<span class="product-badge envio-gratis">🚚 Gratis</span>');
    const rating = p.rating_promedio ? `<div class="product-rating"><span class="stars">★</span> ${parseFloat(p.rating_promedio).toFixed(1)}</div>` : '';
    const vendedor = p.vendedor_nombre ? `<p class="product-vendedor">🏪 ${this.esc(p.vendedor_nombre)}</p>` : '';
    return `<div class="product-card" onclick="app.showProduct(${p.id})"><div class="product-img">${p.imagen_url ? `<img src="${p.imagen_url}" alt="${this.esc(p.nombre)}" style="width:100%;height:100%;object-fit:cover;">` : '📦'}${badges.join('')}</div><div class="product-info"><p class="product-category">${this.esc(p.categoria_nombre || '')}</p><h3 class="product-name">${this.esc(p.nombre)}</h3>${vendedor}${rating}<div class="product-price"><span class="current">$ ${this.fmt(precio)}</span>${p.precio_oferta ? `<span class="original">$ ${this.fmt(p.precio)}</span>` : ''}</div><button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); app.addToCart(${p.id})">🛒 Agregar</button></div></div>`;
  }

  fmt(n) { return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0); }
  esc(s) { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
  formatDate(d) { if (!d) return ''; try { return new Date(d.replace(' ', 'T')).toLocaleDateString('es-AR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return d; } }

  llenarSelectCiudades(selectId) {
    const el = document.getElementById(selectId);
    if (el) el.innerHTML = '<option value="">Seleccionar...</option>' + this.ciudades.map(c => `<option value="${c}">${c}</option>`).join('');
  }
}

// ==================== INIT ====================
const app = new App();
document.addEventListener('DOMContentLoaded', () => app.init());