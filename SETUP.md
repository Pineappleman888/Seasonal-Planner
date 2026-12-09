# WagnerWay — Seasonal Planner Setup & Hosting Guide

**WagnerWay** is already wired up to your free Supabase project (**Family Tradition App**) with database security rules (RLS), live Realtime sync, and a private storage bucket (`season-files`) for photos and recipe PDFs.

---

## 1. Create Your Shared Family Login (10 seconds, zero email-link hassle)
1. Open your Supabase Dashboard → **Authentication → Users**.
2. Click **Add user → Create new user**.
3. Enter a shared family email & password, check **Auto Confirm User**, and click **Create user**.
4. Now on both phones (and your PC), open **Settings (⚙️)** in WagnerWay and tap **Sign In** with that email & password!

---

## 2. Put WagnerWay Online for Free (Pick Either Option)

### Option A: Netlify Drop (Fastest — ~30 seconds)
1. Sign up/in free at **https://app.netlify.com** (so the link stays permanent).
2. Open **https://app.netlify.com/drop** and drag-and-drop this `our-seasons` folder onto the page.
3. Optional: in Netlify **Site configuration → Change site name**, rename it to something nice like `wagnerway.netlify.app`.

### Option B: GitHub Pages (Best for pushing updates anytime via GitHub Desktop)
This folder is already initialized as a Git repository (`main` branch):
1. Open **GitHub Desktop** → **File → Add Local Repository** → select `C:\Users\brand\.gemini\antigravity\scratch\our-seasons`.
2. Click **Publish repository** (keep **Public** for free GitHub Pages — your family data is 100% private inside Supabase behind your login).
3. On GitHub.com, open the repo → **Settings → Pages** → under *Build and deployment*, pick **Deploy from a branch**, select **`main`** and **`/ (root)`**, then click **Save**.
4. About 60 seconds later, your permanent link (`https://<your-username>.github.io/<repo-name>/`) will be live!

---

## 3. Install on Both Phones Like a Real App
* **iPhone (Safari):** Open your live link in Safari → tap **Share** → **Add to Home Screen** → **Add**.
* **Android (Chrome):** Open your live link in Chrome → tap **⋮** → **Install app**.
* Open the **WagnerWay** icon on each phone → tap **⚙️ Settings** → **Sign In** with your shared family email & password. Everything will sync live!

---

## 4. Preview Locally Anytime on Windows
Double-click **`Start-WagnerWay.bat`** inside this folder.
