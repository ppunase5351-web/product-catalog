// Product images stored in MongoDB with GridFS.
// POST /api/images      – admin uploads an image, gets back its URL
// GET  /api/images/:id  – anyone can view an image
const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const router = express.Router();
const { isAdmin } = require('../middleware/auth');

const MAX_SIZE = 2 * 1024 * 1024;   // 2 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// multer reads the uploaded file into memory (req.file.buffer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed'));
  }
});

// GridFS saves files in two collections: images.files and images.chunks
function getBucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'images' });
}

// Save a file buffer in GridFS and return its new id
function saveImage(buffer, filename, contentType) {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(filename, { metadata: { contentType } });
    stream.on('error', reject);
    stream.on('finish', () => resolve(stream.id));
    stream.end(buffer);
  });
}

// Delete an image if the URL points to one of ours (used when a product changes)
async function deleteImageByUrl(url) {
  const match = /^\/api\/images\/([a-f0-9]{24})$/.exec(url || '');
  if (!match) return;                                   // a placeholder or other URL: nothing to delete
  try {
    await getBucket().delete(new mongoose.Types.ObjectId(match[1]));
  } catch (err) {
    // the image was already gone; nothing to do
  }
}

// UPLOAD – POST /api/images (admin only), form field name: "image"
router.post('/', isAdmin, (req, res) => {
  upload.single('image')(req, res, async err => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 2 MB or smaller' : err.message;
      return res.status(400).json({ error: message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Please choose an image' });
    }

    try {
      const id = await saveImage(req.file.buffer, req.file.originalname, req.file.mimetype);
      res.status(201).json({ url: `/api/images/${id}` });
    } catch (e) {
      res.status(500).json({ error: 'Could not save the image' });
    }
  });
});

// VIEW – GET /api/images/:id (everyone)
router.get('/:id', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid image ID' });
  }

  try {
    const id = new mongoose.Types.ObjectId(req.params.id);
    const file = await getBucket().find({ _id: id }).next();
    if (!file) return res.status(404).json({ error: 'Image not found' });

    res.set('Content-Type', (file.metadata && file.metadata.contentType) || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=604800');   // browsers keep it for 7 days

    getBucket().openDownloadStream(id)
      .on('error', () => res.status(404).end())
      .pipe(res);                                          // stream the image to the browser
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
module.exports.saveImage = saveImage;
module.exports.deleteImageByUrl = deleteImageByUrl;
