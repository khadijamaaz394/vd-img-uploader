const { ObjectId } = require('mongoose').Types;

// GET request by id
router.get('/stream/:id', async (req, res) => {
  const id = new ObjectId(req.params.id);
  const bucket = new mongoose.mongo.GridFSBucket(conn.db, { bucketName: 'uploads' });

  // something to do w/ mimetype and length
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

    res.status(206); 
    res.set({
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${file.length}`,
      'Content-Length': chunkSize
    });

    const downloadStream = bucket.openDownloadStream(id, { start, end: end + 1 });
    downloadStream.on('error', () => res.sendStatus(404));
    downloadStream.pipe(res);
  } else {
    res.setHeader('Content-Length', file.length);
    const downloadStream = bucket.openDownloadStream(id);
    downloadStream.on('error', () => res.sendStatus(404));
    downloadStream.pipe(res);
  }
});

//fills in the details from the media model
router.get('/media/:id', async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) return res.sendStatus(404);
  res.json(media);
});

module.exports = router;
