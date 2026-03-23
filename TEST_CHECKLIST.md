# Complete Test Checklist - All New Features

## Pre-Testing Setup

### ✅ Completed:
- [x] DW budget head seeded in database (ID: 4)
- [x] All code changes applied
- [x] EstimateList.js updated with new workflow

### ⚠️ Required Before Testing:
- [ ] Backend server restarted
- [ ] Frontend server restarted
- [ ] Browser cache cleared (Ctrl+Shift+R)

---

## Test Suite 1: Deposit Work Estimate

### Test 1.1: Create Deposit Work Estimate
**User:** JE (je@jvvnl.com / Admin@123)

**Steps:**
1. Login as JE
2. Navigate to Estimates → New Estimate
3. Fill in work details:
   - Work Name: "Test Deposit Work Connection"
   - Work Location: "Test Location"
   - Work Description: "Testing deposit work flow"
   - **Work Type: Select "Deposit Work"**
4. **Verify:** Budget Head field automatically shows "DW - Deposit Work"
5. **Verify:** Budget Head field is disabled (grayed out)
6. **Verify:** Warning message appears: "Budget head is fixed as DW (Deposit Work) for this work type."
7. Fill Sub Division: "TEST01"
8. Add at least one material
9. Click Save

**Expected Result:**
- ✅ Estimate created successfully
- ✅ No "budget_head_id: NaN" error
- ✅ Estimate saved with DW budget head

**If Failed:**
- Check browser console (F12) for errors
- Check backend logs
- Verify DW budget head exists: Run `node check-dw.js` in backend folder

---

### Test 1.2: Submit and Approve Deposit Work Estimate
**Users:** JE → AE → EE → AO → EE

**Steps:**
1. **As JE:** Submit the estimate
2. **As AE (ae@jvvnl.com):** 
   - Review and forward to EE
3. **As EE (ee@jvvnl.com):**
   - Click "View" on estimate
   - Scroll down, click "→ Forward to AO"
4. **As AO (ao@jvvnl.com):**
   - Click "View" on estimate
   - See "AO: Clear Estimate & Set Final Budget Head" panel
   - Keep budget head as DW or change it
   - Click "Clear & Confirm Budget Head"
5. **As EE:**
   - Click "View" on estimate
   - See "Sanction Work (with Terms & Conditions)" panel
   - Enter Sanction Number: "EE/DW/2026/001"
   - Enter Sanction Date: Today's date
   - Upload a PDF file (any PDF)
   - Click "Sanction Work"

**Expected Result:**
- ✅ Status changes to "Sanctioned"
- ✅ Sanction number and date saved
- ✅ File uploaded successfully

---

### Test 1.3: Generate WIM for Deposit Work
**User:** AE or higher

**Steps:**
1. Navigate to WIM → Generate WIM
2. Select the sanctioned deposit work estimate
3. Click Generate

**Expected Result:**
- ✅ WIM number format: `WIM/DW/2026/XXXX` (uses "DW" instead of budget head code)
- ✅ WIM PDF includes sanction number and date

---

### Test 1.4: Create Indent for Deposit Work WIM
**User:** JE

**Steps:**
1. Navigate to Indents → New Indent
2. Select the deposit work WIM
3. **Verify:** Warning message appears: "⚠ This WIM is for Deposit Work. You must attach the deposit receipt before issuing the indent."
4. **Verify:** Three new fields appear:
   - Deposit Receipt Number
   - Deposit Receipt Date
   - Deposit Receipt Attachment
5. Try to submit without filling these fields
6. **Verify:** Error message: "Deposit receipt details are required for Deposit Work indents"
7. Fill in:
   - Receipt No: "RCP/2026/001"
   - Receipt Date: Today's date
   - Upload a PDF/image file
8. Submit indent

**Expected Result:**
- ✅ Indent created successfully with deposit receipt
- ✅ Cannot submit without deposit receipt for deposit work

---

## Test Suite 2: New Sanctioning Workflow

### Test 2.1: Forward to AO (Required Step)
**User:** AE, EE, or SE

**Steps:**
1. Login as AE
2. Navigate to Estimates
3. Find an estimate with status "Submitted to AE"
4. Click "Review" button (quick modal)
5. **Verify:** You see "→ Forward to AO (required before sanction)" button
6. **Verify:** You DO NOT see "✓ Sanction Work" button
7. **Verify:** Message says: "Forward to AO first; after AO clears, you may sanction with number, date and attachment."
8. Click "→ Forward to AO"

**Expected Result:**
- ✅ Status changes to "Submitted to AO"
- ✅ No direct sanction button available
- ✅ Notification sent to AO

**If Failed:**
- Clear browser cache (Ctrl+Shift+R)
- Check if frontend server was restarted
- Check EstimateList.js was updated

---

### Test 2.2: AO Clears and Sets Final Budget Head
**User:** AO (ao@jvvnl.com / Admin@123)

**Steps:**
1. Login as AO
2. Navigate to Estimates
3. Find estimate with status "Submitted to AO"
4. Click "View" (NOT "Review")
5. Scroll down to find "AO: Clear Estimate & Set Final Budget Head" panel
6. **Verify:** Panel is visible with:
   - Budget Head dropdown (with all budget heads)
   - Remarks textarea
   - "Clear & Confirm Budget Head" button
7. Select a different budget head (or keep current)
8. Add remarks: "Budget head cleared for sanctioning"
9. Click "Clear & Confirm Budget Head"

**Expected Result:**
- ✅ Status changes to "Cleared by AO"
- ✅ Selected budget head becomes final budget head
- ✅ Notification sent to sanctioning authority

---

### Test 2.3: Sanction with Number, Date, and Attachment
**User:** EE or SE (based on DOP)

**Steps:**
1. Login as EE (ee@jvvnl.com)
2. Navigate to Estimates
3. Find estimate with status "Cleared by AO"
4. Click "View" (NOT "Review")
5. Scroll down to find "Sanction Work (with Terms & Conditions)" panel
6. **Verify:** Panel is visible with:
   - Sanction Number input (required)
   - Sanction Date input (required)
   - File upload for T&C (required, PDF/Image only)
   - Remarks textarea (optional)
   - "Sanction Work" button
7. Try to submit without filling fields
8. **Verify:** Error: "Sanction number and date are required"
9. Fill in:
   - Sanction Number: "EE/2026/TEST/001"
   - Sanction Date: Today's date
   - Upload a PDF file (terms and conditions document)
   - Remarks: "Sanctioned as per DOP"
10. Click "Sanction Work"

**Expected Result:**
- ✅ Status changes to "Sanctioned"
- ✅ Sanction number, date, and file saved
- ✅ File uploaded to `backend/uploads/sanction/`
- ✅ Approval remark created

---

### Test 2.4: Verify Sanction Details in WIM
**User:** Any user with WIM access

**Steps:**
1. Generate WIM for the sanctioned estimate
2. View WIM details page
3. **Verify:** Sanction Number is displayed
4. **Verify:** Sanction Date is displayed
5. Download WIM PDF
6. **Verify:** PDF includes sanction number and date

**Expected Result:**
- ✅ Sanction details appear in WIM record
- ✅ Sanction details appear in WIM PDF

---

## Test Suite 3: ATD Payment Status

### Test 3.1: Partially Paid Status
**User:** ACOS

**Steps:**
1. Create a complete flow: Estimate → WIM → Indent → SRN → ATD
2. Create SRN with total amount: ₹10,000
3. Create ATD with amount: ₹6,000 (less than SRN)
4. Navigate to ATD List
5. **Verify:** Payment Status column shows "Partially Paid"
6. **Verify:** Remaining column shows "₹4,000"

**Expected Result:**
- ✅ Status is "Partially Paid" (not "Pending")
- ✅ Remaining balance calculated correctly

---

### Test 3.2: Complete Paid Status
**User:** ACOS

**Steps:**
1. Using the same SRN from Test 3.1
2. Create another ATD with amount: ₹4,000
3. Navigate to ATD List
4. **Verify:** Payment Status shows "Complete Paid"
5. **Verify:** Remaining shows "₹0" or "-"

**Expected Result:**
- ✅ Status is "Complete Paid"
- ✅ No remaining balance

---

## Test Suite 4: AO Reports & Exports

### Test 4.1: Access AO Reports Page
**User:** AO (ao@jvvnl.com)

**Steps:**
1. Login as AO
2. Navigate to Reports → "AO Registers (ATD, Asset, WIM, SIN, SRN)"
3. **Verify:** Page shows 5 register sections:
   - ATD Register
   - Asset Register
   - WIM Register
   - SIN Register
   - SRN Register
4. **Verify:** Each section has "Export CSV" and "Export PDF" buttons

**Expected Result:**
- ✅ AO Reports page accessible
- ✅ All 5 registers listed
- ✅ Export buttons visible

---

### Test 4.2: Export Each Register as CSV
**User:** AO

**Steps:**
1. On AO Reports page
2. Click "Export CSV" for ATD Register
3. **Verify:** File downloads: `ATD_Register.csv`
4. Open CSV in Excel
5. **Verify:** Contains all ATD records with proper columns
6. Repeat for Asset, WIM, SIN, SRN registers

**Expected Result:**
- ✅ All CSV files download successfully
- ✅ Data is properly formatted
- ✅ All records included

---

### Test 4.3: Export Each Register as PDF
**User:** AO

**Steps:**
1. On AO Reports page
2. Click "Export PDF" for each register
3. **Verify:** PDF files download
4. Open PDFs
5. **Verify:** Contains table with all records

**Expected Result:**
- ✅ All PDF files download successfully
- ✅ Tables are readable
- ✅ All records included

---

## Test Suite 5: Admin Database Export

### Test 5.1: Export Database as CSV
**User:** ADMIN (admin@jvvnl.com / Admin@123)

**Steps:**
1. Login as ADMIN
2. Navigate to Reports → "AO Registers"
3. Scroll down to "Admin: Export Entire Database" section
4. Click "Download as CSV"
5. **Verify:** File downloads: `WMS_Database_Export.csv`
6. Open in Excel
7. **Verify:** Contains multiple sections:
   - Table: users
   - Table: budget_heads
   - Table: store_rate_list
   - Table: estimates
   - Table: wim_register
   - Table: material_indents
   - Table: store_receive_notes
   - Table: store_issue_notes
   - Table: atd_register
   - Table: asset_register
8. **Verify:** User passwords are redacted (shown as "[REDACTED]")

**Expected Result:**
- ✅ Complete database exported
- ✅ All tables included
- ✅ Passwords redacted for security

---

### Test 5.2: Export Database as JSON
**User:** ADMIN

**Steps:**
1. On AO Reports page (Admin section)
2. Click "Download as JSON"
3. **Verify:** File downloads: `WMS_Database_Export.json`
4. Open in text editor
5. **Verify:** Valid JSON format
6. **Verify:** Contains all tables as objects
7. **Verify:** Passwords redacted

**Expected Result:**
- ✅ JSON file downloads
- ✅ Valid JSON structure
- ✅ All data included

---

## Test Suite 6: SLD Attachment (Existing Feature)

### Test 6.1: Attach SLD to Estimate
**User:** JE

**Steps:**
1. Create new estimate
2. Check "SLD Enclosed" checkbox
3. **Verify:** File upload field appears
4. Upload a PDF/DWG file
5. Save estimate
6. View estimate
7. **Verify:** SLD attachment link appears
8. Click link
9. **Verify:** File downloads/opens

**Expected Result:**
- ✅ SLD file uploads successfully
- ✅ File accessible from estimate view

---

## Regression Tests (Ensure Old Features Still Work)

### Regression 1: Regular Estimate Flow (Non-Deposit Work)
**Test:** Create and approve a regular estimate (not deposit work)
**Expected:** All existing functionality works as before (with new AO step)

### Regression 2: WIM Generation for Regular Estimates
**Test:** Generate WIM for non-deposit work estimate
**Expected:** WIM number uses budget head code (not "DW")

### Regression 3: Regular Indent (Non-Deposit Work)
**Test:** Create indent for regular WIM
**Expected:** No deposit receipt fields appear

### Regression 4: Existing Reports
**Test:** Access and download existing reports (Estimate, WIM, SIN, SRN PDFs)
**Expected:** All existing reports work correctly

---

## Common Issues & Solutions

### Issue: Old UI Still Showing
**Symptoms:**
- "Sanction Work" button appears in review modal
- No "Forward to AO" button
- No sanction form fields

**Solutions:**
1. Clear browser cache: `Ctrl + Shift + R`
2. Try incognito/private window
3. Restart frontend server
4. Check browser console (F12) for errors

---

### Issue: Budget Head NaN Error
**Symptoms:**
- Error when creating Deposit Work estimate
- "budget_head_id: NaN" in error message

**Solutions:**
1. Verify DW budget head exists:
   ```bash
   cd backend
   node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.budgetHead.findMany({ where: { budget_head_code: 'DW' } }).then(r => console.log(r)).finally(() => p.$disconnect())"
   ```
2. If not found, run seed:
   ```bash
   node prisma/seed.js
   ```

---

### Issue: File Upload Fails
**Symptoms:**
- Error when uploading SLD, sanction, or deposit receipt files
- "ENOENT: no such file or directory" error

**Solutions:**
1. Ensure directories exist:
   ```bash
   cd backend
   mkdir -p uploads/sld uploads/sanction uploads/deposit-receipts
   ```
2. Check file permissions
3. Restart backend server

---

### Issue: AO Can't See Estimates
**Symptoms:**
- AO logs in but sees no pending estimates
- Estimates forwarded to AO don't appear

**Solutions:**
1. Verify estimate status is exactly "Submitted_to_AO"
2. Verify user role is "AO" in database
3. Check PENDING_FOR_ROLE includes AO in EstimateList.js
4. Clear browser cache

---

### Issue: Sanction Form Not Visible
**Symptoms:**
- Estimate status is "Cleared by AO"
- But no sanction form appears

**Solutions:**
1. Make sure you're on the FULL VIEW page (not the quick review modal)
2. Click "View" button, not "Review" button
3. Scroll down to see the sanction panel
4. Verify user has DOP authority for the amount
5. Clear browser cache

---

## Test Results Summary

| Test Suite | Test # | Description | Status | Notes |
|------------|--------|-------------|--------|-------|
| Suite 1 | 1.1 | Create Deposit Work Estimate | ⬜ | |
| Suite 1 | 1.2 | Approve Deposit Work | ⬜ | |
| Suite 1 | 1.3 | Generate WIM (DW code) | ⬜ | |
| Suite 1 | 1.4 | Indent with Deposit Receipt | ⬜ | |
| Suite 2 | 2.1 | Forward to AO | ⬜ | |
| Suite 2 | 2.2 | AO Clears Budget Head | ⬜ | |
| Suite 2 | 2.3 | Sanction with Attachment | ⬜ | |
| Suite 2 | 2.4 | Verify Sanction in WIM | ⬜ | |
| Suite 3 | 3.1 | Partially Paid Status | ⬜ | |
| Suite 3 | 3.2 | Complete Paid Status | ⬜ | |
| Suite 4 | 4.1 | Access AO Reports | ⬜ | |
| Suite 4 | 4.2 | Export Registers CSV | ⬜ | |
| Suite 4 | 4.3 | Export Registers PDF | ⬜ | |
| Suite 5 | 5.1 | Export Database CSV | ⬜ | |
| Suite 5 | 5.2 | Export Database JSON | ⬜ | |
| Suite 6 | 6.1 | SLD Attachment | ⬜ | |

**Legend:** ⬜ Not Tested | ✅ Passed | ❌ Failed

---

## Final Checklist Before Marking Complete

- [ ] All backend changes applied
- [ ] All frontend changes applied
- [ ] Database seeded with DW budget head
- [ ] Backend server restarted
- [ ] Frontend server restarted
- [ ] Browser cache cleared
- [ ] At least one complete flow tested successfully
- [ ] No console errors in browser
- [ ] No errors in backend logs
- [ ] All file uploads working
- [ ] All exports working

**Once all items checked, the implementation is complete and ready for production! ✅**
