# Getting n8n API Key for Workflow Import

The automatic workflow import requires an n8n API key. Follow these steps to create one:

## Step 1: Access n8n UI

1. Open http://localhost:5678 in your browser
2. Login with:
   - Username: `admin`
   - Password: `admin123`

## Step 2: Create API Key

1. Click on your **profile icon** (top right)
2. Select **Settings**
3. Go to **API** section (or **Security** → **API**)
4. Click **Create API Key** or **Generate API Key**
5. Copy the generated API key

## Step 3: Add API Key to Environment

### Option A: Add to `.env.local` (Recommended)

Add the API key to your `.env.local` file:

```env
N8N_API_KEY=your-api-key-here
```

### Option B: Export in PowerShell

```powershell
$env:N8N_API_KEY="your-api-key-here"
docker-compose up -d
```

### Option C: Add to docker-compose.yml (Not Recommended)

You can add it directly to `docker-compose.yml` under the `n8n-workflow-importer` service environment, but this is less secure.

## Step 4: Restart Workflow Importer

After adding the API key, restart the importer:

```powershell
# Restart just the importer
docker-compose run --rm n8n-workflow-importer

# Or restart everything
docker-compose down
docker-compose up -d
```

## Alternative: Manual Import

If you prefer not to use API keys, you can manually import workflows:

1. Open n8n UI: http://localhost:5678
2. For each workflow file in `n8n-workflows/`:
   - Click **"+"** → **"Add workflow"**
   - Click **⋮** menu → **"Import from File"**
   - Select the workflow JSON file
   - Click **"Import"**
   - Toggle **"Active"** switch to activate

## Troubleshooting

### API Key Not Working

1. **Verify API key is correct**: Check it in n8n UI → Settings → API
2. **Check API is enabled**: Ensure API access is enabled in n8n settings
3. **Verify environment variable**: Check `.env.local` has `N8N_API_KEY` set
4. **Restart services**: `docker-compose restart`

### Still Getting 401 Errors

If you still get 401 errors after adding the API key:

1. **Check API key format**: Should be a long string, no spaces
2. **Verify in docker-compose**: Check the importer service has access to the env var
3. **Try manual import**: Use the UI method as a workaround

