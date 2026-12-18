$ErrorActionPreference = 'Stop'

Write-Host "=== StudentManagement Verification Doctor ==="

# 1. Check required Docker containers
$containers = docker ps --filter "name=training-" --format "{{.Names}}|{{.Status}}" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "Docker is unavailable: $containers"
    exit 1
}
Write-Host "Containers:"
$containerList = @($containers | Where-Object { $_ -and $_.Trim().Length -gt 0 })
$containerList | ForEach-Object { Write-Host "  $_" }

foreach ($required in @("training-postgres", "training-backend-dev")) {
    $matched = $containerList | Where-Object { $_ -like "$required|Up*" }
    if (-not $matched) {
        Write-Error "Required container '$required' is not running (expected status starting with 'Up')."
        exit 1
    }
}

# 2. Check backend /actuator/health
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8080/actuator/health" -TimeoutSec 15
    if ($health.status -ne "UP") {
        Write-Error "Backend health status is '$($health.status)', expected 'UP'."
        exit 1
    }
    Write-Host "Backend health: UP (http://localhost:8080/actuator/health)"
} catch {
    Write-Error "Backend health check failed at http://localhost:8080/actuator/health : $($_.Exception.Message)"
    exit 1
}

# 3. Check frontend dev server
try {
    $fe = Invoke-WebRequest -Uri "http://localhost:5173/login" -UseBasicParsing -TimeoutSec 15
    if ($fe.StatusCode -ne 200) {
        Write-Error "Frontend returned HTTP $($fe.StatusCode), expected 200."
        exit 1
    }
    Write-Host "Frontend: HTTP 200 (http://localhost:5173/login)"
} catch {
    Write-Error "Frontend check failed at http://localhost:5173/login : $($_.Exception.Message)"
    exit 1
}

# 4. Check seeded demo auth via Vite proxy (/api -> 8080)
try {
    $loginBody = @{ identifier = "admin"; password = "Demo@1234" } | ConvertTo-Json -Compress
    $loginResp = Invoke-RestMethod -Method Post -Uri "http://localhost:5173/api/v1/auth/login" -ContentType "application/json" -Body $loginBody -TimeoutSec 15
    if (-not $loginResp.accessToken -or $loginResp.user.role -ne "TRAINING_ADMIN") {
        Write-Error "Demo login returned unexpected payload."
        exit 1
    }
    $meResp = Invoke-RestMethod -Method Get -Uri "http://localhost:5173/api/v1/auth/me" -Headers @{ Authorization = "Bearer $($loginResp.accessToken)" } -TimeoutSec 15
    if ($meResp.username -ne "admin") {
        Write-Error "/api/v1/auth/me returned unexpected user '$($meResp.username)'."
        exit 1
    }
    Write-Host "Auth & proxy: OK (admin / TRAINING_ADMIN)"
} catch {
    Write-Error "Demo auth check failed: $($_.Exception.Message)"
    exit 1
}

Write-Host "DOCTOR_OK"
