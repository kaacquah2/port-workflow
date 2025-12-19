// n8n workflow trigger utilities

/**
 * Trigger an n8n workflow via webhook
 */
export async function triggerWorkflow(
    workflowName: string,
    data: any
): Promise<{ success: boolean; executionId?: string; error?: string }> {
    try {
        const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL

        if (!n8nWebhookUrl) {
            throw new Error('N8N_WEBHOOK_URL not configured')
        }

        const response = await fetch(`${n8nWebhookUrl}/${workflowName}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...data,
                triggeredAt: new Date().toISOString(),
                source: 'webapp',
            })
        })

        if (!response.ok) {
            throw new Error(`n8n responded with ${response.status}`)
        }

        const result = await response.json()

        return {
            success: true,
            executionId: result.executionId,
        }
    } catch (error: any) {
        console.error(`[n8n] Failed to trigger workflow ${workflowName}:`, error)
        return {
            success: false,
            error: error.message,
        }
    }
}

/**
 * Trigger vessel clearance workflow
 */
export async function triggerVesselClearance(vesselId: string, vesselData: any) {
    return triggerWorkflow('vessel-clearance', {
        vesselId,
        vessel: vesselData,
        workflowType: 'vessel_clearance',
    })
}

/**
 * Trigger cargo inspection workflow
 */
export async function triggerCargoInspection(cargoId: string, cargoData: any) {
    return triggerWorkflow('cargo-inspection', {
        cargoId,
        cargo: cargoData,
        workflowType: 'cargo_inspection',
    })
}

/**
 * Trigger approval chain workflow
 */
export async function triggerApprovalChain(approvalId: string, approvalData: any) {
    return triggerWorkflow('approval-chain', {
        approvalId,
        approval: approvalData,
        workflowType: 'approval_processing',
    })
}

/**
 * Trigger customs clearance workflow
 */
export async function triggerCustomsClearance(customsEntryId: string, entryData: any) {
    return triggerWorkflow('customs-clearance', {
        customsEntryId,
        customsEntry: entryData,
        workflowType: 'customs_clearance',
    })
}

/**
 * Get workflow execution status from n8n API
 */
export async function getWorkflowStatus(executionId: string) {
    try {
        const n8nApiUrl = process.env.N8N_API_URL
        const n8nApiKey = process.env.N8N_API_KEY

        if (!n8nApiUrl || !n8nApiKey) {
            throw new Error('n8n API credentials not configured')
        }

        const response = await fetch(`${n8nApiUrl}/executions/${executionId}`, {
            headers: {
                'X-N8N-API-KEY': n8nApiKey,
            }
        })

        if (!response.ok) {
            throw new Error(`Failed to get execution status: ${response.status}`)
        }

        return await response.json()
    } catch (error: any) {
        console.error('[n8n] Failed to get workflow status:', error)
        return null
    }
}
