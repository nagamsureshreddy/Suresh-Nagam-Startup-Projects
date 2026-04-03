import mongoose from 'mongoose';

const SurveySchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    questions: [
      {
        questionText: { type: String, required: true },
        type: {
          type: String,
          enum: ['rating', 'text', 'yes_no'],
          default: 'rating'
        }
      }
    ]
  },
  { timestamps: true }
);

const SurveyResponseSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
        value: { type: mongoose.Schema.Types.Mixed }
      }
    ]
  },
  { timestamps: true }
);

export const Survey = mongoose.model('Survey', SurveySchema);
export const SurveyResponse = mongoose.model('SurveyResponse', SurveyResponseSchema);

