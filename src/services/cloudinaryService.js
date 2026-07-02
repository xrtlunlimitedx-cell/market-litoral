/**
 * Servicio de Imágenes (Cloudinary)
 * Single Responsibility: Subida y gestión de imágenes en la nube
 */

const config = require('../config');

let cloudinary = null;

if (config.cloudinary.isEnabled) {
  const { v2 } = require('cloudinary');
  v2.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret
  });
  cloudinary = v2;
}

class CloudinaryService {
  constructor() {
    this.isEnabled = config.cloudinary.isEnabled;
  }

  /**
   * Subir imagen desde un buffer (multer memoryStorage)
   */
  async uploadBuffer(buffer, folder = 'market-litoral') {
    if (!this.isEnabled) {
      throw new Error('Cloudinary no configurado. Configurar CLOUDINARY_* en .env');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [
            { width: 800, height: 800, crop: 'limit', quality: 'auto' }
          ]
        },
        (error, result) => {
          if (error) reject(error);
          else resolve({
            url: result.secure_url,
            public_id: result.public_id
          });
        }
      );
      uploadStream.end(buffer);
    });
  }

  /**
   * Eliminar imagen por public_id
   */
  async delete(publicId) {
    if (!this.isEnabled) return { result: 'ok' };
    return cloudinary.uploader.destroy(publicId);
  }
}

module.exports = CloudinaryService;