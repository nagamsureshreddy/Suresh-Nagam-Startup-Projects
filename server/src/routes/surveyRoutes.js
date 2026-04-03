import express from 'express';
import { Survey, SurveyResponse } from '../models/Survey.js';
import { Restaurant } from '../models/Restaurant.js';

const router = express.Router();

// GET /api/surveys/:restaurantId
router.get('/surveys/:restaurantId', async (req, res) => {
  const { restaurantId } = req.params;

  try {
    const restaurant =
      (await Restaurant.findById(restaurantId)) ||
      (await Restaurant.findOne({ slug: restaurantId }));

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const survey = await Survey.findOne({ restaurant: restaurant._id });
    if (!survey) {
      return res.json({ restaurant, survey: null });
    }

    res.json({ restaurant, survey });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: 'Failed to load survey' });
  }
});

// POST /api/surveys/:restaurantId/submit
router.post('/surveys/:restaurantId/submit', async (req, res) => {
  const { restaurantId } = req.params;
  const { answers } = req.body;

  try {
    const restaurant =
      (await Restaurant.findById(restaurantId)) ||
      (await Restaurant.findOne({ slug: restaurantId }));

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const survey = await Survey.findOne({ restaurant: restaurant._id });
    if (!survey) {
      return res.status(400).json({ message: 'Survey not configured for this restaurant' });
    }

    const response = await SurveyResponse.create({
      restaurant: restaurant._id,
      survey: survey._id,
      answers: answers || []
    });

    res.status(201).json({ response });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: 'Failed to submit survey' });
  }
});

export default router;

