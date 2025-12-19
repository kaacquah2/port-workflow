#!/usr/bin/env node

/**
 * Node.js script to automatically import n8n workflows on container startup
 * This script waits for n8n to be ready, then imports all workflows from the workflows directory
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const N8N_URL = process.env.N8N_URL || 'http://localhost:5678';
const N8N_USER = process.env.N8N_BASIC_AUTH_USER || 'admin';
const N8N_PASSWORD = process.env.N8N_BASIC_AUTH_PASSWORD || 'admin123';
const N8N_API_KEY = process.env.N8N_API_KEY || '';
const WORKFLOWS_DIR = process.env.WORKFLOWS_DIR || '/workflows';
const MAX_RETRIES = 30;
const RETRY_DELAY = 2000;

const httpModule = N8N_URL.startsWith('https') ? https : http;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const requestOptions = {
            hostname: urlObj.hostname,
            port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            method: options.method || 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        };

        // Always use Basic Auth for workflow import (API key is optional)
        const auth = Buffer.from(`${N8N_USER}:${N8N_PASSWORD}`).toString('base64');
        requestOptions.headers['Authorization'] = `Basic ${auth}`;
        
        // Add API key if provided (for additional auth)
        if (N8N_API_KEY) {
            requestOptions.headers['X-N8N-API-KEY'] = N8N_API_KEY;
        }

        const req = httpModule.request(requestOptions, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    body: data,
                });
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        if (options.body) {
            req.write(JSON.stringify(options.body));
        }

        req.end();
    });
}

async function waitForN8n() {
    console.log('⏳ Waiting for n8n to be ready...');
    for (let i = 1; i <= MAX_RETRIES; i++) {
        try {
            const response = await makeRequest(`${N8N_URL}/api/v1/workflows`);
            if (response.statusCode === 200 || response.statusCode === 401) {
                console.log('✅ n8n is ready!');
                return true;
            }
        } catch (error) {
            // Ignore connection errors, n8n might not be up yet
        }

        if (i === MAX_RETRIES) {
            console.error(`❌ n8n did not become ready after ${MAX_RETRIES} attempts`);
            return false;
        }

        console.log(`   Attempt ${i}/${MAX_RETRIES} - waiting ${RETRY_DELAY / 1000}s...`);
        await sleep(RETRY_DELAY);
    }
    return false;
}

async function getExistingWorkflows() {
    try {
        const response = await makeRequest(`${N8N_URL}/api/v1/workflows`);
        if (response.statusCode === 200) {
            const workflows = JSON.parse(response.body);
            return workflows.data || workflows || [];
        }
    } catch (error) {
        console.error('Error fetching existing workflows:', error.message);
    }
    return [];
}

async function importWorkflow(workflowPath) {
    try {
        const workflowContent = fs.readFileSync(workflowPath, 'utf8');
        const workflowFull = JSON.parse(workflowContent);
        const workflowName = path.basename(workflowPath, '.json');

        // Clean workflow object - remove properties that API doesn't accept
        // n8n API only accepts: name, nodes, connections, settings, staticData
        // Note: 'active' and 'tags' are read-only and must be set after import
        const workflow = {
            name: workflowFull.name,
            nodes: workflowFull.nodes,
            connections: workflowFull.connections,
            settings: workflowFull.settings || {},
            staticData: workflowFull.staticData || {},
        };

        const response = await makeRequest(`${N8N_URL}/api/v1/workflows`, {
            method: 'POST',
            body: workflow,
        });

        if (response.statusCode === 200 || response.statusCode === 201) {
            console.log(`   ✅ Imported ${workflowName}`);
            return { success: true, name: workflowName };
        } else {
            console.error(`   ❌ Failed to import ${workflowName} (HTTP ${response.statusCode})`);
            console.error(`      Response: ${response.body}`);
            return { success: false, name: workflowName };
        }
    } catch (error) {
        console.error(`   ❌ Error importing ${path.basename(workflowPath)}:`, error.message);
        return { success: false, name: path.basename(workflowPath, '.json') };
    }
}

async function main() {
    console.log('🚀 Starting n8n workflow import script...\n');

    // Wait for n8n to be ready
    const n8nReady = await waitForN8n();
    if (!n8nReady) {
        process.exit(1);
    }

    // Get existing workflows
    const existingWorkflows = await getExistingWorkflows();
    const existingIds = new Set(existingWorkflows.map(w => w.id));

    // Import workflows from directory
    console.log(`📦 Importing workflows from ${WORKFLOWS_DIR}...\n`);

    let imported = 0;
    let skipped = 0;
    let failed = 0;

    try {
        const files = fs.readdirSync(WORKFLOWS_DIR);
        const workflowFiles = files.filter(f => f.endsWith('.json'));

        for (const file of workflowFiles) {
            const workflowPath = path.join(WORKFLOWS_DIR, file);
            const workflowName = path.basename(file, '.json');

            try {
                const workflowContent = fs.readFileSync(workflowPath, 'utf8');
                const workflow = JSON.parse(workflowContent);

                // Check if workflow already exists
                if (workflow.id && existingIds.has(workflow.id)) {
                    console.log(`   ⏭️  Skipping ${workflowName} (already exists)`);
                    skipped++;
                    continue;
                }

                const result = await importWorkflow(workflowPath);
                if (result.success) {
                    imported++;
                } else {
                    failed++;
                }
            } catch (error) {
                console.error(`   ❌ Error processing ${workflowName}:`, error.message);
                failed++;
            }
        }
    } catch (error) {
        console.error(`❌ Error reading workflows directory:`, error.message);
        process.exit(1);
    }

    console.log('\n📊 Import Summary:');
    console.log(`   ✅ Imported: ${imported}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log('\n✨ Workflow import complete!');
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});

