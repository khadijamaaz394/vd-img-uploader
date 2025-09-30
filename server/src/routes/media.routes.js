const router = require('express').Router();
const mongoose = require('mongoose');
const busboy = require('busboy'); 
const { Types: { ObjectId } } = require('mongoose');
const Media = require('../models/Media');

const conn = mongoose.connection;

// POST req
router.post('/upload', (req, res, next) => {
  try {
    const bb = busboy({ headers: req.headers, limits: { files: 1, fileSize: 1024 * 1024 * 200 } }); // 200 MB
    const bucket = new mongoose.mongo.GridFSBucket(conn.db, { bucketName: 'uploads' });
    let gotFile = false;

    bb.on('file', (name, file, info) => {
      gotFile = true;
      const { filename: originalName, mimeType } = info;
      const filename = `${Date.now()}-${originalName}`;

      const allowed = [
        'image/jpeg','image/png','image/webp','image/gif',
        'video/mp4','video/webm','video/ogg'
      ];
      if (!allowed.includes(mimeType)) {
        file.resume(); 
        const err = new Error(`Unsupported file type: ${mimeType}`);
        err.status = 400;
        return next(err);
      }

      const uploadStream = bucket.openUploadStream(filename, { contentType: mimeType });

      // If file exceeds limits.fileSize then file too large err
      file.on('limit', () => {
        uploadStream.destroy();
        const err = new Error('File too large');
        err.status = 413;
        next(err);
      });

      uploadStream.on('error', next);

      uploadStream.on('finish', async () => {
        try {
          const id = uploadStream.id;
          const files = await bucket.find({ _id: id }).toArray();
          const f = files && files[0];
          if (!f) {
            const err = new Error('Upload completed but file record not found');
            err.status = 500;
            return next(err);
          }
          // Save metadata in media model
          await Media.create({
            _id: f._id,
            filename: f.filename,
            mimetype: f.contentType,
            length: f.length,
            uploadDate: f.uploadDate
          });
          return res.status(201).json({ id: f._id, filename: f.filename, mimetype: f.contentType });
        } catch (e) {
          return next(e);
        }
      });

      file.pipe(uploadStream);
    });

    bb.on('finish', () => {
      if (!gotFile) return res.status(400).json({ error: 'No file found in form field "file"' });
    });

    bb.on('error', next);
    req.pipe(bb);
  } catch (e) {
    next(e);
  }
});

router.get('/stream/:id', async (req, res, next) => {
  try {
    const id = new ObjectId(req.params.id);
    const bucket = new mongoose.mongo.GridFSBucket(conn.db, { bucketName: 'uploads' });

    const files = await bucket.find({ _id: id }).toArray();
    if (!files?.length) return res.status(404).send('Not found');
    const file = files[0];

    const range = req.headers.range;
    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');

    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : file.length - 1;
      const chunkSize = (end - start) + 1;

      res.status(206).set({
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${file.length}`,
        'Content-Length': chunkSize
      });

      const stream = bucket.openDownloadStream(id, { start, end: end + 1 });
      stream.on('error', () => res.sendStatus(404));
      stream.pipe(res);
    } else {
      res.setHeader('Content-Length', file.length);
      const stream = bucket.openDownloadStream(id);
      stream.on('error', () => res.sendStatus(404));
      stream.pipe(res);
    }
  } catch (e) { next(e); }
});

router.get('/media/:id', async (req, res, next) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) return res.sendStatus(404);
    res.json(media);
  } catch (e) { next(e); }
});

router.get('/list', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 200)
    const items = await Media.find().sort({ createdAt: -1 }).limit(limit)
    res.json(items)
  } catch (e) { next(e) }
})

module.exports = router;
