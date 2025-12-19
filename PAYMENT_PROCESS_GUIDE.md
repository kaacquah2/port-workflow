# Payment Process Guide - Taxes, Duties & Charges

**Last Updated:** 2024  
**Status:** ✅ Fully Functional

---

## Overview

This guide explains how users pay taxes, duties, and other port-related charges in the system. The payment process is integrated with customs declarations, invoices, and port operations.

---

## Payment Flow Overview

```
1. Service/Operation → 2. Invoice Generated → 3. User Records Payment → 4. Payment Verified → 5. Invoice Marked Paid
```

---

## How Users Pay Taxes, Duties & Charges

### Method 1: Paying Customs Duties & Taxes

#### Step 1: Submit Customs Declaration
1. Navigate to **Customs** page
2. Click **"Submit Declaration"**
3. Fill in declaration details:
   - HS Code
   - Total Value
   - Currency
   - Declaration Type (Import/Export)

#### Step 2: Automatic Calculation
- **Duties** are automatically calculated based on:
  - HS Code (Harmonized System code)
  - Total value (CIF - Cost, Insurance, Freight)
  - Declaration type
- **Taxes** are automatically calculated:
  - **VAT** (12.5% on CIF + Duty)
  - **NHIL** (2.5% on CIF + Duty)
  - **GETFund** (2.5% on CIF + Duty)

#### Step 3: View Calculated Amounts
- Duty amount is displayed in the declaration
- Tax amount is displayed in the declaration
- Total amount (Duty + Taxes) is shown

#### Step 4: Record Payment
1. Navigate to **Payments** page
2. Click **"Record Payment"**
3. Fill in payment details:
   - **Reference ID**: Customs declaration number (e.g., DEC-123456)
   - **Reference Type**: Select "Customs"
   - **Payment Type**: Select "Customs Duty"
   - **Amount**: Enter the total duty + tax amount
   - **Payment Method**: Choose from:
     - Bank Transfer
     - Mobile Money
     - Cash
     - Cheque
     - Online (Payment Gateway)
   - **Transaction ID**: Enter your bank/payment reference

#### Step 5: Payment Verification
- **Automatic**: If using online payment gateway, verification is automatic
- **Manual**: Bank agents verify bank transfers and mobile money payments
- **Status**: Payment status updates to "verified" once confirmed

---

### Method 2: Paying Port Charges (Vessels, Cargo, Berths)

#### Step 1: Invoice Generation
Invoices are automatically generated for:
- **Vessel Operations**: Port entry fees, berth charges
- **Cargo Operations**: Handling fees, container fees
- **Berth Operations**: Berth rental, maintenance fees

#### Step 2: View Invoice
1. Navigate to **Invoices** page
2. Find your invoice by:
   - Invoice number
   - Reference ID (vessel/cargo/berth ID)
   - Organization name
3. View invoice details:
   - Line items with descriptions
   - Subtotal
   - Tax (15% VAT)
   - **Total amount due**

#### Step 3: Record Payment
1. Navigate to **Payments** page
2. Click **"Record Payment"**
3. Fill in payment details:
   - **Reference ID**: Invoice reference ID or invoice number
   - **Reference Type**: Select appropriate type (Vessel/Cargo/Berth)
   - **Payment Type**: Select appropriate type:
     - Port Charges
     - Storage Fees
     - Inspection Fees
     - Demurrage
   - **Amount**: Enter invoice total amount
   - **Payment Method**: Choose payment method
   - **Transaction ID**: Enter payment reference

#### Step 4: Link Payment to Invoice
1. Go back to **Invoices** page
2. Find the invoice
3. Click **"Mark as Paid"** (if payment is verified)
4. Invoice status updates to "paid"

---

## Payment Methods Available

### 1. Bank Transfer
- **Process**: Transfer funds to GPHA bank account
- **Verification**: Manual verification by bank agents
- **Timeline**: 1-3 business days
- **Status**: "pending_verification" until verified

### 2. Mobile Money
- **Providers**: MTN, Vodafone, AirtelTigo
- **Process**: Send payment via mobile money
- **Verification**: Automatic or manual verification
- **Timeline**: Immediate to 24 hours
- **Status**: "verified" if automatic, "pending_verification" if manual

### 3. Online Payment Gateway
- **Process**: Pay via integrated payment gateway
- **Verification**: Automatic verification
- **Timeline**: Immediate
- **Status**: "verified" immediately upon success

### 4. Cash
- **Process**: Pay at port office
- **Verification**: Manual verification by port staff
- **Timeline**: Immediate (upon receipt)
- **Status**: "pending_verification" until verified

### 5. Cheque
- **Process**: Submit cheque payment
- **Verification**: Manual verification after clearance
- **Timeline**: 3-5 business days
- **Status**: "pending_verification" until cleared

---

## What Gets Paid

### Customs Duties & Taxes
- **Import Duty**: Calculated based on HS code and value
- **VAT**: 12.5% on (CIF + Duty)
- **NHIL**: 2.5% on (CIF + Duty)
- **GETFund**: 2.5% on (CIF + Duty)

**Example:**
- CIF Value: GH₵100,000
- Import Duty (10%): GH₵10,000
- VAT (12.5% on 110,000): GH₵13,750
- NHIL (2.5% on 110,000): GH₵2,750
- GETFund (2.5% on 110,000): GH₵2,750
- **Total**: GH₵129,250

### Port Charges
- **Port Entry Fee**: GH₵5,000 per vessel
- **Berth Charges**: GH₵2,000 per day
- **Cargo Handling**: GH₵50 per ton
- **Container Handling**: GH₵200 per container
- **Storage Fees**: GH₵100 per container per day
- **Inspection Fees**: Variable
- **Demurrage**: Variable based on delays

**All port charges include 15% VAT**

---

## Payment Tracking

### View Payment Status
1. Go to **Payments** page
2. View all payments with status:
   - ✅ **Verified**: Payment confirmed
   - ⏳ **Pending Verification**: Awaiting verification
   - ❌ **Failed**: Payment failed or rejected

### View Invoice Status
1. Go to **Invoices** page
2. View invoice status:
   - **Draft**: Invoice created but not sent
   - **Sent**: Invoice sent to customer
   - **Paid**: Payment received and verified
   - **Overdue**: Payment past due date
   - **Cancelled**: Invoice cancelled

---

## API Endpoints for Payments

### Calculate Duties & Taxes
```http
POST /api/customs/calculate-duty
Content-Type: application/json

{
  "hsCode": "8703.23",
  "totalValue": 100000,
  "currency": "GHS",
  "declarationType": "import"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "dutyAmount": 10000,
    "taxAmount": 19250,
    "vatAmount": 13750,
    "nhilAmount": 2750,
    "getfundAmount": 2750,
    "totalAmount": 29250,
    "breakdown": [...],
    "currency": "GHS"
  }
}
```

### Record Payment
```http
POST /api/payments
Content-Type: application/json

{
  "referenceId": "DEC-123456",
  "referenceType": "customs",
  "type": "customs_duty",
  "amount": 129250,
  "currency": "GHS",
  "paidBy": "user-id",
  "paymentMethod": "bank_transfer",
  "transactionId": "TXN-789012"
}
```

### Generate Invoice
```http
POST /api/invoices
Content-Type: application/json

{
  "type": "customs",
  "referenceId": "customs-entry-id",
  "declarationNumber": "DEC-123456",
  "organizationId": "org-id",
  "organizationName": "Company Name"
}
```

---

## Integration with External Systems

### Bank API Integration
- **Automatic Verification**: Bank transfers verified via Bank API
- **Mobile Money**: MTN/Vodafone payments verified automatically
- **Status Updates**: Real-time payment status updates

### Payment Gateway Integration
- **Online Payments**: Processed via integrated payment gateway
- **Automatic Verification**: Payments verified immediately
- **Receipt Generation**: Automatic receipt generation

---

## Payment Verification Process

### Automatic Verification
- ✅ Online payments (Payment Gateway)
- ✅ Mobile Money (if integration enabled)
- ✅ Bank transfers (if Bank API integration enabled)

### Manual Verification
- ⏳ Bank transfers (manual bank verification)
- ⏳ Cash payments (port office verification)
- ⏳ Cheque payments (after clearance)

**Who Can Verify:**
- Bank Agents
- Port Executives
- Administrators

---

## Common Payment Scenarios

### Scenario 1: Paying Customs Duties
1. Submit customs declaration → Duties calculated automatically
2. View declaration → See duty and tax amounts
3. Record payment → Reference: Declaration number
4. Payment verified → Declaration cleared

### Scenario 2: Paying Vessel Charges
1. Vessel arrives → Invoice generated automatically
2. View invoice → See port entry fee + berth charges
3. Record payment → Reference: Vessel ID
4. Payment verified → Invoice marked paid

### Scenario 3: Paying Cargo Handling Fees
1. Cargo processed → Invoice generated automatically
2. View invoice → See handling fees + container fees
3. Record payment → Reference: Cargo ID
4. Payment verified → Invoice marked paid

---

## Payment Receipts

### Automatic Receipts
- Generated for verified payments
- Available in payment details
- Can be exported/downloaded

### Invoice as Receipt
- Paid invoices serve as receipts
- Can be exported as PDF
- Includes all payment details

---

## Troubleshooting

### Payment Not Showing as Verified
- **Check**: Payment status in Payments page
- **Action**: Contact bank agent for manual verification
- **Note**: Bank transfers may take 1-3 business days

### Invoice Not Marked as Paid
- **Check**: Payment is verified
- **Action**: Manually mark invoice as paid in Invoices page
- **Note**: Link payment to invoice using reference ID

### Wrong Amount Calculated
- **Check**: HS code and value are correct
- **Action**: Recalculate using `/api/customs/calculate-duty`
- **Note**: Contact customs officer if discrepancy

---

## Best Practices

1. **Always verify amounts** before recording payment
2. **Use correct reference IDs** when recording payments
3. **Keep transaction IDs** for payment tracking
4. **Check payment status** regularly
5. **Link payments to invoices** for proper accounting

---

## Summary

Users pay taxes, duties, and charges through:

1. ✅ **Automatic Calculation**: Duties and taxes calculated automatically
2. ✅ **Invoice Generation**: Invoices created for all charges
3. ✅ **Payment Recording**: Users record payments via Payments page
4. ✅ **Payment Verification**: Automatic or manual verification
5. ✅ **Invoice Updates**: Invoices marked as paid when payment verified

**The system is fully functional and ready for use!**

---

**Last Updated:** 2024  
**For Support:** See `DEPLOYMENT_GUIDE.md` or contact system administrator

