import cloudinary from '../config/cloudinary.js';

const ALLOWED_IMAGE_FORMATS = ['png', 'jpg', 'jpeg', 'webp'];
const TRANSPARENT_FORMATS = new Set(['png', 'webp']);

const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET);
};

const getExtensionFromMimeOrName = (mimetype = '', originalname = '') => {
  const mimeMap = {
    'image/png': 'png',
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
  };
  if (mimeMap[mimetype.toLowerCase()]) {
    return mimeMap[mimetype.toLowerCase()];
  }
  const ext = originalname.split('.').pop()?.toLowerCase();
  return ext || '';
};

/**
 * Upload a product image (Buffer or file path/URL) to Cloudinary.
 * Preserves PNG and WebP alpha transparency and never converts transparent images to JPEG.
 * Does not apply AI background removal or automatic image modifications.
 */
export const uploadProductImageBuffer = (fileBuffer, fileMeta = {}, options = {}) => {
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.'
    );
    err.statusCode = 503;
    return Promise.reject(err);
  }

  const { folder = 'tryon/products', publicId } = options;
  const ext = getExtensionFromMimeOrName(fileMeta.mimetype, fileMeta.originalname);

  const uploadOptions = {
    folder,
    resource_type: 'image',
    allowed_formats: ALLOWED_IMAGE_FORMATS,
  };

  // Preserve alpha channel for PNG and WebP without converting to JPEG or altering pixels
  if (TRANSPARENT_FORMATS.has(ext)) {
    uploadOptions.flags = 'preserve_transparency';
  }

  if (publicId) {
    uploadOptions.public_id = publicId;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error) {
        const uploadErr = new Error(`Cloudinary upload failed: ${error.message}`);
        uploadErr.statusCode = 502;
        return reject(uploadErr);
      }

      resolve({
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height,
      });
    });

    stream.end(fileBuffer);
  });
};

/**
 * Upload a pre-processed transparent product image (PNG or WebP) from a path/URL to Cloudinary.
 * Preserves alpha transparency and does not apply automatic background removal.
 */
export const uploadTransparentProductImage = async (fileSource, options = {}) => {
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const { folder = 'tryon/products', publicId } = options;

  const uploadOptions = {
    folder,
    resource_type: 'image',
    allowed_formats: ALLOWED_IMAGE_FORMATS,
    flags: 'preserve_transparency',
  };

  if (publicId) {
    uploadOptions.public_id = publicId;
  }

  const result = await cloudinary.uploader.upload(fileSource, uploadOptions);

  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
  };
};

/**
 * Upload multiple multer file buffers to Cloudinary.
 * Rolls back already-uploaded assets from this batch if any single upload fails.
 */
export const uploadMultipleProductImages = async (files = [], options = {}) => {
  const uploaded = [];

  try {
    for (const file of files) {
      const result = await uploadProductImageBuffer(file.buffer, file, options);
      uploaded.push(result);
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length > 0) {
      await deleteMultipleImages(uploaded.map((img) => img.publicId));
    }
    throw error;
  }
};

export const deleteImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return null;
  return cloudinary.uploader.destroy(publicId);
};

export const deleteMultipleImages = async (publicIds = []) => {
  const validIds = publicIds.filter(Boolean);
  if (validIds.length === 0 || !isCloudinaryConfigured()) return [];
  return Promise.allSettled(validIds.map((id) => cloudinary.uploader.destroy(id)));
};
