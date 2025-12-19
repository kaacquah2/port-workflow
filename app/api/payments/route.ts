import { type NextRequest, NextResponse } from "next/server"
import { getPayments, getPayment, createPayment, verifyPayment } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import { isValidUUID } from "@/lib/utils/uuid"
import { parsePagination, paginateData } from "@/lib/pagination"

async function getPaymentsHandler(request: NextRequest, context: AuthContext) {
  try {
    const { searchParams } = new URL(request.url)
    const referenceId = searchParams.get("referenceId")
    const referenceType = searchParams.get("referenceType")
    const status = searchParams.get("status")
    const type = searchParams.get("type")
    const paymentMethod = searchParams.get("paymentMethod")
    const search = searchParams.get("search")

    let payments = await getPayments()

    // Apply filters
    if (referenceId) {
      payments = payments.filter(p => p.referenceId === referenceId)
    }
    if (referenceType) {
      payments = payments.filter(p => p.referenceType === referenceType)
    }
    if (status) {
      payments = payments.filter(p => p.status === status)
    }
    if (type) {
      payments = payments.filter(p => p.type === type)
    }
    if (paymentMethod) {
      payments = payments.filter(p => p.paymentMethod === paymentMethod)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      payments = payments.filter(
        (p) =>
          p.transactionId.toLowerCase().includes(searchLower) ||
          p.referenceId.toLowerCase().includes(searchLower) ||
          (p.paidBy && p.paidBy.toLowerCase().includes(searchLower))
      )
    }

    // Sort by paid date (newest first)
    payments.sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(payments, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching payments:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const GET = withAuth(getPaymentsHandler)

async function createPaymentHandler(request: NextRequest, context: AuthContext) {
  try {
    const body = await request.json()
    const { referenceId, referenceType, type, amount, currency, paidBy, paymentMethod, transactionId } = body

    if (!referenceId || !type || !amount) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    // Use authenticated user's ID if paidBy is not provided or invalid
    const payerId = paidBy && isValidUUID(paidBy) ? paidBy : context.userId
    if (!payerId) {
      return NextResponse.json({ success: false, error: "User ID required for payment" }, { status: 400 })
    }

    // Reference ID can be UUID or text (e.g., "C002", "V001", "DEC-123456")
    // The database schema should be updated to TEXT to support both
    // For now, if it's not a UUID, we'll try to find the actual UUID from the database
    let resolvedReferenceId = referenceId
    if (!isValidUUID(referenceId)) {
      try {
        const { resolveReferenceId } = await import("@/lib/utils/uuid")
        const resolved = await resolveReferenceId(referenceId, referenceType || "cargo")
        if (resolved) {
          resolvedReferenceId = resolved
          console.log(`[Payment] Resolved reference ID "${referenceId}" to UUID "${resolved}"`)
        } else {
          // If we can't resolve it, keep the original ID
          // This will work after running migration 004_fix_payments_reference_id.sql
          console.warn(`[Payment] Reference ID "${referenceId}" is not a UUID and could not be resolved. Using as-is. Make sure to run migration 004_fix_payments_reference_id.sql`)
        }
      } catch (error) {
        console.error("[Payment] Error resolving reference ID:", error)
        // Continue with original ID - migration should allow TEXT
      }
    }

    const txnId = transactionId || `TXN${Date.now()}`
    
    // Verify payment with Bank API if integration is enabled
    let bankVerification = null
    if (IntegrationManager.isEnabled("bank") && paymentMethod !== "online") {
      try {
        const bankService = IntegrationManager.getBankAPIService()
        const bankName = paymentMethod === "mobile_money" ? "MTN Mobile Money" : "GCB Bank"
        
        if (paymentMethod === "mobile_money" && body.mobileMoneyNumber) {
          bankVerification = await bankService.verifyMobileMoneyPayment(
            txnId,
            amount,
            body.mobileMoneyProvider || "MTN",
            body.mobileMoneyNumber
          )
        } else {
          bankVerification = await bankService.verifyPayment(txnId, amount, bankName)
        }
        
        console.log(`[Bank API] Payment ${txnId} verification:`, bankVerification.status)
      } catch (error) {
        console.error("[Bank API] Failed to verify payment:", error)
        // Continue with local processing if bank verification fails
      }
    }

    // Process online payment with Payment Gateway if integration is enabled
    let gatewayPayment = null
    if (IntegrationManager.isEnabled("payment_gateway") && paymentMethod === "online") {
      try {
        const gatewayService = IntegrationManager.getPaymentGatewayService()
        gatewayPayment = await gatewayService.initializePayment({
          amount,
          currency: currency || "GHS",
          email: body.email || `${paidBy}@gpha.gov.gh`,
          reference: txnId,
          metadata: { referenceId, referenceType, type },
        })
        console.log(`[Payment Gateway] Payment ${txnId} initialized:`, gatewayPayment.reference)
      } catch (error) {
        console.error("[Payment Gateway] Failed to initialize payment:", error)
      }
    }

    // Determine payment status based on verification results
    let paymentStatus: "verified" | "pending_verification" | "rejected" = "pending_verification"
    
    if (bankVerification) {
      if (bankVerification.status === "verified") {
        paymentStatus = "verified"
      } else if (bankVerification.status === "failed") {
        paymentStatus = "rejected"
      }
    } else if (gatewayPayment) {
      if (gatewayPayment.status === "success") {
        paymentStatus = "verified"
      } else if (gatewayPayment.status === "failed") {
        paymentStatus = "rejected"
      }
    }

    const payment = await createPayment({
      referenceId: resolvedReferenceId,
      referenceType: referenceType || "cargo",
      type,
      amount,
      currency: currency || "GHS",
      paidBy: payerId,
      paymentMethod: paymentMethod || "bank_transfer",
      transactionId: txnId,
      status: paymentStatus,
      paidAt: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      message: "Payment recorded successfully",
      data: {
        ...payment,
        bankVerification: bankVerification ? {
          status: bankVerification.status,
          verifiedAt: bankVerification.verifiedAt,
        } : null,
        gatewayPayment: gatewayPayment ? {
          reference: gatewayPayment.reference,
          authorizationUrl: gatewayPayment.authorizationUrl,
        } : null,
      },
    })
  } catch (error: any) {
    console.error("Error creating payment:", error)
    
    // Provide helpful error messages for common issues
    if (error.code === '22P02' && error.message?.includes('uuid')) {
      return NextResponse.json({ 
        success: false, 
        error: `Database schema issue: Reference ID must be a UUID. Please run migration 004_fix_payments_reference_id.sql to allow text reference IDs. Original error: ${error.message}` 
      }, { status: 500 })
    }
    
    if (error.code === '42501') {
      return NextResponse.json({ 
        success: false, 
        error: `RLS policy violation: Payment creation blocked by Row Level Security. Please run migration 005_add_payments_insert_policy.sql to add INSERT policies. The system will attempt to use admin client as fallback. Original error: ${error.message}` 
      }, { status: 500 })
    }
    
    return NextResponse.json({ success: false, error: error.message || "Failed to create payment" }, { status: 500 })
  }
}

export const POST = withAuth(createPaymentHandler)

async function updatePaymentHandler(request: NextRequest, context: AuthContext) {
  try {
    // Permission check is handled by withAuth wrapper with 'canVerifyFinance' permission
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Payment ID required" }, { status: 400 })
    }

    // If verifying payment
    if (body.verified === true && body.verifiedBy) {
      const payment = await verifyPayment(id, body.verifiedBy)
      if (!payment) {
        return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 })
      }
      
      // Verify with Bank API if integration is enabled and not already verified
      if (IntegrationManager.isEnabled("bank") && payment.status !== "verified") {
        try {
          const bankService = IntegrationManager.getBankAPIService()
          const bankName = payment.paymentMethod === "mobile_money" ? "MTN Mobile Money" : "GCB Bank"
          const bankStatus = await bankService.getPaymentStatus(payment.transactionId)
          
          if (bankStatus && bankStatus.status === "verified") {
            console.log(`[Bank API] Payment ${payment.transactionId} verified by bank`)
          }
        } catch (error) {
          console.error("[Bank API] Failed to verify payment:", error)
        }
      }
      
      return NextResponse.json({
        success: true,
        message: "Payment verified successfully",
        data: payment,
      })
    }

    // Otherwise update payment (need to add updatePayment function or use direct Supabase)
    const supabase = await createClient()
    const { data: payment, error } = await supabase
      .from('payments')
      .update(body)
      .eq('id', id)
      .select()
      .single()

    if (error || !payment) {
      return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: "Payment updated successfully",
      data: payment,
    })
  } catch (error: any) {
    console.error("Error updating payment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const PATCH = withAuth(updatePaymentHandler, ['canVerifyFinance'])

async function deletePaymentHandler(request: NextRequest, context: AuthContext) {
  try {
    // Only admins can delete payments
    if (!context.userRole || context.userRole !== 'ADMIN') {
      return NextResponse.json({ success: false, error: "Insufficient permissions to delete payments" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Payment ID required" }, { status: 400 })
    }

    // Get payment before deleting
    const payment = await getPayment(id)
    if (!payment) {
      return NextResponse.json({ success: false, error: "Payment not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('payments').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Payment deleted successfully",
      data: payment,
    })
  } catch (error: any) {
    console.error("Error deleting payment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const DELETE = withAuth(deletePaymentHandler, ['canManageUsers'])
