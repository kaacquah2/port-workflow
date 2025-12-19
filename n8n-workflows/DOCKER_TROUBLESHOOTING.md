# Docker Troubleshooting Guide

## Issue: Docker Desktop Not Running

### Error Message
```
unable to get image 'node:18-alpine': error during connect: 
Get "http://%2F%2F.%2Fpipe%2FdockerDesktopLinuxEngine/v1.51/images/node:18-alpine/json": 
open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

### Solution

#### Step 1: Start Docker Desktop

**Windows:**
1. Open Docker Desktop from Start Menu
2. Wait for Docker Desktop to fully start (whale icon in system tray should be steady)
3. Verify it's running: Check system tray for Docker icon

**Alternative - Start via Command Line:**
```powershell
# Start Docker Desktop
Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
```

#### Step 2: Verify Docker is Running

```powershell
# Check Docker status
docker ps

# Should return empty list (no error) if Docker is running
```

#### Step 3: Verify Docker Compose

```powershell
# Check docker-compose version
docker-compose --version

# Or if using newer Docker CLI
docker compose version
```

#### Step 4: Start n8n System

Once Docker is running:

```powershell
# Start the complete workflow system
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f n8n
```

## Common Issues

### Issue 1: Docker Desktop Won't Start

**Symptoms:**
- Docker Desktop icon appears but doesn't start
- Error messages about WSL 2 or Hyper-V

**Solutions:**

1. **Check WSL 2 is installed:**
   ```powershell
   wsl --status
   wsl --update
   ```

2. **Enable Hyper-V (if needed):**
   - Open PowerShell as Administrator
   ```powershell
   Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All
   ```
   - Restart computer

3. **Restart Docker Desktop:**
   - Right-click Docker icon in system tray
   - Select "Restart Docker Desktop"

### Issue 2: Port Already in Use

**Error:**
```
Error: bind: address already in use
```

**Solution:**
```powershell
# Check what's using port 5678
netstat -ano | findstr :5678

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F

# Or change port in docker-compose.yml
```

### Issue 3: Workflows Not Importing

**Check importer logs:**
```powershell
docker-compose logs n8n-workflow-importer
```

**Manually trigger import:**
```powershell
docker-compose run --rm n8n-workflow-importer
```

### Issue 4: Network Connectivity Issues

**If n8n can't reach webapp:**

1. **Verify webapp is running:**
   ```powershell
   # Check if webapp is on port 3000
   netstat -ano | findstr :3000
   ```

2. **Test connectivity from Docker:**
   ```powershell
   docker run --rm --network port-workflow-webapp_n8n_network curlimages/curl curl -v http://host.docker.internal:3000/api/n8n/callback
   ```

3. **Update callback URLs** in workflows to use `host.docker.internal:3000`

## Quick Diagnostic Commands

```powershell
# 1. Check Docker is running
docker ps

# 2. Check Docker Compose
docker-compose --version

# 3. Check n8n container status
docker-compose ps

# 4. Check n8n logs
docker-compose logs n8n

# 5. Check workflow importer logs
docker-compose logs n8n-workflow-importer

# 6. Check Docker networks
docker network ls

# 7. Check Docker volumes
docker volume ls

# 8. Test n8n health
curl http://localhost:5678/healthz
```

## Alternative: Manual Workflow Import

If automatic import fails, you can manually import workflows:

1. **Start n8n only:**
   ```powershell
   docker-compose up -d n8n
   ```

2. **Wait for n8n to be ready:**
   - Open http://localhost:5678
   - Login with admin/admin123

3. **Import workflows manually:**
   - Click "+" or "Add workflow"
   - Click "⋮" menu → "Import from File"
   - Select workflow JSON files from `n8n-workflows/` directory

## Getting Help

If issues persist:

1. **Collect diagnostic information:**
   ```powershell
   # Docker info
   docker info > docker-info.txt
   
   # Docker compose logs
   docker-compose logs > docker-logs.txt
   
   # System info
   systeminfo > system-info.txt
   ```

2. **Check Docker Desktop logs:**
   - Docker Desktop → Troubleshoot → View logs

3. **Restart Docker Desktop:**
   - Right-click Docker icon → Restart Docker Desktop

