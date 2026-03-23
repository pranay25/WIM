# Fix: AO Reports Export - Unauthorized Error

## 🔴 Issue

When clicking "Export CSV" or "Export PDF" in AO Reports page:
- Error: "Unauthorized" 
- Happening for both AO and ADMIN users
- Downloads not working

---

## ✅ Root Causes Found & Fixed

### Issue #1: Wrong Token Key ❌ → ✅ FIXED

**Problem:**
```javascript
// AOReports.js was using:
const token = localStorage.getItem('token');

// But api.js stores it as:
localStorage.getItem('wms_token');
```

**Fix Applied:**
```javascript
// Changed to:
const token = localStorage.getItem('wms_token');
```

### Issue #2: Missing /api in Base URL ❌ → ✅ FIXED

**Problem:**
```javascript
// AOReports.js had:
const baseURL = api.defaults.baseURL || 'http://localhost:5000';

// But API routes are at /api
```

**Fix Applied:**
```javascript
// Changed to:
const baseURL = api.defaults.baseURL || 'http://localhost:5000/api';
```

### Issue #3: Poor Error Handling ❌ → ✅ FIXED

**Problem:**
- Error messages weren't showing the actual backend error
- Only showed generic "Unauthorized" or status text

**Fix Applied:**
- Added proper error parsing to extract backend error messages
- Added console.error for debugging

---

## 🚀 How to Apply the Fix

### Step 1: Restart Frontend Server

```bash
cd c:\Users\prana\OneDrive\Desktop\WIM\jhalawar-wms\frontend
# Press Ctrl+C if running
npm start
```

### Step 2: Clear Browser Cache

Press **`Ctrl + Shift + R`** to hard refresh

### Step 3: Test the Export

1. Login as **AO** (ao@jvvnl.com / Admin@123)
2. Navigate to **Reports → AO Registers**
3. Click **"Export CSV"** on any register (ATD, Asset, WIM, SIN, SRN)
4. File should download successfully! ✅

---

## 📊 What Was Changed

### File: `frontend/src/pages/reports/AOReports.js`

**Change 1 - Token Key:**
```javascript
// Before:
const token = localStorage.getItem('token');

// After:
const token = localStorage.getItem('wms_token');
```

**Change 2 - Base URL:**
```javascript
// Before:
const baseURL = api.defaults.baseURL || 'http://localhost:5000';

// After:
const baseURL = api.defaults.baseURL || 'http://localhost:5000/api';
```

**Change 3 - Error Handling:**
```javascript
// Before:
if (!res.ok) throw new Error(res.statusText);

// After:
if (!res.ok) {
  let errorMsg = res.statusText;
  try {
    const errorData = await res.json();
    errorMsg = errorData.message || errorMsg;
  } catch (e) {
    // If response is not JSON, use statusText
  }
  throw new Error(errorMsg);
}
```

---

## ✅ Expected Behavior After Fix

### For AO Users:
1. Navigate to Reports → AO Registers
2. See 5 register cards: ATD, Asset, WIM, SIN, SRN
3. Each card has "Export CSV" and "Export PDF" buttons
4. Clicking either button downloads the file
5. Success toast: "Downloaded CSV" or "Downloaded PDF"

### For ADMIN Users:
- All of the above PLUS:
- Additional card: "Admin: Export Entire Database"
- "Download as CSV" button - downloads full database as CSV
- "Download as JSON" button - downloads full database as JSON

---

## 🔍 Verification Steps

### Test 1: Export ATD Register as CSV
1. Login as AO
2. Go to Reports → AO Registers
3. Click "Export CSV" on ATD Register card
4. **Expected:** File `ATD_Register.csv` downloads
5. Open in Excel - should show all ATD records

### Test 2: Export WIM Register as PDF
1. Click "Export PDF" on WIM Register card
2. **Expected:** File `WIM_Register.pdf` downloads
3. Open PDF - should show table with all WIM records

### Test 3: Admin Database Export
1. Login as ADMIN (admin@jvvnl.com / Admin@123)
2. Go to Reports → AO Registers
3. Scroll to "Admin: Export Entire Database" section
4. Click "Download as CSV"
5. **Expected:** File `WMS_Database_Export.csv` downloads
6. Open in Excel - should show all tables

---

## 🐛 If Still Not Working

### Check 1: Verify Token Exists

Open browser console (F12) and run:
```javascript
console.log('Token:', localStorage.getItem('wms_token'));
```

**Expected:** Should show a long JWT token string  
**If null:** You need to login again

### Check 2: Check Network Tab

1. Press F12 → Network tab
2. Click "Export CSV"
3. Look for request to `/api/reports/export/atd-register?format=csv`
4. Check:
   - Status Code: Should be 200 (not 401 or 403)
   - Request Headers: Should have `Authorization: Bearer <token>`
   - Response: Should be file data

### Check 3: Check Console for Errors

1. Press F12 → Console tab
2. Click "Export CSV"
3. Look for red error messages
4. Should see: "Export error:" with details if it fails

---

## 📝 Technical Details

### Why This Happened:

The `AOReports.js` component was using `fetch()` directly instead of the `api` axios instance. This meant:
1. It had to manually get the token from localStorage
2. It had to manually construct the base URL
3. It didn't benefit from the axios interceptors

The token key mismatch (`'token'` vs `'wms_token'`) caused the authorization to fail because the backend couldn't verify the user.

### Backend Authorization:

The backend routes are correctly protected:
```javascript
router.get('/export/atd-register', 
  authenticate,           // Checks for valid JWT token
  authorize('AO', 'ADMIN'), // Checks user role
  async (req, res) => { ... }
);
```

The `authenticate` middleware was rejecting requests because it couldn't find a valid token (since the wrong key was used).

---

## ✅ Summary

**Issues Fixed:**
1. ✅ Token key corrected: `'token'` → `'wms_token'`
2. ✅ Base URL corrected: Added `/api` suffix
3. ✅ Error handling improved: Shows actual backend errors

**Files Modified:**
- `frontend/src/pages/reports/AOReports.js`

**Action Required:**
- Restart frontend server
- Clear browser cache (Ctrl+Shift+R)
- Test exports

**Expected Result:**
- All export buttons work for AO and ADMIN users ✅
- Files download successfully ✅
- No more "Unauthorized" errors ✅

---

## 🎉 After Fix

All AO Reports exports should work perfectly:
- ✅ ATD Register → CSV & PDF
- ✅ Asset Register → CSV & PDF
- ✅ WIM Register → CSV & PDF
- ✅ SIN Register → CSV & PDF
- ✅ SRN Register → CSV & PDF
- ✅ Database Export (ADMIN) → CSV & JSON

**The fix is complete! Just restart frontend and test.** 🚀
