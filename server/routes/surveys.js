import express from 'express'
import Survey from '../models/Survey.js'

const router = express.Router()

// Get survey for a restaurant
router.get('/:restaurantId', async (req, res) => {
  try {
    const survey = await Survey.findOne({ restaurantId: req.params.restaurantId })
    if (!survey) return res.status(404).json({ message: 'No survey found' })
    res.json(survey)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Submit survey response
router.post('/:restaurantId/submit', async (req, res) => {
  try {
    const survey = await Survey.findOne({ restaurantId: req.params.restaurantId })
    if (!survey) return res.status(404).json({ message: 'Survey not found' })
    survey.responses.push({ answers: req.body.answers })
    await survey.save()
    res.json({ message: 'Survey submitted successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

export default router
