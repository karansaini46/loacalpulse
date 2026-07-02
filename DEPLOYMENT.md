# LocalPulse Deployment Guide

This guide covers the step-by-step process for deploying the LocalPulse SaaS platform to production using Render, Vercel, Supabase, and other third-party services.

## 1. Prerequisites
Ensure you have active accounts for the following services:
- **Supabase**: PostgreSQL database and authentication.
- **Render**: API and background worker hosting.
- **Vercel**: Next.js frontend hosting.
- **Stripe**: Payment processing and subscriptions.
- **Resend**: Transactional email delivery.
- **Twilio**: SMS notifications.
- **SerpAPI**: Search engine ranking data.
- **Upstash**: Managed Redis (or use Render Redis).

## 2. Supabase Setup
1. Create a new project in the Supabase dashboard.
2. Navigate to Database > Migrations and run your initial schema setup (or run via the CLI).
3. Copy the **Database URL**, **Anon Key**, and **Service Role Key** from your Project Settings > API.

## 3. Render Setup
1. Connect your GitHub repository to Render.
2. Create a new **Web Service** using the `render.yaml` configuration for the API (`localpulse-api`).
3. Create a **Worker Service** for processing BullMQ jobs (use the same repository, but set the start command to run your worker entrypoint).
4. In the Render Dashboard, go to your Web Service settings and generate a **Deploy Hook URL**. Add this URL to your GitHub repository secrets as `RENDER_DEPLOY_HOOK_URL`.

## 4. Vercel Setup
1. Import your GitHub repository into Vercel.
2. Configure the framework preset to Next.js.
3. Ensure the root directory is set correctly if using a monorepo.
4. Set all necessary environment variables in the Vercel dashboard.

## 5. Environment Variables
You must set environment variables across both Render (API) and Vercel (Web).
Refer to `apps/api/.env.production.example` for the complete list of variables required by the API.

## 6. Stripe Configuration
1. Create your products and pricing in the Stripe Dashboard (e.g., Pro Monthly, Agency Monthly).
2. Copy the resulting Price IDs to your environment variables (`STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_AGENCY_MONTHLY`).
3. Set up a Stripe Webhook endpoint pointing to `https://<YOUR_RENDER_API_URL>/api/webhooks/stripe`.
4. Copy the Webhook Signing Secret to `STRIPE_WEBHOOK_SECRET`.

## 7. First Deploy Verification
1. Push your code to the `main` branch to trigger the GitHub Actions pipeline.
2. Monitor the deployment in Render and Vercel.
3. Once deployed, verify the API health check at `https://<YOUR_RENDER_API_URL>/health`. You should receive a 200 OK with a status of `healthy`.
4. Perform a test checkout flow in the web application using Stripe test mode cards (if applicable) or a live low-cost product.

## 8. Monitoring
- Configure Sentry for both the API (Render) and the Web (Vercel) applications to capture unhandled exceptions.
- Add your `SENTRY_DSN` to both environments' variables.

## 9. Custom Domain Setup
1. In Vercel, navigate to Settings > Domains and add your custom domain (e.g., `localpulse.io`).
2. Update your DNS records (A/CNAME) with your domain registrar as instructed by Vercel.
3. In Render, go to your API Web Service > Settings > Custom Domains and add your API subdomain (e.g., `api.localpulse.io`). Update DNS accordingly.

## 10. Rollback Procedure
- **Render**: Navigate to your Web Service > Events, select a previous successful deploy, and click "Rollback to this deploy".
- **Vercel**: Go to your Project > Deployments, click the three dots on a previous successful deployment, and select "Promote to Production".
