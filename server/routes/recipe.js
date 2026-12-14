const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const Item = require('../models/Item');
const { generateRecipe } = require('../services/gemini');

function recipeRoutes(jwtSecret, items = Item, makeRecipe = generateRecipe) {
  const router = express.Router();
  router.post('/recipe', requireAuth(jwtSecret), async (req, res) => {
    try {
      const now = new Date();
      // Keep expired foods visible in the fridge, but never send them for cooking.
      const ingredients = await items.find({
        userId: req.userId,
        used: false,
        expiryDate: { $gt: now, $lte: new Date(now.getTime() + 3 * 86400000) },
      }).select('name quantity -_id').sort({ expiryDate: 1 }).limit(20);
      if (!ingredients.length) {
        return res.status(400).json({ message: 'No unused, unexpired items are expiring within the next 3 days. Add one to try Rescue Recipe.' });
      }
      return res.json(await makeRecipe(ingredients));
    } catch {
      return res.status(500).json({ message: 'Could not generate a recipe right now. Please try again.' });
    }
  });
  return router;
}

module.exports = recipeRoutes;
