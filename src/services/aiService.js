/**
 * Servicio de IA (GLM 5.2 - Z.AI)
 * Single Responsibility: Agente de soporte, generación de descripciones, moderación
 */

const config = require('../config');
const { AppError } = require('../middleware/errorHandler');

class AiService {
  constructor() {
    this.isEnabled = config.ai.isEnabled;
    this.baseUrl = config.ai.zaiBaseUrl;
    this.apiKey = config.ai.zaiApiKey;
  }

  /**
   * Chat con GLM 5.2 (formato OpenAI-compatible)
   */
  async chat(messages, options = {}) {
    if (!this.isEnabled) {
      return {
        content: '🤖 El agente de IA no está configurado. Para activarlo, configurar ZAI_API_KEY en .env',
        isDemo: true
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: options.model || 'glm-4-plus',
          messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 500
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new AppError(`Error IA: ${err.error?.message || 'desconocido'}`, 500);
      }

      const data = await response.json();
      return {
        content: data.choices[0]?.message?.content || '',
        usage: data.usage
      };
    } catch (err) {
      console.error('AI Error:', err.message);
      throw new AppError('Error en el servicio de IA', 500);
    }
  }

  /**
   * Agente de soporte al cliente
   */
  async soporte(mensajeUsuario, contexto = {}) {
    const systemPrompt = `Eres "Litoral Bot", el asistente virtual de Market Litoral, un marketplace regional de la provincia de Santa Fe, Argentina.
Tu trabajo es ayudar a los clientes con:
- Consultas sobre pedidos, envíos y devoluciones
- Información sobre productos y vendedores
- Problemas con pagos
- Dudas generales sobre la plataforma

Contexto del usuario:
${contexto.ordenId ? `- Pedido actual: #${contexto.ordenId}` : ''}
${contexto.estado ? `- Estado del pedido: ${contexto.estado}` : ''}
${contexto.ciudad ? `- Ciudad: ${contexto.ciudad}` : ''}

Reglas:
- Respondé en español argentino, con tono amable y cercano
- Sé conciso pero completo
- Si no sabés algo, derivá a soporte humano: ayuda@marketlitoral.com
- No inventes información sobre pedidos específicos`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: mensajeUsuario }
    ];

    return this.chat(messages, { temperature: 0.5, maxTokens: 300 });
  }

  /**
   * Generar descripción de producto para vendedores
   */
  async generarDescripcion({ nombre, categoria, caracteristicas }) {
    const messages = [
      {
        role: 'system',
        content: 'Eres un copywriter experto en e-commerce. Generá descripciones de productos atractivas, persuasivas y optimizadas para SEO. Respondé solo con la descripción, sin texto adicional.'
      },
      {
        role: 'user',
        content: `Generá una descripción de producto para:
Nombre: ${nombre}
Categoría: ${categoria}
Características: ${caracteristicas}

La descripción debe tener entre 100 y 200 palabras, incluir beneficios clave y un llamado a la acción.`
      }
    ];

    return this.chat(messages, { temperature: 0.8, maxTokens: 300 });
  }

  /**
   * Moderación de productos (detectar prohibidos o estafas)
   */
  async moderarProducto({ nombre, descripcion, precio }) {
    const messages = [
      {
        role: 'system',
        content: `Eres un moderador de marketplace. Analizá si un producto cumple las políticas.
Respondé en formato JSON: {"aprobado": true/false, "motivo": "explicación", "categoria_riesgo": "bajo|medio|alto"}
Categorías prohibidas: armas, drogas, medicamentos sin receta, productos falsificados, contenido ilegal.
Precios sospechosamente bajos (90%+ de descuento) = riesgo de estafa.`
      },
      {
        role: 'user',
        content: `Producto: ${nombre}\nDescripción: ${descripcion}\nPrecio: $${precio}`
      }
    ];

    const result = await this.chat(messages, { temperature: 0.2, maxTokens: 200 });
    try {
      return JSON.parse(result.content);
    } catch {
      return { aprobado: true, motivo: 'No se pudo moderar automáticamente', categoria_riesgo: 'bajo' };
    }
  }
}

module.exports = AiService;