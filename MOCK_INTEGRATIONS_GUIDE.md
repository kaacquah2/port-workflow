# Mock Integrations System - Student Developer Guide

## 🎓 Overview

As a student developer, you may not have access to real API credentials for external systems. This webapp includes a **complete mock integration system** that simulates all external services, allowing you to develop and test the full application without needing real API access.

## ✅ What's Included

### 1. **Mock Services Created**

All 8 critical integrations have been implemented as mock services:

| Integration | Mock Service | Location |
|------------|--------------|----------|
| **ICUMS (GRA Customs)** | ✅ | `lib/integrations/mock-icums.ts` |
| **Bank APIs** | ✅ | `lib/integrations/mock-bank-api.ts` |
| **Payment Gateway** | ✅ | `lib/integrations/mock-payment-gateway.ts` |
| **Insurance APIs** | ✅ | `lib/integrations/mock-insurance-api.ts` |
| **SMS Service** | ✅ | `lib/integrations/mock-sms-service.ts` |
| **Email Service** | ✅ | `lib/integrations/mock-email-service.ts` |
| **Shipping Line APIs** | ✅ | `lib/integrations/mock-shipping-line-api.ts` |
| **GPHA Core Systems** | ✅ | `lib/integrations/mock-gpha-core.ts` |

### 2. **Integration Manager**

Centralized system to manage all integrations:
- **Location**: `lib/integrations/integration-manager.ts`
- **Features**:
  - Toggle between mock/real/hybrid modes
  - Enable/disable integrations
  - Test integration connectivity
  - Reset mock data

### 3. **Admin UI**

Full admin interface for managing integrations:
- **Route**: `/integrations` (Admin only)
- **Features**:
  - View all integration statuses
  - Enable/disable integrations
  - Switch between mock/real modes
  - Test integrations
  - Configure real API credentials (when available)
  - Reset mock data

## 🚀 How to Use

### Accessing the Integration Management Page

1. **Login as ADMIN user**
2. **Navigate to**: Dashboard → Integrations (in sidebar)
3. **Or go directly to**: `/integrations` route

### Using Mock Services in Your Code

All mock services are automatically used when integrations are in "mock" mode. The IntegrationManager handles switching:

```typescript
import { IntegrationManager } from "@/lib/integrations/integration-manager"

// Get ICUMS service (automatically returns mock or real)
const icumsService = IntegrationManager.getICUMSService()

// Use the service
const declaration = await icumsService.submitDeclaration({
  declarationNumber: "DEC-001",
  declarationType: "import",
  hsCode: "123456",
  totalValue: 10000,
  currency: "GHS"
})
```

### Example: Using Mock ICUMS

```typescript
import { MockICUMSService } from "@/lib/integrations/mock-icums"

// Submit customs declaration
const declaration = await MockICUMSService.submitDeclaration({
  declarationNumber: "DEC-001",
  declarationType: "import",
  hsCode: "123456",
  totalValue: 10000,
  currency: "GHS"
})

// Check status
const status = await MockICUMSService.getDeclarationStatus("DEC-001")

// Get container status
const containerStatus = await MockICUMSService.getContainerStatus("CONTAINER-123")
```

### Example: Using Mock Bank API

```typescript
import { MockBankAPIService } from "@/lib/integrations/mock-bank-api"

// Verify payment
const payment = await MockBankAPIService.verifyPayment(
  "PAY-REF-001",
  5000,
  "GCB Bank"
)

// Verify mobile money
const momoPayment = await MockBankAPIService.verifyMobileMoneyPayment(
  "MM-REF-001",
  1000,
  "MTN",
  "+233241234567"
)
```

## 📋 Mock Service Features

### ICUMS Mock Service
- ✅ Submit customs declarations
- ✅ Get declaration status (with simulated processing delays)
- ✅ Container status tracking
- ✅ Clearance verification
- ✅ Auto-calculates duty and tax
- ✅ Risk assessment simulation

### Bank API Mock Service
- ✅ Payment verification
- ✅ Bank guarantee verification
- ✅ Mobile Money payment verification (MTN, Vodafone, AirtelTigo)
- ✅ Account balance lookup
- ✅ Transaction reconciliation

### Payment Gateway Mock Service
- ✅ Initialize payments
- ✅ Verify payments
- ✅ Mobile Money processing
- ✅ Bank transfer processing
- ✅ Refund processing

### Insurance API Mock Service
- ✅ Coverage verification
- ✅ Policy status lookup
- ✅ Claim submission
- ✅ Premium calculation

### SMS Mock Service
- ✅ Send SMS messages
- ✅ OTP generation and sending
- ✅ Status updates
- ✅ Alerts
- ✅ Ghana phone number formatting

### Email Mock Service
- ✅ Send emails
- ✅ Transactional email templates
- ✅ Attachments support
- ✅ Delivery tracking

### Shipping Line Mock Service
- ✅ Vessel schedule lookup
- ✅ Manifest retrieval
- ✅ Container tracking
- ✅ ETA information

### GPHA Core Mock Service
- ✅ Berth assignment
- ✅ Yard slot allocation
- ✅ Port charges calculation
- ✅ Pilot service scheduling

## 🔄 Switching to Real APIs (When You Get Access)

When you obtain real API credentials:

1. **Go to Admin → Integrations**
2. **Select the integration** you want to configure
3. **Switch mode from "Mock" to "Real API"**
4. **Enter your API credentials**:
   - API URL
   - API Key
   - API Secret (if required)
5. **Test the integration** using the "Test" button
6. **Enable the integration**

The system will automatically use the real API instead of the mock service.

## 🧪 Testing Mock Services

### Via Admin UI

1. Navigate to **Admin → Integrations**
2. Click **"Test"** button on any integration card
3. View test results (success/failure, duration)

### Via API

```bash
# Test ICUMS integration
curl -X POST http://localhost:3000/api/integrations/test \
  -H "Content-Type: application/json" \
  -d '{"type": "icums"}'
```

### Programmatically

```typescript
import { IntegrationManager } from "@/lib/integrations/integration-manager"

const result = await IntegrationManager.testIntegration("icums")
console.log(result) // { success: true, message: "...", duration: 1234 }
```

## 🔧 API Endpoints

### Get All Integrations
```
GET /api/integrations
```

### Update Integration Config
```
PATCH /api/integrations
Body: { type: "icums", enabled: true, mode: "mock" }
```

### Test Integration
```
POST /api/integrations/test
Body: { type: "icums" }
```

### Reset Mock Data
```
POST /api/integrations/reset
```

## 📊 Mock Data Management

### Viewing Mock Data

All mock services store data in memory (Maps). You can access them for debugging:

```typescript
// ICUMS declarations
const declarations = MockICUMSService.getAllDeclarations()

// Bank payments
const payments = MockBankAPIService.getAllPayments()

// SMS messages
const messages = MockSMSService.getAllMessages()

// Email messages
const emails = MockEmailService.getAllEmails()
```

### Resetting Mock Data

**Via Admin UI:**
1. Go to **Admin → Integrations**
2. Scroll to **"Mock Data Management"** section
3. Click **"Reset All Mock Data"**

**Via API:**
```bash
curl -X POST http://localhost:3000/api/integrations/reset
```

**Programmatically:**
```typescript
import { IntegrationManager } from "@/lib/integrations/integration-manager"

IntegrationManager.resetAllMockData()
```

## 🎯 Realistic Simulation

All mock services include:
- ✅ **Realistic delays** (simulating API response times)
- ✅ **Success/failure rates** (e.g., 90% payment success, 85% email delivery)
- ✅ **Status progression** (e.g., pending → processing → completed)
- ✅ **Error simulation** (network errors, validation failures)
- ✅ **Ghana-specific data** (phone formats, currency, bank names)

## 🔐 Security Notes

- Mock services are **safe for development** - no real data is sent
- Real API credentials are stored securely (use environment variables)
- Integration Manager validates credentials before switching to real APIs
- All integration tests are logged for audit purposes

## 📝 Next Steps

1. **Start Development**: Use mock services to build your features
2. **Test Workflows**: All workflows work with mock data
3. **Get API Access**: When ready, apply for real API credentials
4. **Switch to Real**: Use Admin UI to switch to real APIs
5. **Deploy**: System works in both mock and real modes

## 🆘 Troubleshooting

### Integration Not Working?

1. Check if integration is **enabled** in Admin → Integrations
2. Verify integration is in **mock mode** (if you don't have real API access)
3. Test the integration using the **Test** button
4. Check browser console for errors

### Mock Data Not Showing?

1. Reset mock data: Admin → Integrations → Reset All Mock Data
2. Trigger actions that create mock data (submit declaration, make payment, etc.)
3. Check that services are being called correctly

### Switching to Real API Not Working?

1. Verify API credentials are correct
2. Check API URL is accessible
3. Test the integration - it will show specific error messages
4. Check network tab for API call details

## 📚 Additional Resources

- **Integration Manager**: `lib/integrations/integration-manager.ts`
- **Mock Services**: `lib/integrations/mock-*.ts`
- **Admin UI**: `components/pages/integrations-page.tsx`
- **API Routes**: `app/api/integrations/*.ts`

---

**Happy Coding! 🚀**

All integrations are ready to use in mock mode. You can develop the entire application without needing any external API access.

