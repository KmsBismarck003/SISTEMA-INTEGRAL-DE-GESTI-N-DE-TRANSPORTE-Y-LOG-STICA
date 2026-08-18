@echo off
echo ==========================================
echo Iniciando el proyecto SIGLOG...
echo ==========================================

echo [1/4] Iniciando MongoDB en Docker...
docker compose up -d

echo [2/4] Iniciando el Backend (Spring Boot)...
start cmd /k "cd backend && mvnw.cmd spring-boot:run"

echo [3/4] Iniciando el Servicio de Analitica (Python FastAPI)...
start cmd /k "cd analytics && venv\Scripts\python.exe main.py"

echo [4/4] Iniciando el Frontend (Vite)...
start cmd /k "cd frontend && npm run dev"

echo ==========================================
echo ¡Todo se ha iniciado!
echo Las ventanas del backend, analitica y frontend estan abiertas.
echo ==========================================
pause
