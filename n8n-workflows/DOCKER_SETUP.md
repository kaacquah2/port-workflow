# Complete n8n Workflow System - Docker Setup Guide

This guide explains how to set up the complete n8n workflow system using Docker.

## Overview

The complete workflow system includes 4 automated workflows that integrate with the port workflow webapp:

1. **Vessel Clearance** - Processes vessel registrations
2. **Cargo Inspection** - Handles cargo inspection workflows
3. **Approval Chain** - Manages approval processes
4. **Customs Clearance** - Processes customs declarations

All workflows are automatically imported when Docker starts.

## Prerequisites

- Docker and Docker Compose installed
- Port 5678 available for n8n
- Webapp running on port 3000 (or update callback URLs)

## Quick Setup

### 1. Start the Complete System

```bash
# Start n8n and auto-import all workflows
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f n8n
docker-compose logs n8n-workflow-importer
```

### 2. Verify Workflows Imported

1. Open n8n UI: http://localhost:5678
2. Login with: `admin` / `admin123`
3. Check "Workflows" tab - you should see 4 workflows:
   - Vessel Clearance Workflow
   - Cargo Inspection Workflow
   - Approval Chain Workflow
   - Customs Clearance Workflow

### 3. Activate Workflows

1. In n8n UI, open each workflow
2. Toggle the "Active" switch (top right)
3. Workflows are now listening for webhook triggers

## Architecture

```
┌─────────────────┐
│   Webapp        │
│   (Port 3000)   │
└────────┬────────┘
         │
         │ Triggers workflows via webhook
         │
         ▼
┌─────────────────┐
│   n8n Docker    │
│   (Port 5678)   │
│                 │
│  ┌───────────┐  │
│  │ Workflows │  │
│  │  (4 total)│  │
│  └─────┬─────┘  │
└────────┼────────┘
         │
         │ Callbacks with updates
         │
         ▼
┌─────────────────┐
│   Webapp        │
│   /api/n8n/     │
│   callback      │
└─────────────────┘
```

## Workflow Details

### Vessel Clearance Workflow

**Trigger**: `POST /api/vessels` (when vessel created)

**Process**:
1. Receives vessel data via webhook
2. Checks vessel type (cargo vs standard)
3. Routes to appropriate processing:
   - Cargo vessels → `cargo_inspection_required`
   - Standard vessels → `standard_review`
4. Calls back to webapp with status update

**Webhook**: `http://localhost:5678/webhook/vessel-clearance`

### Cargo Inspection Workflow

**Trigger**: `POST /api/cargo` or `PATCH /api/cargo?status=inspected`

**Process**:
1. Receives cargo data via webhook
2. Checks if cargo is inspected
3. Checks weight threshold (10,000 kg)
4. Routes to appropriate processing:
   - Heavy cargo (>10,000 kg) → `heavy_cargo_review`
   - Standard cargo → `standard_review`
5. Calls back to webapp with status update

**Webhook**: `http://localhost:5678/webhook/cargo-inspection`

### Approval Chain Workflow

**Trigger**: `POST /api/approvals` (when approval requested)

**Process**:
1. Receives approval data via webhook
2. Checks amount threshold (GH₵100,000)
3. Routes to appropriate processing:
   - High value (>GH₵100,000) → `high_value_approval` (level 2)
   - Standard → `standard_approval` (level 1)
4. Calls back to webapp with status update

**Webhook**: `http://localhost:5678/webhook/approval-chain`

### Customs Clearance Workflow

**Trigger**: `POST /api/customs` (when customs declaration submitted)

**Process**:
1. Receives customs entry data via webhook
2. Checks risk level (high/medium/low)
3. Checks if inspection required
4. Routes to appropriate processing:
   - High risk + inspection required → `inspection_required`
   - High risk only → `review_required`
   - Low/medium risk → `standard_clearance`
5. Calls back to webapp with status update

**Webhook**: `http://localhost:5678/webhook/customs-clearance`

## Configuration

### Environment Variables

The webapp needs these in `.env.local`:

```env
# n8n Docker Local Configuration
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_WEBHOOK_SECRET=e003920e93633583aa3881fd2ff79dfb4bdea
N8N_CALLBACK_SECRET=22c06c0d3bef1c9d4f8e7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d
N8N_API_URL=http://localhost:5678/api/v1
N8N_API_KEY=your-n8n-api-key  # Optional, get from n8n UI → Settings → API
```

### Docker Compose Services

- **n8n**: Main n8n service with health checks
- **n8n-workflow-importer**: One-time service that imports workflows on startup

## Testing the System

### 1. Test Vessel Clearance

```bash
curl -X POST http://localhost:3000/api/vessels \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MV Test Vessel",
    "imoNumber": "1234567",
    "flag": "Ghana",
    "type": "cargo",
    "arrivalDate": "2024-01-20",
    "eta": "2024-01-20T10:00:00"
  }'
```

Check n8n Executions tab to see the workflow run.

### 2. Test Cargo Inspection

```bash
curl -X POST http://localhost:3000/api/cargo \
  -H "Content-Type: application/json" \
  -d '{
    "vesselId": "V001",
    "description": "Test Cargo",
    "type": "import",
    "weight": 15000,
    "containerCount": 5,
    "shipper": "Test Shipper",
    "consignee": "Test Consignee"
  }'
```

### 3. Test Approval Chain

```bash
curl -X POST http://localhost:3000/api/approvals \
  -H "Content-Type: application/json" \
  -d '{
    "type": "payment",
    "referenceId": "INV-001",
    "requestedBy": "user-123",
    "amount": 150000
  }'
```

### 4. Test Customs Clearance

```bash
curl -X POST http://localhost:3000/api/customs \
  -H "Content-Type: application/json" \
  -d '{
    "cargoId": "C001",
    "declarationType": "import",
    "hsCode": "1234.56.78",
    "totalValue": 50000,
    "currency": "GHS"
  }'
```

## Monitoring

### View Workflow Executions

1. Open n8n UI: http://localhost:5678
2. Go to "Executions" tab
3. See all workflow runs with status, timing, and data

### View via API

```bash
# Get all workflows
curl -u admin:admin123 http://localhost:5678/api/v1/workflows

# Get executions
curl -u admin:admin123 http://localhost:5678/api/v1/executions

# Get specific workflow executions
curl -u admin:admin123 "http://localhost:5678/api/v1/executions?workflowId=WORKFLOW_ID"
```

### View via Webapp

```bash
# Get workflows
curl http://localhost:3000/api/n8n/workflows

# Get executions
curl "http://localhost:3000/api/n8n/workflows?executions=true"
```

## Troubleshooting

### Workflows Not Auto-Importing

1. **Check importer logs**:
   ```bash
   docker-compose logs n8n-workflow-importer
   ```

2. **Verify n8n is healthy**:
   ```bash
   docker-compose ps
   # n8n should show "healthy"
   ```

3. **Manually trigger import**:
   ```bash
   docker-compose run --rm n8n-workflow-importer
   ```

### Workflows Not Triggering

1. **Verify workflows are active** in n8n UI
2. **Check webhook URLs** in `.env.local`:
   ```env
   N8N_WEBHOOK_URL=http://localhost:5678/webhook
   ```
3. **Test webhook directly**:
   ```bash
   curl -X POST http://localhost:5678/webhook/vessel-clearance \
     -H "Content-Type: application/json" \
     -d '{"test": true}'
   ```
4. **Check n8n logs**:
   ```bash
   docker-compose logs -f n8n
   ```

### Callbacks Not Working

1. **Verify callback secret** matches in:
   - `.env.local`: `N8N_CALLBACK_SECRET`
   - Workflow JSON files: `x-callback-secret` header
2. **Check callback URL** in workflows uses `host.docker.internal:3000` (not `localhost:3000`)
3. **Verify webapp is running** and accessible
4. **Check webapp logs** for callback errors

### Network Issues

If n8n can't reach the webapp:

1. **Use `host.docker.internal`** instead of `localhost` in callback URLs
2. **Check Docker network**:
   ```bash
   docker network ls
   docker network inspect port-workflow-webapp_app_network
   ```
3. **Verify webapp is on same network** or accessible from Docker

## Maintenance

### Update Workflows

1. Export workflow from n8n UI
2. Update JSON file in `./n8n-workflows/`
3. Restart Docker to re-import:
   ```bash
   docker-compose restart
   ```

### Backup Workflows

```bash
# Backup workflow files
cp -r n8n-workflows n8n-workflows-backup

# Backup n8n data volume
docker run --rm -v port-workflow-webapp_n8n_data:/data -v $(pwd):/backup \
  alpine tar czf /backup/n8n-data-backup.tar.gz /data
```

### Restore Workflows

```bash
# Restore from backup
cp -r n8n-workflows-backup/* n8n-workflows/

# Restart to re-import
docker-compose restart
```

## Production Considerations

For production deployment:

1. **Use HTTPS** for n8n and webapp
2. **Change default credentials** (admin/admin123)
3. **Use API keys** instead of basic auth
4. **Set up proper secrets management**
5. **Enable n8n encryption** for sensitive data
6. **Configure proper backup strategy**
7. **Set up monitoring and alerting**
8. **Use environment-specific callback URLs**

## Support

For issues or questions:
1. Check n8n logs: `docker-compose logs n8n`
2. Check importer logs: `docker-compose logs n8n-workflow-importer`
3. Review workflow executions in n8n UI
4. Verify webapp logs for callback errors

