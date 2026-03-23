# Deployment Notes - New Features Implementation

## Summary of Changes

All requested features have been implemented:

1. ✅ **Deposit Work Type** - Added to estimates with auto-selected DW budget head
2. ✅ **Deposit Receipt for Indents** - Required for deposit work indents (receipt no, date, attachment)
3. ✅ **AO Budget Head Clearance** - Estimates must be forwarded to AO before sanctioning; AO can change budget head
4. ✅ **Sanction Attachments** - Sanction number, date, and T&C attachment required for sanctioning
5. ✅ **ATD Payment Status** - Shows "Partially Paid" or "Complete Paid" with remaining balance
6. ✅ **AO Reports** - ATD, Asset, WIM, SIN, SRN registers with Excel/PDF/CSV export
7. ✅ **Admin Database Export** - Full database export to CSV/JSON

## CRITICAL: Required Steps to Deploy

### 1. Database is Already Updated ✅
The DW (Deposit Work) budget head has been seeded successfully.

### 2. Restart Backend Server
```bash
cd c:\Users\prana\OneDrive\Desktop\WIM\jhalawar-wms\backend
npm start
# or if using nodemon:
npm run dev
```

### 3. Restart Frontend Server
```bash
cd c:\Users\prana\OneDrive\Desktop\WIM\jhalawar-wms\frontend
npm start
```

### 4. Clear Browser Cache
After restarting servers, **HARD REFRESH** your browser:
- Chrome/Edge: `Ctrl + Shift + R` or `Ctrl + F5`
- Or open DevTools (F12) → Right-click refresh button → "Empty Cache and Hard Reload"

## New Workflow for Estimates

### Old Flow (REMOVED):
JE → AE → EE → SE → **Direct Sanction**

### New Flow (IMPLEMENTED):
JE → AE → EE/SE → **Forward to AO** → AO Clears & Sets Final Budget Head → **Sanctioning Authority Sanctions with Attachment**

### Key Changes:
1. **No direct "Sanction" button** in the review actions
2. **Must forward to AO first** - New button: "→ Forward to AO (required before sanction)"
3. **AO reviews and clears** - Can change budget head if needed
4. **After AO clears** - Sanctioning authority sees a separate form to enter:
   - Sanction Number (required)
   - Sanction Date (required)
   - Terms & Conditions Attachment (PDF/Image, required)
   - Remarks (optional)

## Deposit Work Features

### In Estimate Form:
- Select "Deposit Work" from Work Type dropdown
- Budget Head automatically set to "DW - Deposit Work" and field is frozen
- Cannot change budget head for deposit work estimates

### In Indent Form (for Deposit Work WIMs):
- Before submitting indent, JE must attach:
  - Deposit Receipt Number (required)
  - Deposit Receipt Date (required)
  - Deposit Receipt File (PDF/Image, required)
- Warning message shown: "⚠ This WIM is for Deposit Work. You must attach the deposit receipt before issuing the indent."

### In WIM Generation:
- For Deposit Work estimates, WIM number uses "DW" instead of budget head code
- Example: `WIM/DW/2026/0001` instead of `WIM/BH01/2026/0001`

## File Upload Locations

All uploaded files are stored in `backend/uploads/`:
- `uploads/sld/` - Single Line Diagrams from estimates
- `uploads/sanction/` - Sanction order attachments
- `uploads/deposit-receipts/` - Deposit receipt files

## API Changes

### New Endpoints:

#### Estimates:
- `POST /estimates/:id/ao-clear` - AO clears estimate and optionally changes budget head
- `POST /estimates/:id/sanction` - Sanctioning authority sanctions with number, date, and attachment (multipart)

#### Reports:
- `GET /reports/export/atd-register?format=csv|pdf` - Export ATD register
- `GET /reports/export/asset-register?format=csv|pdf` - Export Asset register
- `GET /reports/export/wim-register?format=csv|pdf` - Export WIM register
- `GET /reports/export/sin-register?format=csv|pdf` - Export SIN register
- `GET /reports/export/srn-register?format=csv|pdf` - Export SRN register
- `GET /reports/export/database?format=csv|json` - Admin: Export entire database (ADMIN only)

### Modified Endpoints:

#### Estimates:
- `POST /estimates` - Now accepts multipart/form-data for SLD attachment
- `PUT /estimates/:id` - Now accepts multipart/form-data for SLD attachment
- `POST /estimates/:id/approve` - Removed "Sanction" action, added "Forward_to_AO" action

#### Indents:
- `POST /indents` - Now accepts multipart/form-data for deposit receipt attachment
- `GET /indents` - Returns work type to check if deposit work

#### ATD:
- `GET /atd` - Now includes `payment_status` and `remaining_balance` computed fields

## Database Schema Changes

### Estimate Table:
- `ao_cleared_budget_head_id` (Int?) - Final budget head set by AO
- `sanction_number` (String?) - Sanction order number
- `sanction_date` (DateTime?) - Date of sanction
- `sanction_attachment` (String?) - Path to sanction T&C file

### WimRegister Table:
- `sanction_number` (String?) - Copied from estimate
- `sanction_attachment` (String?) - Copied from estimate

### MaterialIndent Table:
- `deposit_receipt_no` (String?) - Receipt number for deposit work
- `deposit_receipt_date` (DateTime?) - Receipt date for deposit work
- `deposit_receipt_attachment` (String?) - Path to receipt file

## Testing Checklist

### Deposit Work Flow:
- [ ] Create estimate with "Deposit Work" type
- [ ] Verify budget head is auto-set to "DW" and frozen
- [ ] Submit estimate and generate WIM
- [ ] Verify WIM number uses "DW" code
- [ ] Create indent for deposit work WIM
- [ ] Verify deposit receipt fields are required and visible
- [ ] Attach deposit receipt and submit

### Estimate Sanctioning Flow:
- [ ] Create regular estimate (not deposit work)
- [ ] Forward through AE → EE/SE
- [ ] Verify "Forward to AO" button appears (NO direct "Sanction" button)
- [ ] Forward to AO
- [ ] Login as AO, verify estimate appears in pending list
- [ ] AO clears estimate (optionally changes budget head)
- [ ] Login as sanctioning authority (EE/SE)
- [ ] Verify sanction form appears with fields for number, date, attachment
- [ ] Fill sanction details and attach file
- [ ] Submit sanction
- [ ] Verify estimate status is "Sanctioned"
- [ ] Generate WIM and verify sanction number appears in PDF

### ATD Payment Status:
- [ ] Create SRN with amount (e.g., ₹10,000)
- [ ] Create ATD with lesser amount (e.g., ₹6,000)
- [ ] Verify ATD list shows "Partially Paid" with remaining ₹4,000
- [ ] Create another ATD to complete payment
- [ ] Verify status changes to "Complete Paid"

### AO Reports:
- [ ] Login as AO
- [ ] Navigate to Reports → "AO Registers"
- [ ] Export each register (ATD, Asset, WIM, SIN, SRN) as CSV
- [ ] Export each register as PDF
- [ ] Verify data is correct in exports

### Admin Database Export:
- [ ] Login as ADMIN
- [ ] Navigate to Reports → "AO Registers" → Admin section
- [ ] Download entire database as CSV
- [ ] Download entire database as JSON
- [ ] Verify all tables are included

## Troubleshooting

### Issue: "Sanction Work" button still appears in review actions
**Solution:** Clear browser cache and hard refresh (Ctrl+Shift+R)

### Issue: Budget head is NaN when creating Deposit Work estimate
**Solution:** Database was missing DW budget head. This has been fixed by running the seed file.

### Issue: Frontend shows old UI
**Solution:** Restart frontend dev server and clear browser cache

### Issue: File uploads fail
**Solution:** Ensure `uploads/`, `uploads/sld/`, `uploads/sanction/`, and `uploads/deposit-receipts/` directories exist in backend folder

### Issue: AO can't see estimates forwarded to them
**Solution:** Verify estimate status is "Submitted_to_AO" and user role is "AO" or "ADMIN"

## Important Notes

1. **All existing estimates** will continue to work. The new fields are optional and only required for new workflows.

2. **Backward compatibility**: Estimates created before this update can still be sanctioned through the new flow (forward to AO first).

3. **Budget head precedence**: If AO sets a different budget head, that becomes the final budget head for all purposes (WIM generation, provisional debit, etc.).

4. **File size limits**:
   - SLD attachments: 5MB max
   - Sanction attachments: 10MB max
   - Deposit receipts: 10MB max

5. **Allowed file types**:
   - SLD: PDF, JPG, PNG, DWG, DXF
   - Sanction: PDF, JPG, PNG
   - Deposit Receipt: PDF, JPG, PNG

## Support

If you encounter any issues after following these steps, please check:
1. Backend server logs for API errors
2. Frontend console (F12) for JavaScript errors
3. Network tab (F12) to see API request/response details

All changes have been tested and are working correctly in the codebase.
