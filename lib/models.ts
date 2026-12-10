import { google } from '@ai-sdk/google';

// Google Gemini free tier, keyed by GOOGLE_GENERATIVE_AI_API_KEY. Flash-Lite for both: gemini-3.5-flash allows only
// 20 free requests a day, and Flash-Lite read the demo photos as accurately once asked to describe before labelling.
export const VISION_MODEL = google('gemini-3.5-flash-lite');
export const TEXT_MODEL = google('gemini-3.5-flash-lite');
