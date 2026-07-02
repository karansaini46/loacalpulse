import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().default('8080').transform((v: string) => parseInt(v, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_ANON_KEY: z.string().min(1),
  REDIS_URL: z.string().url().optional(),
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.string().default('6379').transform((v: string) => parseInt(v, 10)),
  REDIS_PASSWORD: z.string().optional(),
  WORKER_CONCURRENCY: z.string().default('10').transform((v: string) => parseInt(v, 10)),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  STRIPE_PRICE_PRO_MONTHLY: z.string().min(1),
  STRIPE_PRICE_AGENCY_MONTHLY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: z.string().email(),
  LOCALPULSE_HMAC_SECRET: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  SERPAPI_KEY: z.string().min(1),
  GOOGLE_PLACES_API_KEY: z.string().min(1),
  YELP_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1),
  LOCALPULSE_CANCEL_SECRET: z.string().min(1).default('development-cancel-secret-key-123'),
  TWILIO_ACCOUNT_SID: z.string().optional().default(''),
  TWILIO_AUTH_TOKEN: z.string().optional().default(''),
  TWILIO_FROM_NUMBER: z.string().optional().default(''),
});

function validateEnv() {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Invalid environment variables:');
      for (const err of error.errors) {
        console.error(`- ${err.path.join('.')}: ${err.message}`);
      }
    } else {
      console.error('Failed to parse environment variables', error);
    }
    process.exit(1);
  }
}

export const env = validateEnv();
