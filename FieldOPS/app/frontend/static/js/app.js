const API_BASE = '/api/v1';

let currentProblemId = null;

document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    loadInitialData();
});

function initTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            
            tab.classList.add('active');
            const target = tab.getAttribute('data-tab');
            const panel = document.getElementById(`panel-${target}`);
            if (panel) panel.classList.add('active');
        });
    });
}

async function loadInitialData() {
    try {
        await loadProblems();
        await loadTelemetry();
        await loadDocuments();
        await loadPendingReviews();
        await loadERPRecords();
        await loadIncidents();
        await loadEvaluations();
    } catch (e) {
        console.error('Error loading initial data:', e);
    }
}

// 1. Problem Discovery
async function loadProblems() {
    const res = await fetch(`${API_BASE}/problems`);
    const data = await res.json();
    if (data && data.length > 0) {
        const prob = data[0];
        currentProblemId = prob.id;
        renderProblemDetails(prob);
        loadWorkflows(prob.id);
        loadArchitecture(prob.id);
    }
}

function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
}

function setElHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
}

function renderProblemDetails(prob) {
    setElText('prob-title', prob.title);
    setElText('prob-domain', prob.domain);
    setElText('prob-status', prob.status);
    setElText('prob-desc', prob.description);
    setElText('prob-impact', prob.business_impact || 'N/A');
    setElText('prob-constraints', prob.constraints || 'N/A');
    setElText('prob-criteria', prob.success_criteria || 'N/A');
    setElText('prob-outcomes', prob.expected_outcomes || 'N/A');

    // Baseline metrics
    const baselineTbody = document.getElementById('baseline-tbody');
    baselineTbody.innerHTML = '';
    (prob.baseline_metrics || []).forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${b.metric_name}</strong></td>
            <td><span style="color: #f43f5e; font-weight: 600;">${b.current_value} ${b.unit}</span></td>
            <td><span style="color: #10b981; font-weight: 600;">${b.target_value} ${b.unit}</span></td>
            <td>$${(b.annual_financial_cost || 0).toLocaleString()}</td>
            <td><small style="color: #94a3b8;">${b.notes || ''}</small></td>
        `;
        baselineTbody.appendChild(tr);
    });

    // Clarification questions
    const clarifContainer = document.getElementById('clarif-container');
    clarifContainer.innerHTML = '';
    (prob.clarification_questions || []).forEach(q => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.marginBottom = '1rem';
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <span class="brand-badge">${q.category}</span>
                <span style="font-size: 0.75rem; color: ${q.status === 'ANSWERED' ? '#10b981' : '#f59e0b'}; font-weight: 600;">
                    ${q.status}
                </span>
            </div>
            <p style="font-size: 0.9rem; font-weight: 600; margin-bottom: 0.5rem;">${q.question}</p>
            ${q.answer ? 
                `<p style="font-size: 0.85rem; color: #38bdf8; background: rgba(56,189,248,0.08); padding: 6px 12px; border-radius: 6px;"><strong>Answer:</strong> ${q.answer}</p>` :
                `<div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                    <input type="text" class="input-field" placeholder="Provide operational specification..." id="clarif-input-${q.id}" value="${(q.options && q.options[1]) || ''}">
                    <button class="btn btn-primary" onclick="submitClarification('${q.id}')">Submit</button>
                 </div>`
            }
        `;
        clarifContainer.appendChild(div);
    });
}

async function submitClarification(qId) {
    const input = document.getElementById(`clarif-input-${qId}`);
    if (!input || !input.value.trim()) return;

    await fetch(`${API_BASE}/problems/${currentProblemId}/clarify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question_id: qId, answer: input.value.trim() })
    });
    alert('Clarification answer recorded successfully!');
    loadProblems();
}

// 2. Workflows
async function loadWorkflows(problemId) {
    const res = await fetch(`${API_BASE}/problems/${problemId}/workflows`);
    const data = await res.json();
    const asIs = data.find(w => w.workflow_type === 'AS-IS');
    const toBe = data.find(w => w.workflow_type === 'TO-BE');

    if (asIs) {
        document.getElementById('as-is-cycle').innerText = `${asIs.cycle_time_minutes}m`;
        document.getElementById('as-is-touch').innerText = `${asIs.human_touchpoints}`;
        document.getElementById('as-is-err').innerText = `${asIs.error_rate_pct}%`;
        document.getElementById('as-is-mermaid').innerText = asIs.diagram_mermaid || '';
    }

    if (toBe) {
        document.getElementById('to-be-cycle').innerText = `${toBe.cycle_time_minutes}m`;
        document.getElementById('to-be-touch').innerText = `${toBe.human_touchpoints}`;
        document.getElementById('to-be-err').innerText = `${toBe.error_rate_pct}%`;
        document.getElementById('to-be-mermaid').innerText = toBe.diagram_mermaid || '';
    }
}

// 3. Architecture
async function loadArchitecture(problemId) {
    const res = await fetch(`${API_BASE}/problems/${problemId}/architecture`);
    const options = await res.json();
    const archContainer = document.getElementById('arch-cards');
    archContainer.innerHTML = '';

    options.forEach(opt => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.gridColumn = 'span 6';
        if (opt.is_recommended) div.style.borderColor = '#38bdf8';
        div.innerHTML = `
            <div class="card-header">
                <div>
                    <div class="card-title">${opt.title}</div>
                    <div class="card-subtitle">SLA Latency: ${opt.latency_sla_ms}ms | Monthly Cost: $${opt.cost_estimate_monthly}</div>
                </div>
                ${opt.is_recommended ? '<span class="brand-badge" style="background: rgba(16,185,129,0.15); color: #10b981;">RECOMMENDED</span>' : ''}
            </div>
            <p style="font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.75rem;">${opt.description}</p>
            <div style="font-size: 0.8rem; margin-bottom: 0.5rem;"><strong>Components:</strong> ${opt.components_json.join(', ')}</div>
            <div style="font-size: 0.8rem; margin-bottom: 0.5rem; color: #10b981;"><strong>Pros:</strong> ${opt.pros_json.join(' • ')}</div>
            <div style="font-size: 0.8rem; color: #f43f5e;"><strong>Trade-offs:</strong> ${opt.cons_json.join(' • ')}</div>
        `;
        archContainer.appendChild(div);
    });

    const adrRes = await fetch(`${API_BASE}/problems/${problemId}/architecture/adrs`);
    const adrs = await adrRes.json();
    const adrTbody = document.getElementById('adr-tbody');
    adrTbody.innerHTML = '';
    adrs.forEach(a => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${a.adr_number}</strong></td>
            <td><strong>${a.title}</strong></td>
            <td><span class="brand-badge">${a.status}</span></td>
            <td><small style="color: #94a3b8;">${a.decision}</small></td>
        `;
        adrTbody.appendChild(tr);
    });
}

// 4. Documents & RAG
async function loadDocuments() {
    const res = await fetch(`${API_BASE}/documents`);
    const docs = await res.json();
    const tbody = document.getElementById('docs-tbody');
    tbody.innerHTML = '';

    docs.forEach(d => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${d.filename}</strong></td>
            <td><span class="brand-badge">${d.document_type}</span></td>
            <td>${(d.file_size_bytes / 1024).toFixed(1)} KB</td>
            <td><span class="status-pill" style="color: #10b981;">${d.status}</span></td>
            <td><code>${d.checksum_sha256.substring(0, 10)}...</code></td>
            <td><button class="btn btn-secondary" style="padding: 2px 8px; font-size: 0.75rem;" onclick="viewDocDetails('${d.id}')">Inspect</button></td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('stat-docs').innerText = docs.length;
}

async function uploadDocument(e) {
    e.preventDefault();
    const fileInput = document.getElementById('doc-file-input');
    const docType = document.getElementById('doc-type-select').value;
    if (!fileInput.files.length) return;

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);
    formData.append('document_type', docType);
    if (currentProblemId) formData.append('problem_id', currentProblemId);

    const btn = document.getElementById('upload-btn');
    btn.disabled = true;
    btn.innerText = 'Indexing & Embedding...';

    try {
        await fetch(`${API_BASE}/documents/upload`, {
            method: 'POST',
            body: formData
        });
        alert('Document uploaded, parsed, and indexed with hybrid embeddings!');
        fileInput.value = '';
        loadDocuments();
    } catch (err) {
        alert('Upload failed: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Upload & Ingest';
    }
}

async function runRAGQuery() {
    const query = document.getElementById('rag-query-input').value.trim();
    if (!query) return;

    const resBox = document.getElementById('rag-result-box');
    resBox.innerHTML = '<p style="color: #94a3b8;">Executing BM25 + Dense Vector Hybrid Search with RRF...</p>';

    const res = await fetch(`${API_BASE}/rag/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query, problem_id: currentProblemId, top_k: 4 })
    });
    const data = await res.json();

    let citationsHtml = '';
    (data.citations || []).forEach(c => {
        citationsHtml += `
            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 6px; margin-top: 6px; font-size: 0.8rem;">
                <span class="brand-badge">[Doc: ${c.filename}, Page ${c.page}]</span>
                <p style="color: #cbd5e1; margin-top: 4px;">"${c.excerpt}"</p>
            </div>
        `;
    });

    resBox.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <span class="brand-badge" style="background: rgba(16,185,129,0.15); color: #10b981;">Confidence: ${(data.confidence_score * 100).toFixed(0)}%</span>
            <span style="font-size: 0.75rem; color: #94a3b8;">Groundedness: ${data.groundedness_verified ? 'VERIFIED' : 'UNCONFIRMED'}</span>
        </div>
        <p style="font-size: 0.95rem; font-weight: 500; color: #f8fafc; margin-bottom: 1rem;">${data.answer}</p>
        <div style="border-top: 1px solid var(--border-color); padding-top: 0.75rem;">
            <div style="font-size: 0.75rem; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Retrieved Evidence Sources:</div>
            ${citationsHtml || '<p style="font-size: 0.8rem; color: #64748b;">No direct citations found.</p>'}
        </div>
    `;
    loadTelemetry();
}

// 5. Agent Workflow Engine
async function triggerAgent() {
    const goal = document.getElementById('agent-goal-input').value.trim();
    const btn = document.getElementById('agent-run-btn');
    btn.disabled = true;
    btn.innerText = 'Agent Operating...';

    const container = document.getElementById('agent-steps-container');
    container.innerHTML = '<p style="color: #94a3b8;">Initializing Agentic Workflow State Machine...</p>';

    try {
        const res = await fetch(`${API_BASE}/agent/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                goal: goal || 'Automate document classification, structured extraction, and ERP synchronization',
                problem_id: currentProblemId,
                auto_escalate_uncertain: true
            })
        });
        const run = await res.json();
        renderAgentRun(run);
        loadPendingReviews();
        loadERPRecords();
        loadTelemetry();
    } catch (err) {
        alert('Agent execution error: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Run Autonomous Agent';
    }
}

function renderAgentRun(run) {
    const container = document.getElementById('agent-steps-container');
    container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; background: rgba(56,189,248,0.06); padding: 12px 16px; border-radius: 8px; border: 1px solid rgba(56,189,248,0.2);">
            <div>
                <strong style="color: #38bdf8;">Execution Status: ${run.status}</strong>
                <p style="font-size: 0.8rem; color: #94a3b8;">${run.result_summary || 'In progress...'}</p>
            </div>
            <span class="status-pill">${run.current_state}</span>
        </div>
    `;

    (run.steps || []).forEach(s => {
        const isEsc = s.status === 'ESCALATED';
        const item = document.createElement('div');
        item.className = 'step-item';
        item.innerHTML = `
            <div class="step-badge ${isEsc ? 'escalated' : ''}">${s.step_index}</div>
            <div class="step-body">
                <div class="step-title">
                    <span>${s.state} ${s.tool_name ? `<code>[${s.tool_name}]</code>` : ''}</span>
                    <span style="font-size: 0.75rem; color: ${isEsc ? '#f43f5e' : '#10b981'}; font-weight: 600;">${s.status}</span>
                </div>
                <div class="step-desc">${s.thought || ''}</div>
                ${s.tool_output_json ? `<pre style="margin-top: 8px;">${JSON.stringify(s.tool_output_json, null, 2)}</pre>` : ''}
            </div>
        `;
        container.appendChild(item);
    });
}

// 6. Human Review Gates
async function loadPendingReviews() {
    const res = await fetch(`${API_BASE}/reviews/pending`);
    const tasks = await res.json();
    const container = document.getElementById('review-queue-container');
    container.innerHTML = '';

    document.getElementById('badge-reviews').innerText = tasks.length;
    document.getElementById('stat-reviews').innerText = tasks.length;

    if (!tasks.length) {
        container.innerHTML = '<p style="color: #64748b; font-size: 0.9rem;">No pending approvals in queue. All automated operations within safety thresholds.</p>';
        return;
    }

    tasks.forEach(t => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.marginBottom = '1.25rem';
        div.style.borderColor = t.risk_level === 'HIGH' ? '#f43f5e' : '#f59e0b';
        div.innerHTML = `
            <div class="card-header">
                <div>
                    <div class="card-title">${t.title}</div>
                    <div class="card-subtitle">Proposed Action: ${t.proposed_action}</div>
                </div>
                <span class="brand-badge" style="background: rgba(244,63,94,0.15); color: #f43f5e;">RISK: ${t.risk_level}</span>
            </div>
            <div style="background: rgba(244,63,94,0.06); padding: 10px 14px; border-radius: 6px; font-size: 0.85rem; color: #fca5a5; margin-bottom: 1rem;">
                <strong>Reason for Escalation:</strong> ${t.reason_for_escalation}
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="font-size: 0.8rem; color: #94a3b8; font-weight: 600;">Reviewer Comments / Override Instructions:</label>
                <input type="text" class="input-field" id="review-comment-${t.id}" placeholder="e.g. Verified tax filing with supplier directly; approved.">
            </div>
            <div style="display: flex; gap: 0.75rem;">
                <button class="btn btn-success" onclick="decideReview('${t.id}', 'APPROVED')">Approve & Dispatch to ERP</button>
                <button class="btn btn-danger" onclick="decideReview('${t.id}', 'REJECTED')">Reject Transaction</button>
            </div>
        `;
        container.appendChild(div);
    });
}

async function decideReview(taskId, decision) {
    const commentInput = document.getElementById(`review-comment-${taskId}`);
    const comments = commentInput ? commentInput.value.trim() : '';

    await fetch(`${API_BASE}/reviews/${taskId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: decision, comments: comments, reviewer_role: 'reviewer' })
    });

    alert(`Review decision '${decision}' submitted successfully!`);
    loadPendingReviews();
    loadERPRecords();
    loadTelemetry();
}

// 7. Mock ERP
async function loadERPRecords() {
    const res = await fetch(`${API_BASE}/mock-erp/records`);
    const records = await res.json();
    const tbody = document.getElementById('erp-tbody');
    tbody.innerHTML = '';

    records.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${r.reference_number}</code></td>
            <td><span class="brand-badge">${r.record_type}</span></td>
            <td>$${((r.payload_json && r.payload_json.total_amount) || 0).toLocaleString()}</td>
            <td><span class="status-pill" style="color: #10b981;">${r.status}</span></td>
            <td><small style="color: #94a3b8;">${new Date(r.created_at).toLocaleTimeString()}</small></td>
        `;
        tbody.appendChild(tr);
    });
}

async function setFailureSimulation(mode) {
    await fetch(`${API_BASE}/mock-erp/simulate-failure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: mode })
    });
    alert(`Mock ERP failure mode configured: ${mode || 'NORMAL'}`);
}

// 8. Diagnostics
async function loadIncidents() {
    const res = await fetch(`${API_BASE}/diagnostics/incidents`);
    const incidents = await res.json();
    const container = document.getElementById('incidents-container');
    container.innerHTML = '';

    incidents.forEach(inc => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.marginBottom = '1rem';
        div.innerHTML = `
            <div class="card-header">
                <div>
                    <span class="brand-badge" style="color: #f43f5e;">${inc.incident_number}</span>
                    <strong style="margin-left: 8px;">${inc.title}</strong>
                </div>
                <span class="status-pill">${inc.is_resolved ? 'RESOLVED' : 'ACTIVE'}</span>
            </div>
            <p style="font-size: 0.85rem; color: #f87171; margin-bottom: 0.5rem;"><strong>Category:</strong> ${inc.error_category} | Component: ${inc.affected_component}</p>
            <div style="background: rgba(0,0,0,0.3); padding: 8px 12px; border-radius: 6px; font-size: 0.8rem; color: #38bdf8; margin-bottom: 0.75rem;">
                <strong>Root Cause Analysis:</strong> ${inc.root_cause_analysis}
            </div>
            <div style="font-size: 0.8rem; color: #cbd5e1; white-space: pre-line; margin-bottom: 0.75rem;">
                <strong>Remediation Runbook:</strong>\n${inc.remediation_steps}
            </div>
            ${!inc.is_resolved ? `<button class="btn btn-secondary" style="font-size: 0.75rem;" onclick="resolveIncident('${inc.id}')">Mark Remediated</button>` : ''}
        `;
        container.appendChild(div);
    });
}

async function resolveIncident(incId) {
    await fetch(`${API_BASE}/diagnostics/incidents/${incId}/resolve`, { method: 'POST' });
    alert('Incident marked resolved.');
    loadIncidents();
}

// 9. AI Evaluations
async function loadEvaluations() {
    const res = await fetch(`${API_BASE}/evaluations/history`);
    const runs = await res.json();
    if (runs && runs.length > 0) {
        renderEvalRun(runs[0]);
    }
}

async function triggerBenchmark() {
    const btn = document.getElementById('eval-run-btn');
    btn.disabled = true;
    btn.innerText = 'Evaluating Retrieval & Grounding...';

    try {
        const res = await fetch(`${API_BASE}/evaluations/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataset_name: 'operations_golden_benchmark' })
        });
        const evalRun = await res.json();
        renderEvalRun(evalRun);
        alert('AI benchmark evaluation completed!');
    } catch (err) {
        alert('Evaluation failed: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Run Golden Evaluation Suite';
    }
}

function renderEvalRun(run) {
    document.getElementById('eval-gate-status').innerHTML = run.quality_gate_passed ?
        '<span class="brand-badge" style="background: rgba(16,185,129,0.2); color: #10b981; font-size: 0.9rem; padding: 4px 12px;">QUALITY GATE: PASSED</span>' :
        '<span class="brand-badge" style="background: rgba(244,63,94,0.2); color: #f43f5e; font-size: 0.9rem; padding: 4px 12px;">QUALITY GATE: FAILED</span>';

    document.getElementById('eval-recall').innerText = `${(run.recall_at_k * 100).toFixed(1)}%`;
    document.getElementById('eval-mrr').innerText = run.mrr.toFixed(3);
    document.getElementById('eval-faith').innerText = `${(run.faithfulness_score * 100).toFixed(1)}%`;
    document.getElementById('eval-cite').innerText = `${(run.citation_accuracy * 100).toFixed(1)}%`;
    document.getElementById('eval-p50').innerText = `${run.latency_p50_ms}ms`;

    const tbody = document.getElementById('eval-items-tbody');
    tbody.innerHTML = '';
    (run.item_results || []).forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><code>${item.test_id}</code></td>
            <td><span class="brand-badge">${item.test_category}</span></td>
            <td>${item.query_or_input.substring(0, 50)}...</td>
            <td><small style="color: #94a3b8;">${item.expected_output}</small></td>
            <td><span style="color: ${item.is_passed ? '#10b981' : '#f43f5e'}; font-weight: 700;">${item.is_passed ? 'PASS' : 'FAIL'}</span></td>
            <td>${item.latency_ms}ms</td>
        `;
        tbody.appendChild(tr);
    });
}

// 10. Telemetry & Cost
async function loadTelemetry() {
    const res = await fetch(`${API_BASE}/telemetry/summary`);
    const data = await res.json();

    document.getElementById('stat-tokens').innerText = data.total_tokens.toLocaleString();
    document.getElementById('stat-cost').innerText = `$${data.total_cost_usd.toFixed(4)}`;

    document.getElementById('tel-total-calls').innerText = data.total_calls;
    document.getElementById('tel-in-tokens').innerText = data.total_input_tokens.toLocaleString();
    document.getElementById('tel-out-tokens').innerText = data.total_output_tokens.toLocaleString();
    document.getElementById('tel-cost').innerText = `$${data.total_cost_usd.toFixed(6)}`;
    document.getElementById('tel-latency').innerText = `${data.avg_latency_ms}ms`;

    const callsRes = await fetch(`${API_BASE}/telemetry/calls?limit=10`);
    const calls = await callsRes.json();
    const tbody = document.getElementById('telemetry-tbody');
    tbody.innerHTML = '';

    calls.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="brand-badge">${c.workflow_stage}</span></td>
            <td>${c.model}</td>
            <td>${c.input_tokens} / ${c.output_tokens}</td>
            <td>$${c.total_cost.toFixed(6)}</td>
            <td>${c.duration_ms}ms</td>
            <td><span class="status-pill">${c.cost_status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// 11. Customer Acceptance & Export
async function downloadDossier() {
    if (!currentProblemId) return;
    window.open(`${API_BASE}/exports/dossier/${currentProblemId}`, '_blank');
}

async function submitSignOff() {
    const name = document.getElementById('signer-name').value.trim();
    const role = document.getElementById('signer-role').value.trim();
    const rating = document.getElementById('signer-rating').value;
    const comments = document.getElementById('signer-comments').value.trim();

    if (!name || !role) {
        alert('Please provide signer name and role');
        return;
    }

    const res = await fetch(`${API_BASE}/exports/sign-off`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            problem_id: currentProblemId,
            signer_name: name,
            signer_role: role,
            rating: parseInt(rating),
            comments: comments
        })
    });
    const data = await res.json();
    alert(`Success: ${data.message}`);
    loadProblems();
}
