# Vertex Deployment Guide

## Option 1: Render (Recommended - Free, Easiest)

### Step 1: Install Git
Download from https://git-scm.com/download/win

### Step 2: Push to GitHub
```bash
cd "c:/Users/Rohit Yadav/Desktop/vertex"
git init
git add .
git commit -m "Initial commit"
git branch -M main
# Create a new repo on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/vertex-app.git
git push -u origin main
```

### Step 3: Deploy on Render
1. Go to https://render.com
2. Sign up with GitHub
3. Click "New +" → "Web Service"
4. Select your GitHub repo
5. Render auto-detects settings from `render.yaml`
6. Click "Create Web Service"
7. Wait 2-3 minutes for deployment

**Live URL:** `https://vertex-app.onrender.com`

---

## Option 2: Firebase (Requires Code Changes)

Firebase Hosting only serves static files. To use Firebase, you need:

1. **Firebase Blaze Plan** (credit card required, pay-as-you-go)
2. **Refactor backend** to Cloud Functions
3. **Replace JSON database** with Firestore

### Setup:
```bash
npm install -g firebase-tools
firebase login
firebase init
# Select: Hosting, Functions, Firestore
firebase deploy
```

---

## Option 3: Railway (Alternative Free Platform)

1. Go to https://railway.app
2. Sign up with GitHub
3. New Project → Deploy from GitHub repo
4. Add environment variables if needed
5. Deploy

---

## Admin Credentials (All Platforms)

| Name | Email | Password |
|---|---|---|
| Rohit Yadav | rohityadav13915@gmail.com | admin123 |
| Sandipto Pal | sandipto.pal@vertex.com | admin123 |
| Arunava Pradhan | arunava.pradhan@vertex.com | admin123 |

## Features Included
- Full-stack Node.js/Express backend
- JWT authentication
- JSON database (persists on Render)
- Razorpay-like payment interface
- Real-time payment updates
- Admin dashboard
- User dashboard
- Order booking system
- Contact & support tickets
- Live chat widget

