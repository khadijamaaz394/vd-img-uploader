const { Schema, model } = require('mongoose');

const MediaSchema = new Schema({
  filename: { type: String, required: true },
  mimetype: { type: String, required: true }, // specifies if it is -image/png, video/mp4
  length: Number,          // GridFS len , this is in bytes btw
  uploadDate: Date,        // GridFS U.D
  meta: {
    title: String,
    description: String,
    width: Number,
    height: Number,
    duration: Number,      // secs
  }
}, { timestamps: true });

module.exports = model('Media', MediaSchema);
