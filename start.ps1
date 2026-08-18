Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Iniciando el proyecto SIGLOG..." -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

Write-Host "[1/4] Iniciando MongoDB en Docker..." -ForegroundColor Yellow
docker compose up -d

Write-Host "[2/4] Iniciando el Backend (Spring Boot)..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "cd backend && mvnw.cmd spring-boot:run"

Write-Host "[3/4] Iniciando el Servicio de Analitica (Python FastAPI)..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "cd analytics && venv\Scripts\python.exe main.py"

Write-Host "[4/4] Iniciando el Frontend (Vite)..." -ForegroundColor Yellow
Start-Process cmd -ArgumentList "/k", "cd frontend && npm run dev"

Write-Host "==========================================" -ForegroundColor Green
Write-Host "¡Todo se ha iniciado en nuevas ventanas (Backend, Analitica, Frontend)!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
