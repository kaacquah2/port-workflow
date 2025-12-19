import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { event, table, record } = body

        // Verify webhook secret for security
        const webhookSecret = request.headers.get('x-webhook-secret')
        if (webhookSecret !== process.env.N8N_WEBHOOK_SECRET) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Log the webhook event
        console.log(`[n8n Webhook] Event: ${event}, Table: ${table}`, record)

        // Trigger appropriate n8n workflow based on event
        const n8nBaseUrl = process.env.N8N_WEBHOOK_URL

        const workflowMap: Record<string, string> = {
            'vessel_created': 'vessel-clearance',
            'cargo_inspection': 'cargo-inspection',
            'approval_requested': 'approval-chain',
            'customs_submitted': 'customs-clearance',
        }

        const workflowName = workflowMap[event]
        if (workflowName && n8nBaseUrl) {
            await fetch(`${n8nBaseUrl}/${workflowName}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    event,
                    table,
                    record,
                    timestamp: new Date().toISOString(),
                })
            })
        }

        return NextResponse.json({ success: true, event, table })
    } catch (error: any) {
        console.error('[n8n Webhook] Error:', error)
        return NextResponse.json(
            { error: 'Webhook processing failed', details: error.message },
            { status: 500 }
        )
    }
}

// Health check endpoint
export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'n8n-webhook',
        timestamp: new Date().toISOString()
    })
}
