import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    provider: { type: String, default: 'local' },
    contextUsed: { type: Boolean, default: false },
    suggestedAction: { type: mongoose.Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, default: 'Focus Coaching Session', maxlength: 120 },
    personality: {
      type: String,
      enum: ['blunt_coach', 'sarcastic_cat', 'calm_mentor', 'drill_sergeant'],
      default: 'blunt_coach'
    },
    messages: { type: [messageSchema], default: [] },
    lastActiveAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

aiConversationSchema.index({ userId: 1, lastActiveAt: -1 });

export const AIConversationModel =
  mongoose.models.AIConversation || mongoose.model('AIConversation', aiConversationSchema);
