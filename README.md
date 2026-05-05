# ACC Daily Briefing — Deployment Guide

## What this is
A React web app that generates a daily ACC briefing and lets you copy it into Gmail.
Hosted free on Vercel. Your Anthropic API key stays private on the server.

---

## Deploy in 5 steps (~10 minutes)

### Step 1 — Create a GitHub account (if you don't have one)
Go to https://github.com and sign up for free.

### Step 2 — Upload this project to GitHub
1. Go to https://github.com/new and create a new repository
   - Name it `acc-briefing`
   - Set it to **Private**
   - Click **Create repository**
2. On the next screen, click **uploading an existing file**
3. Drag and drop ALL the files and folders from this project into the uploader
4. Click **Commit changes**

### Step 3 — Create a Vercel account
1. Go to https://vercel.com and click **Sign Up**
2. Choose **Continue with GitHub** — this links your GitHub account

### Step 4 — Deploy the project
1. In Vercel, click **Add New → Project**
2. Find and select your `acc-briefing` repository
3. Click **Deploy** — Vercel auto-detects the Vite setup

### Step 5 — Add your Anthropic API key
1. In Vercel, open your project → **Settings → Environment Variables**
2. Add a new variable:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** your key from https://console.anthropic.com
3. Click **Save**
4. Go to **Deployments** → click the three dots on the latest deploy → **Redeploy**

Your app is now live at `https://acc-briefing-[random].vercel.app`

---

## Local development (optional)

```bash
# Install dependencies
npm install

# Add your API key
cp .env.example .env.local
# Edit .env.local and paste your key

# Run locally
npm run dev
```

---

## Keeping it private

Since this is your personal tool, you may want to restrict access.
The simplest option in Vercel: **Settings → Deployment Protection → Password Protection**
(available on Vercel's free Hobby plan).

---

## Custom domain (optional)

In Vercel: **Settings → Domains → Add** your domain.
E.g. `briefing.yourdomain.com` — Vercel handles the SSL certificate automatically.
