# Setting Up Header Authentication in n8n

## Quick Fix - Manual Configuration in n8n UI

### Option 1: Update the Nodes Directly (Easiest)

1. **Open the workflow** in n8n (http://localhost:5678)

2. **Click on "Update App - Cargo Processing" node**

3. **In the node settings:**
   - Change **Authentication** from "Header Auth" to **"None"**
   - Scroll down to **Options** section
   - Click **"Add Header"** or expand **Headers**
   - Add a new header:
     - **Name**: `x-callback-secret`
     - **Value**: `your-callback-secret-key` (replace with your actual secret from `.env.local`)

4. **Repeat for "Update App - Standard Processing" node:**
   - Same steps as above

5. **Save the workflow**

---

### Option 2: Re-import Updated Workflow

1. **Export your current workflow** (if you made changes):
   - Click three dots (⋮) → "Download"

2. **Re-import the updated workflow:**
   - Click three dots (⋮) → "Import from File"
   - Select `vessel-clearance-workflow.json`

3. **Update the header value:**
   - Click on "Update App - Cargo Processing" node
   - In Options → Headers, change the value from `your-callback-secret-key` to your actual secret

4. **Repeat for "Update App - Standard Processing" node**

---

## Finding Your Callback Secret

The callback secret should match the value in your `.env.local` file:

```bash
N8N_CALLBACK_SECRET=your-actual-secret-here
```

**If you don't have it set:**
1. Open `.env.local` in your project
2. Add or update: `N8N_CALLBACK_SECRET=your-secure-random-string`
3. Use the same value in both n8n nodes

**Example secure secret:**
```
N8N_CALLBACK_SECRET=n8n-callback-secret-2024-xyz123
```

---

## Testing the Configuration

After setting up the headers:

1. **Activate the workflow** (toggle switch at top right)
2. **Test the webhook** by sending a POST request:
   ```bash
   curl -X POST http://localhost:5678/webhook/vessel-clearance \
     -H "Content-Type: application/json" \
     -d '{
       "event": "vessel_created",
       "table": "vessels",
       "record": {
         "id": "test-123",
         "vessel_name": "Test Vessel",
         "type": "cargo",
         "origin": "Singapore",
         "destination": "Malaysia",
         "eta": "2024-12-20",
         "status": "pending"
       },
       "timestamp": "2024-12-17T00:00:00Z"
     }'
   ```

3. **Check the execution** in n8n to see if the callback was successful

---

## Troubleshooting

### Error: "Unauthorized" (401)
- Check that the header name is exactly `x-callback-secret` (lowercase, with hyphens)
- Verify the header value matches `N8N_CALLBACK_SECRET` in your `.env.local`
- Make sure your Next.js app is running and can access the `.env.local` file

### Error: "Connection refused"
- Ensure your Next.js app is running on `http://localhost:3000`
- Check that the callback route exists at `/api/n8n/callback`

### Header not being sent
- In n8n node, make sure you're using **Options → Headers** (not Authentication)
- Verify the header is added to the "entries" array in the node configuration

