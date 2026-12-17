import multer from 'multer';
import path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB per image
const MAX_FILES_COUNT = 10;

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    const error = new Error(
      `Unsupported image format "${file.originalname}". Only PNG, JPG, JPEG, and WebP images are allowed.`
    );
    error.statusCode = 400;
    return cb(error, false);
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_COUNT,
  },
});

/**
 * Middleware to handle multipart product image uploads (up to 10 files on field "images"
 * plus optional single "tryOnImage" transparent PNG overlay).
 * Translates Multer errors into clean 400 Bad Request responses.
 */
export const uploadProductImagesMiddleware = (req, res, next) => {
  const handler = upload.fields([
    { name: 'images', maxCount: MAX_FILES_COUNT },
    { name: 'tryOnImage', maxCount: 1 },
  ]);

  handler(req, res, (err) => {
    if (!err) {
      // Normalize req.files array for existing createProduct/updateProduct logic
      const uploadedFields = req.files || {};
      req.files = uploadedFields.images || [];
      req.tryOnFile = uploadedFields.tryOnImage?.[0] || null;
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400);
        return next(new Error('Image size exceeds the 5MB limit per file.'));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        res.status(400);
        return next(new Error(`You can upload up to ${MAX_FILES_COUNT} images at once.`));
      }
      res.status(400);
      return next(new Error(err.message));
    }

    res.status(err.statusCode || 400);
    return next(err);
  });
};

/**
 * Middleware to handle single profile avatar upload on field "avatar".
 */
export const uploadAvatarMiddleware = (req, res, next) => {
  const handler = upload.single('avatar');

  handler(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400);
        return next(new Error('Profile image size exceeds the 5MB limit.'));
      }
      res.status(400);
      return next(new Error(err.message));
    }

    res.status(err.statusCode || 400);
    return next(err);
  });
};
