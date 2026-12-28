# FoodStruct deploy image: ek hi container mein website + API.
# Stage 1: React frontend ka production build (DSA default OFF).
# Stage 2: Python backend jo API ke saath frontend/dist bhi serve karta hai.

FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY api.py main.py ./
COPY foodstruct/ ./foodstruct/
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

# Database runtime par data/foodstruct.db mein seed ho jata hai.
RUN mkdir -p data

# Railway apna PORT deta hai; local Docker par default 8000.
CMD uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000}
