# Agrosell: Revolutionizing Agriculture with Technology 🌱

Agrogen is a MERN stack project developed by our dedicated team members to address critical challenges faced in the agricultural sector, particularly in facilitating communication between farmers and vendors.

## Problem Statement
Farmers often lack direct access to markets, leading to significant crop wastage, inefficient transaction processes, and price volatility.

## Solution: Agrogen 🌱
Agrogen offers a comprehensive solution to bridge the gap between farmers and markets, empowering stakeholders with innovative tools and insights.

## Key Features
- **Market Insights:** Real-time access to market data enables informed crop decisions across diverse geographical domains.
- **Direct Communication:** Facilitates seamless interaction between farmers and wholesalers, optimizing supply chains.
- **AI Implementation:** Personalized chatbots aid farmers in proactive decision-making and stock allocation.
- **Toll-Free/Booth System:** Simplified registration process enables farmers to update stock details offline.
- **Intermediate Sector:** Introduces private delivery services akin to existing food delivery systems, enhancing logistics.

## Standout Features
- **Regional Language Feature:** Content dynamically adapts based on user location and language preferences, ensuring accessibility.
- **Chatbot:** AI assistant with regional language support for easy onboarding.
- **Payment Gateway:** Utilizes STRIPE for secure transactions.
- **Multi-role Access:** Four login types cater to admins, farmers, vendors, and delivery staff.
- **Geolocation Integration:** Tracks orders in real-time.
- **Backend Logic:** Optimizes stock management based on harvest dates and transportation distances.
- **Authentication:** Implements unique IDs for farmers and vendors.
- **Full Stack Model:** Utilizes MongoDB, Express.js, React.js, and Node.js for seamless integration.
- **Dashboard:** Provides analytical insights into past activities.
- **Crop Planning:** Includes a suggestion feature for crop planning (in progress).

Revolutionizing agriculture through technology with Agrogen! 

## Running locally

From the project root (`Agrogen`), install the dependencies once:

```powershell
npm install
npm install --prefix client
npm install --prefix api
```

Copy `api/.env.example` to `api/.env`, fill in `MONGO_URL` and `JWT_SECRET`,
then start the frontend and API together:

```powershell
npm run dev
```

Set `STRIPE_SECRET_KEY` to enable payments; the API can run without it, but the
payment endpoint will return a configuration error. Keep `.env` files private.
Set `GEMINI_API_KEY` to enable the agricultural AI assistant.

## Deploying to Render

1. In Render, choose **New → Blueprint** and connect
   `https://github.com/Bhartix07/agro`. Keep **Root Directory** blank: the
   repository root contains `render.yaml` and the root `package.json`.
2. Render reads `render.yaml` to create the API web service and static site.
   The frontend build publishes `client/dist`; do not change the publish path
   to `dist`.
3. When prompted, set these private environment values on the API service:
   - `MONGO_URL`: your MongoDB Atlas database connection URI.
   - `GEMINI_API_KEY`: a key created in Google AI Studio. This is only used by
     the API service; never put it in `client` variables, source files, or Git.
   Render generates `JWT_SECRET`, and `GEMINI_MODEL` defaults to
   `gemini-2.5-flash`.
4. Ensure your MongoDB deployment permits connections from the Render API
   service, following MongoDB Atlas network access guidance. Keep database
   credentials private.
5. The configured service URLs are
   `https://bhartix07-agro-api.onrender.com` and
   `https://bhartix07-agro-web.onrender.com`. If Render assigns different URLs,
   update API `FRONTEND_URL` and frontend `VITE_API_URL`, then redeploy.
6. `STRIPE_SECRET_KEY` is optional; add it privately to the API service only if
   payments are enabled.

For one Render **Web Service** that serves both the React app and API at the
same URL, use these service commands instead of the two-service Blueprint:

Live Link:https://agrosell-marketplace.onrender.com


```text
Build Command: npm ci && npm --prefix api ci && npm --prefix client ci --include=dev && npm run build
Start Command: npm start
```

Set `MONGO_URL`, `JWT_SECRET`, and `GEMINI_API_KEY` on that service. Leave
`VITE_API_URL` unset for same-origin API requests, or set it to that service's
own URL. The production client defaults API requests to the current origin.

The API uses the local `api/uploads` folder for uploaded images. Render's
default filesystem is temporary, so newly uploaded files are not guaranteed to
persist across redeploys.
