const Item = require('../models/Item');
const DAY = 24 * 60 * 60 * 1000;

// Store date-only inputs as the last millisecond of that UTC day.
function parseExpiry(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T23:59:59.999Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function readItem(body, isNew) {
  const { name, category, expiryDate, quantity } = body || {};
  const expires = parseExpiry(expiryDate);
  if (typeof name !== 'string' || typeof category !== 'string' || !expires) return null;
  if (!name.trim() || name.trim().length > 100 || !category.trim() || category.trim().length > 50) return null;
  if ((!isNew || quantity !== undefined) && (!Number.isFinite(quantity) || quantity < 1)) return null;
  return { name: name.trim(), category: category.trim(), expiryDate: expires, quantity: quantity ?? 1 };
}

function createItemController(items = Item) {
  // Centralize async error handling so route handlers stay small.
  function handle(action) {
    return async (req, res) => {
      try {
        await action(req, res);
      } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
          return res.status(400).json({ message: 'Invalid item information.' });
        }
        return res.status(500).json({ message: 'Could not complete the item request. Please try again.' });
      }
    };
  }

  function owned(req) {
    return { _id: req.params.id, userId: req.userId };
  }

  function missing(res) {
    return res.status(404).json({ message: 'Item not found.' });
  }

  return {
    list: handle(async (req, res) => {
      const { search, category } = req.query;
      if ([search, category].some((value) => value !== undefined && (typeof value !== 'string' || value.length > 100))) {
        return res.status(400).json({ message: 'Use a short search term and category.' });
      }
      const filter = { userId: req.userId };
      if (search?.trim()) filter.name = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (category?.trim()) filter.category = category.trim();
      res.json(await items.find(filter).sort({ expiryDate: 1, _id: 1 }));
    }),
    create: handle(async (req, res) => {
      const fields = readItem(req.body, true);
      if (!fields) return res.status(400).json({ message: 'Enter a valid name, category, quantity, and YYYY-MM-DD expiry date.' });
      res.status(201).json(await items.create({ ...fields, userId: req.userId }));
    }),
    update: handle(async (req, res) => {
      const fields = readItem(req.body, false);
      if (!fields) return res.status(400).json({ message: 'Enter a valid name, category, quantity, and YYYY-MM-DD expiry date.' });
      const filter = owned(req);
      const item = await items.findOneAndUpdate({ ...filter, used: false }, { $set: fields }, { new: true, runValidators: true });
      if (item) return res.json(item);
      if (await items.exists(filter)) return res.status(400).json({ message: 'A used item cannot be edited.' });
      return missing(res);
    }),
    remove: handle(async (req, res) => {
      if (!(await items.findOneAndDelete(owned(req)))) return missing(res);
      res.json({ message: 'Item deleted.' });
    }),
    expiring: handle(async (req, res) => {
      // No lower limit: expired items belong on this list too.
      const filter = { userId: req.userId, used: false, expiryDate: { $lte: new Date(Date.now() + 3 * DAY) } };
      res.json(await items.find(filter).sort({ expiryDate: 1, _id: 1 }));
    }),
    markUsed: handle(async (req, res) => {
      const filter = owned(req);
      const now = new Date();
      const item = await items.findOneAndUpdate(
        { ...filter, used: false, expiryDate: { $gt: now } },
        { $set: { used: true, usedAt: now } },
        { new: true, runValidators: true },
      );
      if (item) return res.json(item);
      const existing = await items.findOne(filter);
      if (!existing) return missing(res);
      if (existing.used) return res.json(existing);
      return res.status(400).json({ message: 'Expired items cannot count as food saved.' });
    }),
    stats: handle(async (req, res) => {
      const foodSaved = await items.countDocuments({
        userId: req.userId,
        used: true,
        usedAt: { $type: 'date' },
        $expr: { $lt: ['$usedAt', '$expiryDate'] },
      });
      res.json({ foodSaved });
    }),
  };
}

module.exports = { createItemController };
