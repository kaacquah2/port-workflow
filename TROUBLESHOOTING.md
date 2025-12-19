# Troubleshooting Guide

**Last Updated:** 2024

---

## Common Issues and Solutions

### 1. Payment Creation Error - Invalid UUID

#### Symptoms
```
Error creating payment: {
  code: '22P02',
  message: 'invalid input syntax for type uuid: "C002"'
}
```

#### Cause
The `reference_id` column in the payments table is defined as UUID, but the code is trying to insert text identifiers like "C002", "V001", etc.

#### Solution

**Step 1: Run Database Migration**
```sql
-- Run this in Supabase SQL Editor
ALTER TABLE payments 
  ALTER COLUMN reference_id TYPE TEXT;
```

Or use the migration file:
1. Go to Supabase Dashboard → SQL Editor
2. Run `supabase/migrations/004_fix_payments_reference_id.sql`

**Step 2: Verify Fix**
- Try creating a payment again
- The error should be resolved

**Note:** The code has been updated to handle both UUID and text reference IDs. After running the migration, payments will work with any reference ID format.

---

### 2. Payment Creation Error - RLS Policy Violation

#### Symptoms
```
Error creating payment: {
  code: '42501',
  message: 'new row violates row-level security policy for table "payments"'
}
```

#### Cause
Row Level Security (RLS) policies for the payments table don't allow INSERT operations for authenticated users.

#### Solution

**Step 1: Run Database Migration**
```sql
-- Run this in Supabase SQL Editor
-- Or use the migration file: supabase/migrations/005_add_payments_insert_policy.sql
```

The migration adds:
- INSERT policy for authenticated users
- UPDATE policy for users and authorized roles
- DELETE policy for admins

**Step 2: Verify Fix**
- Try creating a payment again
- The error should be resolved

**Note:** The code has been updated to use admin client as fallback if RLS blocks the insert, but it's better to fix the RLS policies.

---

### 3. Supabase DNS/Connection Errors (ENOTFOUND)

#### Symptoms
```
Error: getaddrinfo ENOTFOUND mtgnvkpovxaezjplwhuq.supabase.co
TypeError: fetch failed
Connect Timeout Error
```

#### Causes
- DNS resolution failure (can't resolve Supabase hostname)
- Network connectivity issues
- Supabase project paused or suspended
- Firewall/VPN blocking connections
- Incorrect Supabase URL in environment variables

#### Solutions

**Solution 1: Verify Supabase Project Status**
1. Go to https://supabase.com/dashboard
2. Check if your project is active (not paused)
3. If paused, resume the project
4. Verify the project URL matches your `.env.local`

**Solution 2: Check Environment Variables**
```bash
# Verify .env.local has correct values:
NEXT_PUBLIC_SUPABASE_URL=https://mtgnvkpovxaezjplwhuq.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Solution 3: Test DNS Resolution**
```bash
# Windows PowerShell
Resolve-DnsName mtgnvkpovxaezjplwhuq.supabase.co

# Windows CMD
nslookup mtgnvkpovxaezjplwhuq.supabase.co

# If DNS fails, try:
# 1. Check your internet connection
# 2. Try different DNS server (8.8.8.8 or 1.1.1.1)
# 3. Check if VPN is interfering
```

**Solution 4: Network/Firewall Checks**
- Disable VPN temporarily and test
- Check Windows Firewall isn't blocking Node.js
- Check corporate firewall/proxy settings
- Try accessing Supabase dashboard from same network

**Solution 5: Restart Services**
```bash
# Restart Next.js dev server
# Press Ctrl+C to stop, then:
npm run dev

# Clear Next.js cache
rm -rf .next
npm run dev
```

**Solution 6: Check Supabase Status**
- Visit https://status.supabase.com
- Check if there are any ongoing incidents
- Check your project region status

---

### 4. Supabase Connection Timeout

#### Symptoms
```
TypeError: fetch failed
Error [ConnectTimeoutError]: Connect Timeout Error
[API Auth] Auth error: fetch failed
```

#### Causes
- Network connectivity issues
- Supabase service temporarily unavailable
- Firewall blocking connections
- Incorrect Supabase URL

#### Solutions

**Check 1: Verify Supabase URL**
```bash
# In .env.local, verify:
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
```

**Check 2: Test Supabase Connection**
1. Go to Supabase Dashboard
2. Check project status
3. Verify project is not paused or suspended

**Check 3: Network/Firewall**
- Check if your network/firewall blocks connections to Supabase
- Try accessing Supabase dashboard from the same network
- Check if VPN is interfering

**Check 4: Environment Variables**
- Ensure `.env.local` exists and has correct values
- Restart Next.js dev server after changing `.env.local`
- Verify variables are loaded: `console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)`

**Check 5: Retry**
- The system now has 30-second timeout with better error handling
- Wait a few minutes and try again
- Check Supabase status page: https://status.supabase.com

---

### 2. Authentication Errors (401)

#### Symptoms
```
[API Auth] Auth error: fetch failed
GET /api/payments 401
```

#### Causes
- Supabase connection timeout (see above)
- Session expired
- Invalid authentication token

#### Solutions

**Solution 1: Re-login**
1. Log out of the application
2. Clear browser cookies
3. Log in again

**Solution 2: Check Session**
- Verify you're logged in
- Check browser console for auth errors
- Try refreshing the page

**Solution 3: Verify Supabase Auth**
- Check Supabase Dashboard → Authentication → Users
- Verify your user exists
- Check if user is active

---

### 3. Source Map Warnings

#### Symptoms
```
Invalid source map. Only conformant source maps can be used to find the original code.
```

#### Impact
- **Low** - These are warnings, not errors
- Does not affect functionality
- Can be ignored in development

#### Solution
- These are Next.js/Supabase library source map warnings
- Safe to ignore
- Will not appear in production builds

---

### 4. Slow API Responses

#### Symptoms
- API requests taking 10+ seconds
- Timeouts on API calls

#### Causes
- Supabase connection issues
- Network latency
- Database query performance

#### Solutions

**Solution 1: Check Supabase Performance**
- Go to Supabase Dashboard → Database → Performance
- Check for slow queries
- Review database indexes

**Solution 2: Network Optimization**
- Check internet connection speed
- Try from different network
- Check if VPN is slowing connection

**Solution 3: Database Optimization**
- Ensure database indexes are created
- Check for missing indexes in migrations
- Review query performance

---

### 5. Payment Recording Issues

#### Symptoms
- Payment form not submitting
- Payment not appearing in list
- Payment verification failing

#### Solutions

**Check 1: Authentication**
- Ensure you're logged in
- Check user has permission to record payments
- Verify user role allows payment operations

**Check 2: Form Validation**
- Ensure all required fields are filled
- Check amount is a valid number
- Verify transaction ID is provided

**Check 3: API Response**
- Check browser console for errors
- Verify API returns success response
- Check network tab for failed requests

---

### 6. Invoice Payment Linking

#### Symptoms
- "Pay Invoice" button not working
- Payment form not pre-filled
- Invoice not marked as paid

#### Solutions

**Check 1: URL Parameters**
- Verify URL contains invoice parameters
- Check browser console for navigation errors
- Ensure payment page loads correctly

**Check 2: Manual Linking**
- Manually record payment with invoice reference ID
- Manually mark invoice as paid after payment verified

---

## Debugging Steps

### Step 1: Check Environment Variables
```bash
# Verify .env.local exists and has values
cat .env.local

# Check if variables are loaded
# Add to any component:
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
```

### Step 2: Test Supabase Connection
```bash
# Test from terminal
curl https://your-project.supabase.co/rest/v1/

# Should return JSON (may require auth headers)
```

### Step 3: Check Network
- Open browser DevTools → Network tab
- Look for failed requests
- Check request/response details
- Verify CORS headers

### Step 4: Check Logs
- Server console logs
- Browser console logs
- Supabase Dashboard → Logs

---

## Quick Fixes

### Fix 1: Restart Development Server
```bash
# Stop server (Ctrl+C)
# Restart
npm run dev
```

### Fix 2: Clear Next.js Cache
```bash
# Delete .next folder
rm -rf .next

# Restart server
npm run dev
```

### Fix 3: Reinstall Dependencies
```bash
# Delete node_modules
rm -rf node_modules

# Reinstall
npm install

# Restart server
npm run dev
```

### Fix 4: Check Supabase Project Status
1. Go to https://supabase.com/dashboard
2. Check project status
3. Verify project is active (not paused)
4. Check if project needs upgrade

---

## Error Codes Reference

| Error Code | Meaning | Solution |
|------------|---------|----------|
| 401 | Unauthorized | Re-login or check authentication |
| 403 | Forbidden | Check user permissions/role |
| 404 | Not Found | Verify resource exists |
| 429 | Rate Limited | Wait and retry |
| 500 | Server Error | Check server logs |
| 503 | Service Unavailable | Check Supabase connection |

---

## Getting Help

### Check Logs
1. **Server Logs**: Terminal output
2. **Browser Console**: F12 → Console tab
3. **Network Tab**: F12 → Network tab
4. **Supabase Logs**: Dashboard → Logs

### Common Solutions
- ✅ Restart development server
- ✅ Clear browser cache and cookies
- ✅ Verify environment variables
- ✅ Check Supabase project status
- ✅ Verify network connectivity

---

## Prevention

### Best Practices
1. **Monitor Supabase Status**: Check status.supabase.com
2. **Keep Environment Variables Updated**: Ensure `.env.local` is correct
3. **Regular Backups**: Backup database regularly
4. **Monitor Logs**: Check logs for early warning signs
5. **Test Connectivity**: Periodically test Supabase connection

---

**Last Updated:** 2024  
**For More Help:** See `DEPLOYMENT_GUIDE.md` or contact system administrator

