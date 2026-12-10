import { google } from '@ai-sdk/google';

// Google Gemini free tier, keyed by GOOGLE_GENERATIVE_AI_API_KEY. Vision agents need image input; text work uses the lighter model.
export const VISION_MODEL = google('gemini-2.5-flash');
export const TEXT_MODEL = google('gemini-2.5-flash-lite');
