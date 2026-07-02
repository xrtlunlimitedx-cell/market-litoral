/**
 * Servicio de Pagos (Mercado Pago)
 * Single Responsibility: Integración con Mercado Pago para procesar pagos
 */

const config = require('../config');
const { AppError } = require('../middleware/errorHandler');

class PaymentService {
  constructor() {
    this.isEnabled = config.mercadopago.isEnabled;
  }

  /**
   * Crear preferencia de pago para checkout pro de Mercado Pago
   */
  async createPreference({ ordenId, items, total, cliente, baseUrl }) {
    if (!this.isEnabled) {
      // Modo demo: devolver URL simulada
      return {
        init_point: `${baseUrl}/checkout/demo?orden=${ordenId}`,
        sandbox_init_point: `${baseUrl}/checkout/demo?orden=${ordenId}`,
        id: `DEMO-${ordenId}`,
        isDemo: true
      };
    }

    try {
      const preference = {
        items: items.map(item => ({
          id: item.producto_id?.toString() || '0',
          title: item.nombre_producto || item.nombre,
          quantity: item.cantidad || 1,
          unit_price: parseFloat(item.precio_unitario || item.precio_final || item.precio),
          currency_id: 'ARS'
        })),
        payer: {
          name: cliente.nombre,
          email: cliente.email
        },
        back_urls: {
          success: `${baseUrl}/checkout/success?orden=${ordenId}`,
          failure: `${baseUrl}/checkout/failure?orden=${ordenId}`,
          pending: `${baseUrl}/checkout/pending?orden=${ordenId}`
        },
        auto_return: 'approved',
        external_reference: ordenId.toString(),
        statement_descriptor: 'MARKET LITORAL'
      };

      // Usar fetch directo a la API REST de Mercado Pago
      const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.mercadopago.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(preference)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new AppError(`Error Mercado Pago: ${err.message || 'desconocido'}`, 500);
      }

      const data = await response.json();
      return {
        init_point: data.init_point,
        sandbox_init_point: data.sandbox_init_point,
        id: data.id
      };
    } catch (err) {
      console.error('MP Error:', err.message);
      throw new AppError('Error al procesar el pago', 500);
    }
  }

  /**
   * Procesar webhook de Mercado Pago
   */
  async processWebhook(data, orderService) {
    try {
      const { type, data: webhookData } = data;

      if (type === 'payment' && webhookData?.id) {
        const paymentId = webhookData.id;

        if (this.isEnabled) {
          const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
            headers: { 'Authorization': `Bearer ${config.mercadopago.accessToken}` }
          });

          if (response.ok) {
            const payment = await response.json();
            const ordenId = payment.external_reference;
            const estado = this.mapPaymentStatus(payment.status);

            await orderService.updatePayment(ordenId, {
              payment_id: paymentId,
              payment_status: payment.status,
              estado
            });

            return { processed: true, ordenId, estado };
          }
        }
      }

      return { processed: false };
    } catch (err) {
      console.error('Webhook error:', err.message);
      throw new AppError('Error procesando webhook', 500);
    }
  }

  mapPaymentStatus(mpStatus) {
    const map = {
      'approved': 'confirmada',
      'pending': 'pendiente',
      'in_process': 'pendiente',
      'rejected': 'cancelada',
      'cancelled': 'cancelada',
      'refunded': 'cancelada',
      'charged_back': 'cancelada'
    };
    return map[mpStatus] || 'pendiente';
  }
}

module.exports = PaymentService;