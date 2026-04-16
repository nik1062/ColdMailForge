const mongoose = require('mongoose');

const emailHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  body: {
    type: String,
    required: true
  },
  emailType: {
    type: String,
    enum: ['cold_email', 'follow_up'],
    default: 'cold_email'
  },
  inputs: {
    targetPersona: String,
    companyName: String,
    industry: String,
    painPoint: String,
    offer: String,
    valueProp: String,
    cta: String,
    tone: String,
    emailLength: String,
    prospectName: String,
    role: String,
    linkedinBio: String,
    campaignGoal: String
  },
  followUps: [{
    subject: String,
    body: String,
    dayNumber: Number
  }]
}, { timestamps: true });

emailHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('EmailHistory', emailHistorySchema);
