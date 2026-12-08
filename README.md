# Anxiety Classifier

Single-page HTML/CSS/JavaScript interface and FastAPI backend using the original trained logistic regression pipeline. Educational demonstration, not a medical diagnostic tool. Inputs are not persisted by the application.

## Render (recommended backend)

1. In the Render dashboard, create a Blueprint from this repository (main). The root render.yaml declares one Free Docker web service, with /health as the health check. Alternatively create a Web Service manually with root directory backend, Docker runtime, Dockerfile ./Dockerfile, Docker context ., Free instance, and health check path /health.
2. Deploy and copy the generated HTTPS onrender.com service origin. Open /health and /docs to verify startup.
3. Deploy the frontend using the Vercel steps below.
4. In the Render service Environment settings, set ALLOWED_ORIGINS to the exact deployed Vercel origin (no trailing slash or path). Save and redeploy. Multiple origins may be comma-separated. The production Vercel origin https://anxiety-classifier.vercel.app is explicitly allowed in the backend.
5. Render Free services sleep after 15 idle minutes; the first request may take about a minute. The frontend checks /health during cold starts and allows up to 120 seconds for a prediction request.

## Northflank (alternative backend)

1. Connect GitHub in Northflank and create a Developer Sandbox project.
2. Create a Combined service from this repository, branch main.
3. Select Dockerfile. Dockerfile path: /backend/Dockerfile. Build context: /backend.
4. Choose one eligible free Sandbox instance; expose port 8000 publicly using HTTP.
5. Leave command override blank. Optional readiness HTTP probe: /health, port 8000.
6. Deploy and copy the generated HTTPS public URL. Check /health and /docs.
7. Set runtime environment variable ALLOWED_ORIGINS to the exact Vercel website origin (no trailing path), then restart/redeploy. Multiple origins can be comma-separated. The production site https://anxiety-classifier.vercel.app is explicitly allowed alongside configured origins; defaults also allow local development.

## Vercel (frontend)

1. Import the same GitHub repository, branch main.
2. Set Root Directory to frontend. Framework preset: Other.
3. Set environment variable API_BASE_URL to the Render (or Northflank) HTTPS origin, without /predict.
4. Build command: node build.mjs. Output directory: dist. No dependencies to install.
5. Deploy. Copy the production URL into the backend service's ALLOWED_ORIGINS.
6. Open the site and submit the form. For preview deployments add their exact origins if needed.

## Local testing

From backend: install requirements with Python 3.13, then run uvicorn main:app --port 8000. To run tests install httpx==0.28.1 and run python -m unittest test_api.

From frontend: run node build.mjs then python -m http.server 3000 --directory dist. Open http://localhost:3000.

Example inputs: Age 24, Occupation Student, Stress 5, Sleep 7, Caffeine 100, Alcohol 0, Diet 7, Activity 3, Family history No, Recent event No. Expected: Lower anxiety score (class 0).

Model target: original anxiety score >= 5 vs below 5. The original saved preprocessing pipeline is used without retraining. Only model and metadata are included; training datasets are not published.
