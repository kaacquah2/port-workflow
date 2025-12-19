# n8n Docker - Complete Workflow System

This directory contains all n8n workflows for the port workflow webapp. The workflows are automatically imported when the Docker container starts.

## Quick Start Commands

### Start n8n with Auto-Import
```bash
docker-compose up -d
```

This will:
1. Start n8n service
2. Wait for n8n to be ready
3. Automatically import all workflows from `./n8n-workflows/*.json`

### Stop n8n
```bash
docker-compose down
```

### View Logs
```bash
# View n8n logs
docker-compose logs -f n8n

# View workflow importer logs
docker-compose logs n8n-workflow-importer
```

### Restart n8n
```bash
docker-compose restart n8n
```

### Manually Re-import Workflows
```bash
# Stop and remove containers
docker-compose down

# Remove n8n data volume (optional - this will delete all workflows)
docker volume rm port-workflow-webapp_n8n_data

# Start again (will auto-import)
docker-compose up -d
```

### Access n8n UI
Open browser: http://localhost:5678

**Default Credentials:**
- Username: `admin`
- Password: `admin123`

---

## Available Workflows

The complete workflow system includes:

### 1. Vessel Clearance Workflow
- **File**: `vessel-clearance-workflow.json`
- **Webhook Path**: `/webhook/vessel-clearance`
- **Trigger**: When a new vessel is registered
- **Function**: Routes vessels to cargo inspection or standard review based on vessel type

### 2. Cargo Inspection Workflow
- **File**: `cargo-inspection-workflow.json`
- **Webhook Path**: `/webhook/cargo-inspection`
- **Trigger**: When cargo status changes to "inspected"
- **Function**: Routes cargo to heavy cargo review or standard processing based on weight

### 3. Approval Chain Workflow
- **File**: `approval-chain-workflow.json`
- **Webhook Path**: `/webhook/approval-chain`
- **Trigger**: When a new approval is requested
- **Function**: Routes approvals to high-value or standard approval process based on amount

### 4. Customs Clearance Workflow
- **File**: `customs-clearance-workflow.json`
- **Webhook Path**: `/webhook/customs-clearance`
- **Trigger**: When a customs declaration is submitted
- **Function**: Routes customs entries to inspection, review, or standard clearance based on risk level

---

## Automatic Workflow Import

Workflows are automatically imported when the Docker container starts using the `n8n-workflow-importer` service. The importer:

1. Waits for n8n to be healthy
2. Scans the `./n8n-workflows` directory for `.json` files
3. Checks if workflows already exist (by ID)
4. Imports new workflows via n8n API
5. Skips existing workflows to avoid duplicates

### ⚠️ API Key Required

**Important**: The automatic import requires an n8n API key. See `GET_API_KEY.md` for instructions on creating one.

After creating the API key:
1. Add it to `.env.local`: `N8N_API_KEY=your-key-here`
2. Restart the importer: `docker-compose run --rm n8n-workflow-importer`

### Import Scripts

- **Node.js Script**: `import-workflows.js` (used by Docker)
- **Bash Script**: `import-workflows.sh` (alternative)

Both scripts support:
- API Key authentication (required for n8n API)
- Automatic retry logic
- Duplicate detection

---

## Manual Workflow Import (Alternative)

If automatic import doesn't work, you can manually import workflows:

### Method 1: Import from File

1. In n8n UI, click the **"+"** button in the top right or click **"Add workflow"**
2. Click the **three dots menu (⋮)** in the top right of the workflow editor
3. Select **"Import from File"**
4. Navigate to `./n8n-workflows/[workflow-name].json`
5. Click **"Import"**

### Method 2: Import from JSON

1. Open any workflow JSON file in a text editor
2. Copy the entire JSON content
3. In n8n UI, click **"+"** or **"Add workflow"**
4. Click the **three dots menu (⋮)** in the top right
5. Select **"Import from JSON"**
6. Paste the JSON content and click **"Import"**

### After Import

1. **Activate the workflow**: Toggle the switch at the top right to activate it
2. **Verify webhook URLs**: Ensure webhook paths match the expected endpoints
3. **Test the workflow**: Use the webapp to trigger a workflow and verify it executes

---

## Workflow Configuration

### Callback URLs

All workflows call back to the webapp at:
- **URL**: `http://host.docker.internal:3000/api/n8n/callback`
- **Method**: POST
- **Auth Header**: `x-callback-secret: 22c06c0d3bef1c9d4f8e7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d`

### Webhook Configuration

Webhooks are configured to receive POST requests at:
- Vessel Clearance: `http://localhost:5678/webhook/vessel-clearance`
- Cargo Inspection: `http://localhost:5678/webhook/cargo-inspection`
- Approval Chain: `http://localhost:5678/webhook/approval-chain`
- Customs Clearance: `http://localhost:5678/webhook/customs-clearance`

---

## Important Notes

- **n8n data persistence**: All workflows and executions are persisted in Docker volume `n8n_data`
- **Workflows directory**: Mounted at `./n8n-workflows` for easy access
- **Network connectivity**: n8n can reach the webapp via `host.docker.internal:3000`
- **Port**: n8n runs on port `5678` by default
- **Health checks**: n8n service includes health checks to ensure it's ready before importing workflows

---

## Troubleshooting

### Workflows Not Importing

1. Check importer logs: `docker-compose logs n8n-workflow-importer`
2. Verify n8n is healthy: `docker-compose ps`
3. Check n8n logs: `docker-compose logs n8n`
4. Verify workflow files exist: `ls -la n8n-workflows/*.json`

### Workflows Not Triggering

1. Verify workflows are activated in n8n UI
2. Check webhook URLs in `.env.local` match n8n webhook paths
3. Test webhook manually: `curl -X POST http://localhost:5678/webhook/vessel-clearance -H "Content-Type: application/json" -d '{"test": true}'`

### Callback Not Working

1. Verify `N8N_CALLBACK_SECRET` matches in both webapp and workflow
2. Check callback URL uses `host.docker.internal:3000` (not `localhost:3000`)
3. Verify webapp is running and accessible
4. Check webapp logs for callback errors

---

## Development

### Adding New Workflows

1. Create a new JSON file in `./n8n-workflows/`
2. Follow the structure of existing workflows
3. Ensure unique workflow `id` and webhook `webhookId`
4. Restart Docker: `docker-compose restart` (or just start the importer: `docker-compose up n8n-workflow-importer`)

### Modifying Existing Workflows

1. Export workflow from n8n UI (three dots → Export)
2. Update the JSON file in `./n8n-workflows/`
3. Re-import manually or restart Docker to auto-import

### Testing Workflows

1. Activate workflow in n8n UI
2. Use webapp to trigger the event (create vessel, cargo, etc.)
3. Check n8n Executions tab to see workflow runs
4. Verify callback updated the entity in the webapp