import mongoose from 'mongoose'

const surveySchema = new mongoose.Schema({
  restaurantId: { type: String, required: true, index: true },
  questions: [{ type: String }],
  responses: [{
    answers: mongoose.Schema.Types.Mixed,
    submittedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true })

export default mongoose.model('Survey', surveySchema)
