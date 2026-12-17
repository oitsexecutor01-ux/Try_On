# TRYON Home Appliances E-Commerce — Production Deployment Guide

## 1. Architecture Overview
- **Frontend**: React 19 + Vite + Tailwind CSS (`client/`)
- **Backend**: Node.js + Express 5 + Mongoose (`server/`)
- **Database**: MongoDB Atlas (Replica Set — supports multi-document transactions)
- **Media Storage**: Cloudinary (transparent PNG/WebP preservation)
- **Payments**: Razorpay (HMAC-SHA256 server-side verification) + Cash on Delivery

---

## 2. Production Environment Variables

### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=production
CLIENT_URL=https://your-domain.com,https://www.your-domain.com
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tryon_ecommerce?retryWrites=true&w=majority

JWT_SECRET=<64-char-cryptographically-random-secret>
ADMIN_EMAIL=admin@your-domain.com
ADMIN_PASSWORD=<strong-admin-password>

CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>

RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=<your-live-razorpay-secret>

SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-password>
SMTP_FROM="TRYON Studio" <no-reply@your-domain.com>

STORE_NAME=TRYON Studio Home Appliances Pvt. Ltd.
STORE_ADDRESS=100 Feet Road, Indiranagar, Bengaluru, Karnataka - 560038, India
STORE_GSTIN=29AABCT1234F1Z5
```

### Frontend (`client/.env.production`)
```env
VITE_API_URL=https://api.your-domain.com/api
```

---

## 3. Deploying Backend (Node.js + Express)
1. Provision a Node.js 20+ host (Render, Railway, AWS EC2, or DigitalOcean App Platform).
2. Set all `server/.env` variables in the hosting provider's secret manager.
3. Build/Start command:
   ```bash
   cd server
   npm ci --omit=dev
   npm start
   ```
4. Ensure HTTPS is terminated at the load balancer/reverse proxy (Nginx/Cloudflare) and `NODE_ENV=production` is set so HTTP-only cookies use `Secure` and `SameSite=None`.

---

## 4. Deploying Frontend (React + Vite)
1. Deploy `client/` to Vercel, Netlify, or Cloudflare Pages.
2. Build command: `npm run build`, Output directory: `dist`.
3. Configure SPA fallback rewrite (`/* -> /index.html`, HTTP 200) for React Router routes.
4. Connect your custom domain with HTTPS enabled (Let's Encrypt / Cloudflare SSL).

---

## 5. MongoDB Atlas Setup & Database Backup
1. Create an **M10+** or **M0** cluster on MongoDB Atlas (Replica Set is enabled by default, enabling Mongoose transactions).
2. Restrict Network Access to your backend server's outbound IP(s) and create a least-privilege database user.
3. **Automated Backups**: Enable Atlas Continuous Cloud Backups (or daily snapshots).
4. **Manual Backup (`mongodump`)**:
   ```bash
   mongodump --uri="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tryon_ecommerce" --out="./backups/$(date +%Y-%m-%d)"
   ```
5. **Restore (`mongorestore`)**:
   ```bash
   mongorestore --uri="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tryon_ecommerce" --drop "./backups/2026-12-16/tryon_ecommerce"
   ```

---

## 6. Troubleshooting
- **CORS / Cookies not persisted in production**: Verify `CLIENT_URL` matches the exact HTTPS frontend origin and `VITE_API_URL` uses `https://`.
- **Camera Try Now not opening**: `navigator.mediaDevices.getUserMedia()` requires HTTPS in production (or `localhost` in development).
- **Razorpay signature verification failing**: Ensure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` belong to the same mode (both Test or both Live).
- **Cloudinary transparency lost**: Verify uploaded files are PNG or WebP; the backend uses `flags: 'preserve_transparency'` and never converts PNG/WebP to JPEG.
