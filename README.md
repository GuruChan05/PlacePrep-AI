# PlacePrep AI

A full-stack placement preparation platform starter project.

## Stack
- Frontend: React + Vite + JavaScript
- Backend: Python + FastAPI
- Database/Auth/Storage: Supabase (PostgreSQL)
- ML: scikit-learn (TF-IDF resume matching, Random Forest placement prediction, content-based recommendations)
- Voice mock interview: Vapi integration point (add your own credentials)

## Project structure
- `frontend/` React application
- `backend/` FastAPI APIs and ML training/inference code
- `supabase/schema.sql` database schema and initial RLS policies
- `.env.example` templates (copy to `.env` and fill in your credentials)

## Quick start

### 1. Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy Project URL and publishable/anon key into `frontend/.env`.
4. Copy URL and service-role key into `backend/.env`. **Never put the service-role key in the frontend.**

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed.

### 3. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

### 4. Train ML models
```bash
cd backend
python -m app.ml.train
```
The included CSV is **synthetic demo data**. It is suitable for demonstrating the pipeline only, not for real placement decisions. Replace it with permissioned, representative placement data before drawing real conclusions.

### 5. Vapi
Add your Vapi public key and assistant ID to `frontend/.env`, configure the assistant in your Vapi account, and follow `docs/VAPI_SETUP.md`. Do not expose private server/API secrets in browser code.

## Important implementation notes
- Public signup creates student accounts only. Coordinator privileges must be assigned by a trusted administrator.
- Supabase RLS is enabled. Review and test policies before real student data is used.
- Resume matching is a transparent similarity score, not a hiring decision.
- Placement prediction is an experimental estimate, not a guarantee and not suitable as the sole basis for decisions.
- The ML model is not automatically retrained on every signup. Run the training command when you have a reviewed dataset.
