#!/bin/bash

# Script to automatically import n8n workflows on container startup
# This script waits for n8n to be ready, then imports all workflows from the workflows directory

set -e

N8N_URL="${N8N_URL:-http://localhost:5678}"
N8N_USER="${N8N_BASIC_AUTH_USER:-admin}"
N8N_PASSWORD="${N8N_BASIC_AUTH_PASSWORD:-admin123}"
WORKFLOWS_DIR="${WORKFLOWS_DIR:-/workflows}"
MAX_RETRIES=30
RETRY_DELAY=2

echo "🚀 Starting n8n workflow import script..."

# Wait for n8n to be ready
echo "⏳ Waiting for n8n to be ready..."
for i in $(seq 1 $MAX_RETRIES); do
    if curl -s -f -u "${N8N_USER}:${N8N_PASSWORD}" "${N8N_URL}/api/v1/workflows" > /dev/null 2>&1; then
        echo "✅ n8n is ready!"
        break
    fi
    if [ $i -eq $MAX_RETRIES ]; then
        echo "❌ n8n did not become ready after $MAX_RETRIES attempts"
        exit 1
    fi
    echo "   Attempt $i/$MAX_RETRIES - waiting ${RETRY_DELAY}s..."
    sleep $RETRY_DELAY
done

# Get API key (if available) or use basic auth
API_KEY="${N8N_API_KEY:-}"
AUTH_HEADER=""
if [ -n "$API_KEY" ]; then
    AUTH_HEADER="-H \"X-N8N-API-KEY: ${API_KEY}\""
    AUTH_FLAG=""
else
    AUTH_FLAG="-u ${N8N_USER}:${N8N_PASSWORD}"
fi

# Import workflows from directory
echo "📦 Importing workflows from ${WORKFLOWS_DIR}..."
imported=0
skipped=0
failed=0

for workflow_file in "${WORKFLOWS_DIR}"/*.json; do
    if [ ! -f "$workflow_file" ]; then
        continue
    fi
    
    workflow_name=$(basename "$workflow_file" .json)
    echo "   Processing: ${workflow_name}..."
    
    # Check if workflow already exists
    workflow_id=$(cat "$workflow_file" | grep -o '"id":\s*"[^"]*"' | head -1 | cut -d'"' -f4 || echo "")
    
    if [ -n "$workflow_id" ]; then
        # Check if workflow exists by ID
        existing=$(curl -s $AUTH_FLAG $AUTH_HEADER "${N8N_URL}/api/v1/workflows" | grep -o "\"id\":\"${workflow_id}\"" || echo "")
        
        if [ -n "$existing" ]; then
            echo "   ⏭️  Skipping ${workflow_name} (already exists)"
            skipped=$((skipped + 1))
            continue
        fi
    fi
    
    # Import workflow
    response=$(curl -s -w "\n%{http_code}" $AUTH_FLAG $AUTH_HEADER \
        -X POST \
        -H "Content-Type: application/json" \
        -d @"${workflow_file}" \
        "${N8N_URL}/api/v1/workflows")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        echo "   ✅ Imported ${workflow_name}"
        imported=$((imported + 1))
    else
        echo "   ❌ Failed to import ${workflow_name} (HTTP ${http_code})"
        echo "      Response: ${body}"
        failed=$((failed + 1))
    fi
done

echo ""
echo "📊 Import Summary:"
echo "   ✅ Imported: ${imported}"
echo "   ⏭️  Skipped: ${skipped}"
echo "   ❌ Failed: ${failed}"
echo ""
echo "✨ Workflow import complete!"

