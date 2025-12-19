# n8n Docker Integration Guide

This guide explains how the automated workflow system integrates with the n8n Docker instance.

## Architecture Overview

The webapp integrates with n8n Docker in two directions:

1. **App → n8n**: The webapp triggers n8n workflows when events occur (vessel created, cargo inspected, etc.)
2. **n8n → App**: n8n workflows call back to the webapp to update entity status and notify users

## Configuration

### Environment Variables

Ensure these are set in `.env.local`:

```env
# n8n Docker Local Configuration
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_WEBHOOK_SECRET=e003920e93633583aa3881fd2ff79dfb4bdea
N8N_CALLBACK_SECRET=22c06c0d3bef1c9d4f8e7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d
N8N_API_URL=http://localhost:5678/api/v1
N8N_API_KEY=your-n8n-api-key
```

### Getting n8n API Key

1. Access n8n UI at `http://localhost:5678`
2. Go to **Settings** → **API**
3. Create a new API key
4. Copy the key to `N8N_API_KEY` in `.env.local`

## Workflow Triggers

The webapp automatically triggers n8n workflows for these events:

### 1. Vessel Clearance Workflow
- **Trigger**: When a new vessel is registered
- **Endpoint**: `POST /api/vessels`
- **n8n Webhook**: `http://localhost:5678/webhook/vessel-clearance`
- **Function**: `triggerVesselClearance(vesselId, vesselData)`

### 2. Cargo Inspection Workflow
- **Trigger**: When cargo status changes to "inspected"
- **Endpoint**: `PATCH /api/cargo?id=...`
- **n8n Webhook**: `http://localhost:5678/webhook/cargo-inspection`
- **Function**: `triggerCargoInspection(cargoId, cargoData)`

### 3. Approval Chain Workflow
- **Trigger**: When a new approval is requested
- **Endpoint**: `POST /api/approvals`
- **n8n Webhook**: `http://localhost:5678/webhook/approval-chain`
- **Function**: `triggerApprovalChain(approvalId, approvalData)`

### 4. Customs Clearance Workflow
- **Trigger**: When a customs declaration is submitted
- **Endpoint**: `POST /api/customs`
- **n8n Webhook**: `http://localhost:5678/webhook/customs-clearance`
- **Function**: `triggerCustomsClearance(customsEntryId, entryData)`

## Callback Endpoints

n8n workflows can call back to the webapp to update entity status:

### Callback Endpoint
- **URL**: `POST /api/n8n/callback`
- **Authentication**: Header `x-callback-secret` must match `N8N_CALLBACK_SECRET`
- **Purpose**: Update entity status after workflow completion

### Example Callback Payload

```json
{
  "workflowId": "workflow-123",
  "workflowName": "Vessel Clearance",
  "status": "completed",
  "entityType": "vessels",
  "entityId": "V001",
  "updates": {
    "status": "cleared",
    "berthNumber": "B12"
  },
  "result": {
    "userId": "U001",
    "notes": "Vessel cleared successfully"
  }
}
```

## Webhook Endpoints

The webapp can receive webhooks from external systems to trigger n8n workflows:

### Webhook Endpoint
- **URL**: `POST /api/webhooks/n8n`
- **Authentication**: Header `x-webhook-secret` must match `N8N_WEBHOOK_SECRET`
- **Purpose**: Forward events to n8n workflows

### Example Webhook Payload

```json
{
  "event": "vessel_created",
  "table": "vessels",
  "record": {
    "id": "V001",
    "name": "MV Atlantic Glory",
    "type": "Container"
  }
}
```

## n8n Workflow Setup

### 1. Import Workflow

1. Access n8n UI at `http://localhost:5678`
2. Click **"+"** or **"Add workflow"**
3. Click **three dots menu (⋮)** → **"Import from File"**
4. Select `n8n-workflows/vessel-clearance-workflow.json`
5. Click **"Import"**

### 2. Configure Webhook Node

The webhook node should be configured with:
- **Path**: `vessel-clearance` (or appropriate path)
- **HTTP Method**: `POST`
- **Response Mode**: `Response Node`

### 3. Configure HTTP Request Node (Callback)

Add an HTTP Request node at the end of your workflow to call back to the webapp:

- **Method**: `POST`
- **URL**: `http://host.docker.internal:3000/api/n8n/callback`
- **Headers**:
  - `x-callback-secret`: `22c06c0d3bef1c9d4f8e7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d`
  - `Content-Type`: `application/json`
- **Body**:
```json
{
  "workflowId": "{{ $workflow.id }}",
  "workflowName": "{{ $workflow.name }}",
  "status": "completed",
  "entityType": "vessels",
  "entityId": "{{ $json.vesselId }}",
  "updates": {
    "status": "cleared"
  }
}
```

### 4. Activate Workflow

1. Toggle the **"Active"** switch in the top right
2. The workflow is now listening for webhook triggers

## Testing the Integration

### 1. Test Workflow Trigger

```bash
# Create a vessel (this will trigger n8n workflow)
curl -X POST http://localhost:3000/api/vessels \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MV Test Vessel",
    "imoNumber": "1234567",
    "flag": "Ghana",
    "type": "Container",
    "arrivalDate": "2024-01-20",
    "eta": "2024-01-20T10:00:00"
  }'
```

### 2. Check n8n Execution

1. Go to n8n UI → **Executions**
2. You should see the workflow execution
3. Check the execution details to verify it ran successfully

### 3. Test Callback

The workflow should automatically call back to `/api/n8n/callback` when complete.

## Monitoring Workflows

### Get Workflow List

```bash
GET /api/n8n/workflows
```

### Get Execution History

```bash
GET /api/n8n/workflows?executions=true&workflowId=WORKFLOW_ID
```

## Troubleshooting

### Workflow Not Triggering

1. Check n8n is running: `docker-compose ps`
2. Verify webhook URL in `.env.local` matches n8n webhook path
3. Check n8n logs: `docker-compose logs -f n8n`
4. Verify workflow is activated in n8n UI

### Callback Not Working

1. Verify `N8N_CALLBACK_SECRET` matches in both webapp and n8n workflow
2. Check callback URL is accessible from Docker container
3. Use `host.docker.internal:3000` instead of `localhost:3000` in n8n
4. Check webapp logs for callback errors

### API Connection Issues

1. Verify `N8N_API_URL` and `N8N_API_KEY` are correct
2. Test API connection: `curl -H "X-N8N-API-KEY: YOUR_KEY" http://localhost:5678/api/v1/workflows`
3. Check n8n API is enabled in n8n settings

## Workflow Examples

See `n8n-workflows/vessel-clearance-workflow.json` for a complete example workflow that:
1. Receives webhook from webapp
2. Processes vessel data
3. Makes decisions based on vessel type
4. Calls back to webapp with results

## Security Notes

- Always use secrets for webhook and callback authentication
- Never expose n8n API key in client-side code
- Use HTTPS in production
- Restrict n8n Docker network access appropriately

