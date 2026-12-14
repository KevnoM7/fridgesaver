const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  quantity: { type: Number, default: 1, required: true, min: 1 },
  category: { type: String, required: true, trim: true, maxlength: 50 },
  expiryDate: { type: Date, required: true },
  used: { type: Boolean, default: false },
  // Record when the item was used so stats can compare it with expiry.
  usedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Item', itemSchema);
