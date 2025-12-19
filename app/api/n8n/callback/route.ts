import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Callback endpoint for n8n to update app state
export async function POST(request: Request) {
    try {
        const body = await request.json()
        const {
            workflowId,
            workflowName,
            status,
            result,
            entityType,
            entityId,
            updates
        } = body

        // Verify n8n callback secret
        const callbackSecret = request.headers.get('x-callback-secret')
        if (callbackSecret !== process.env.N8N_CALLBACK_SECRET) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const supabase = await createClient()

        // Update entity based on workflow result
        if (entityType && entityId && updates) {
            const { data, error } = await supabase
                .from(entityType)
                .update(updates)
                .eq('id', entityId)
                .select()
                .single()

            if (error) {
                throw error
            }

            // Log workflow completion to audit logs
            await supabase.from('audit_logs').insert({
                user_id: result?.userId || null,
                user_name: 'n8n Workflow',
                action: `WORKFLOW_${status.toUpperCase()}`,
                entity_type: entityType,
                entity_id: entityId,
                details: `Workflow ${workflowName} (${workflowId}) ${status}`,
                timestamp: new Date().toISOString(),
            })

            return NextResponse.json({
                success: true,
                updated: data
            })
        }

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('[n8n Callback] Error:', error)
        return NextResponse.json(
            { error: 'Callback processing failed', details: error.message },
            { status: 500 }
        )
    }
}

// Health check
export async function GET() {
    return NextResponse.json({
        status: 'ok',
        service: 'n8n-callback',
        timestamp: new Date().toISOString()
    })
}
