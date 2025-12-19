# Quick Fix Guide - Payment & Connection Errors

## 🚨 Immediate Actions Required

Based on your terminal errors, you need to fix two issues:

---

## Issue 1: Database Migrations Not Run

### Error Messages:
```
Error creating payment: {
  code: '22P02',
  message: 'invalid input syntax for type uuid: "C002"'
}

Error creating payment: {
  code: '42501',
  message: 'new row violates row-level security policy for table "payments"'
}
```

### ✅ Quick Fix:

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in left sidebar
   - Click "New Query"

3. **Run Migration 004** (Copy & Paste):
   ```sql
   ALTER TABLE payments 
     ALTER COLUMN reference_id TYPE TEXT;
   ```
   - Click "Run" (or press `Ctrl+Enter`)

4. **Run Migration 005** (Copy & Paste):
   ```sql
   -- Allow authenticated users to create payments
   DROP POLICY IF EXISTS "Authenticated users can create payments" ON payments;
   CREATE POLICY "Authenticated users can create payments"
     ON payments FOR INSERT
     WITH CHECK (auth.uid() IS NOT NULL);

   -- Allow users to update their own payments
   DROP POLICY IF EXISTS "Users can update their payments" ON payments;
   CREATE POLICY "Users can update their payments"
     ON payments FOR UPDATE
     USING (
       auth.uid() = paid_by OR
       EXISTS (
         SELECT 1 FROM profiles
         WHERE id = auth.uid()
         AND role IN ('ADMIN', 'BANK_AGENT', 'PORT_EXEC', 'PORT_MANAGER')
       )
     );

   -- Allow admins to delete payments
   DROP POLICY IF EXISTS "Admins can delete payments" ON payments;
   CREATE POLICY "Admins can delete payments"
     ON payments FOR DELETE
     USING (
       EXISTS (
         SELECT 1 FROM profiles
         WHERE id = auth.uid()
         AND role IN ('ADMIN', 'PORT_EXEC')
       )
     );
   ```
   - Click "Run" (or press `Ctrl+Enter`)

5. **Restart Your Dev Server**
   - Press `Ctrl+C` in terminal
   - Run `npm run dev` again

---

## Issue 2: Supabase Connection Errors

### Error Messages:
```
Error: getaddrinfo ENOTFOUND mtgnvkpovxaezjplwhuq.supabase.co
TypeError: fetch failed
Connect Timeout Error
```

### ✅ Quick Fix Steps:

**Step 1: Check Supabase Project Status**
1. Go to https://supabase.com/dashboard
2. Verify your project is **active** (not paused)
3. If paused, click "Resume Project"

**Step 2: Verify Environment Variables**
1. Check `.env.local` file exists in project root
2. Verify it contains:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://mtgnvkpovxaezjplwhuq.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key-here
   SUPABASE_SERVICE_ROLE_KEY=your-key-here
   ```
3. **Restart dev server** after changing `.env.local`

**Step 3: Test DNS Resolution**
Open PowerShell and run:
```powershell
Resolve-DnsName mtgnvkpovxaezjplwhuq.supabase.co
```

If this fails:
- Check your internet connection
- Try disabling VPN
- Check Windows Firewall settings
- Try accessing Supabase dashboard in browser

**Step 4: Check Network**
- Disable VPN temporarily
- Check if corporate firewall is blocking
- Try different network (mobile hotspot)

**Step 5: Clear Cache & Restart**
```bash
# Stop dev server (Ctrl+C)
# Clear Next.js cache
rm -rf .next

# Restart
npm run dev
```

---

## ✅ Verification

After fixing both issues:

1. **Test Payment Creation**
   - Go to Payments page
   - Try creating a payment
   - Should see `200` status (not `500`)

2. **Check Terminal**
   - No more UUID errors
   - No more RLS errors
   - No more DNS errors

3. **Expected Success Message**
   ```
   POST /api/payments 200 in X.Xs
   ```

---

## 📋 Checklist

- [ ] Migration 004 run in Supabase SQL Editor
- [ ] Migration 005 run in Supabase SQL Editor
- [ ] Supabase project is active (not paused)
- [ ] `.env.local` has correct Supabase URL
- [ ] Dev server restarted after changes
- [ ] DNS resolution works (tested in PowerShell)
- [ ] Payment creation works (200 status)

---

## 🆘 Still Having Issues?

1. **Check Supabase Status**: https://status.supabase.com
2. **Review Full Guide**: See `MIGRATION_INSTRUCTIONS.md` and `TROUBLESHOOTING.md`
3. **Verify Project URL**: Make sure it matches your Supabase dashboard

---

**Note**: The source map warnings are harmless and can be ignored.

