import express from 'express'
import MenuItem from '../models/MenuItem.js'
import Restaurant from '../models/Restaurant.js'

const router = express.Router()

// Get restaurant and menu by barcode/restaurant ID (for scanned barcode)
router.get('/restaurant/:restaurantId', async (req, res) => {
  try {
    const { restaurantId } = req.params
    const restaurant = await Restaurant.findOne({
      $or: [{ barcodeId: restaurantId }, { _id: restaurantId }],
    })
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' })
    }
    const menuItems = await MenuItem.find({ restaurantId: restaurant.barcodeId })
    res.json({ restaurant, menuItems })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Get menu items for a restaurant
router.get('/:restaurantId/items', async (req, res) => {
  try {
    const menuItems = await MenuItem.find({ restaurantId: req.params.restaurantId })
    res.json(menuItems)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Submit rating for a menu item (optional for later)
router.patch('/items/:itemId/rate', async (req, res) => {
  try {
    const { rating } = req.body
    const item = await MenuItem.findById(req.params.itemId)
    if (!item) return res.status(404).json({ message: 'Item not found' })
    const newCount = item.ratingCount + 1
    const newRating = (item.rating * item.ratingCount + rating) / newCount
    item.rating = newRating
    item.ratingCount = newCount
    await item.save()
    res.json(item)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

export default router
