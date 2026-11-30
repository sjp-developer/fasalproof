import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import {
  advanceConversation,
  createInitialConversationState,
  parseUtteranceLocally,
} from '../services/voiceStateMachine';
import { evaluateCompletenessLocally } from '../services/localValidation';
import { cacheReportLocally, enqueueMutation, getLocalReport, listPendingMutations, removeMutation } from '../services/offlineDb';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { resolveApiBase, resolveFileUrl } from '../services/api';
import { startListening } from '../services/speech';
import { CropLossReport } from '../types';

function makeDemoReport(overrides: Partial<CropLossReport> = {}): CropLossReport {
  return {
    id: 'FP-DEMO-TVR01',
    user_id: 'demo-user-1',
    farmer_name: 'Demo Farmer',
    mobile: '9876543210',
    crop: 'paddy',
    damage_type: 'heavy_rain',
    acres: 2,
    incident_date: '2026-11-26',
    incident_time: 'Night (approx. 10:00 PM)',
    village: 'Thiruvaiyaru',
    district: 'Thanjavur',
    survey_number: '142/3A',
    policy_number: 'PMFBY-TN-2026-88412',
    latitude: 10.8819,
    longitude: 79.1046,
    status: 'READY_FOR_REPORTING',
    completeness_score: 9,
    completeness_total: 9,
    is_demo: true,
    evidence: [
      {
        id: 'ev-1',
        report_id: 'FP-DEMO-TVR01',
        category: 'wide',
        file_path: 'demo_wide.jpg',
        file_url: '/api/evidence/file/demo_wide.jpg',
        mime_type: 'image/jpeg',
        file_size: 1024,
        captured_at: '2026-11-26T18:00:00Z',
      },
      {
        id: 'ev-2',
        report_id: 'FP-DEMO-TVR01',
        category: 'closeup',
        file_path: 'demo_closeup.jpg',
        file_url: '/api/evidence/file/demo_closeup.jpg',
        mime_type: 'image/jpeg',
        file_size: 1024,
        captured_at: '2026-11-26T18:05:00Z',
      },
      {
        id: 'ev-3',
        report_id: 'FP-DEMO-TVR01',
        category: 'boundary',
        file_path: 'demo_boundary.jpg',
        file_url: '/api/evidence/file/demo_boundary.jpg',
        mime_type: 'image/jpeg',
        file_size: 1024,
        captured_at: '2026-11-26T18:10:00Z',
      },
    ],
    timeline_events: [
      {
        id: 'tl-1',
        report_id: 'FP-DEMO-TVR01',
        event_type: 'REPORT_INITIATED',
        title: 'Report Initiated',
        description: 'Demonstration report created.',
        status: 'completed',
        timestamp: '2026-11-26T17:30:00Z',
      },
      {
        id: 'tl-2',
        report_id: 'FP-DEMO-TVR01',
        event_type: 'REPORT_GENERATED',
        title: 'Structured Report Generated',
        description: 'Report finalized and ready.',
        status: 'completed',
        timestamp: '2026-11-26T18:30:00Z',
      },
    ],
    ...overrides,
  };
}

describe('FasalProof Core Modules & UI Flows', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('extracts Tamil + Tanglish utterance and advances state machine', () => {
    const sugarParsed = parseUtteranceLocally('சுகர் கேன்', 'crop');
    expect(sugarParsed.crop).toBe('sugarcane');

    const pollachi = parseUtteranceLocally('பொள்ளாச்சி');
    expect(pollachi.village).toBe('Pollachi');
    expect(pollachi.district).toBe('Coimbatore');

    const ramnad = parseUtteranceLocally('Paramakudi');
    expect(ramnad.village).toBe('Paramakudi');
    expect(ramnad.district).toBe('Ramanathapuram');

    const parsed = parseUtteranceLocally('நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.');
    expect(parsed.crop).toBe('paddy');
    expect(parsed.acres).toBe(2);
    expect(parsed.damage_type).toBe('heavy_rain');
    expect(parsed.incident_date).toBeDefined();

    const baseReport = makeDemoReport({
      crop: null,
      damage_type: null,
      acres: null,
      incident_date: null,
      incident_time: null,
      village: null,
      district: null,
      survey_number: null,
      policy_number: null,
    });

    const init = createInitialConversationState('ta');
    expect(init.lastPrompt).toBe('வணக்கம். என்ன நடந்தது?');

    const step1 = advanceConversation(
      init,
      baseReport,
      'நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.',
      'ta'
    );
    expect(step1.nextState.phase).toBe('confirming');
    expect(step1.replyText).toContain('நெல்');
    expect(step1.replyText).toContain('2 ஏக்கர்');
    expect(step1.replyText).toContain('சரியா?');

    const updatedReport = { ...baseReport, ...step1.updatedFields };
    const step2 = advanceConversation(step1.nextState, updatedReport, 'ஆமா', 'ta');
    expect(step2.nextState.phase).toBe('asking');
    expect(step2.nextState.currentField).toBe('village');
    expect(step2.replyText).toContain('ஊர்');

    // Saying "energy purila" / "புரியல" must NOT overwrite village and must explain simply
    const stepConfused = advanceConversation(step2.nextState, updatedReport, 'energy purila', 'ta');
    expect(stepConfused.updatedFields.village).toBeUndefined();
    expect(stepConfused.nextState.currentField).toBe('village');
    expect(stepConfused.replyText).not.toContain('energy purila');
    expect(stepConfused.replyText).toContain('பரவாயில்லை');

    // Saying "இல்லை" must NOT overwrite village
    const stepDeny = advanceConversation(stepConfused.nextState, updatedReport, 'இல்லை', 'ta');
    expect(stepDeny.updatedFields.village).toBeUndefined();
    expect(stepDeny.replyText).not.toContain('இல்லை. சரியா?');

    // Giving village moves naturally to next question without nagging "சரியா?"
    const stepVillage = advanceConversation(stepDeny.nextState, updatedReport, 'திருவையாறு', 'ta');
    expect(stepVillage.updatedFields.village).toBe('Thiruvaiyaru');
    expect(stepVillage.nextState.phase).toBe('asking');
    expect(stepVillage.replyText).toContain('Thiruvaiyaru');
    expect(stepVillage.replyText).not.toContain('சரியா?');
  });

  it('evaluates 9-point completeness accurately and flags missing items', () => {
    const incomplete = makeDemoReport({
      survey_number: null,
      policy_number: null,
      evidence: [],
      evidence_categories: [],
    });
    const res = evaluateCompletenessLocally(incomplete);
    expect(res.score).toBe(6);
    expect(res.total).toBe(9);
    expect(res.ready_for_reporting).toBe(false);
    expect(res.missing_items.map((m) => m.key)).toContain('evidence_photos');
  });

  it('persists offline drafts in IndexedDB', async () => {
    const draft = makeDemoReport({ id: 'LOCAL-TEST1', status: 'DRAFT' });
    await cacheReportLocally(draft, 'saved_offline');
    const loaded = await getLocalReport('LOCAL-TEST1');
    expect(loaded?.id).toBe('LOCAL-TEST1');
    expect(loaded?.sync_status).toBe('saved_offline');
  });

  it('flushes interim speech results on stop and falls back from ta-IN to en-IN when unsupported', () => {
    const instances: Array<{
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      start: () => void;
      stop: () => void;
      abort: () => void;
      onresult: ((ev: unknown) => void) | null;
      onerror: ((ev: { error: string }) => void) | null;
      onend: (() => void) | null;
    }> = [];

    class MockSpeechRecognition {
      lang = 'ta-IN';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((ev: unknown) => void) | null = null;
      onerror: ((ev: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      constructor() {
        instances.push(this);
      }
      start() {}
      abort() {}
      stop() {
        this.onend?.();
      }
    }

    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = MockSpeechRecognition;

    const finals: string[] = [];
    const interims: string[] = [];
    const stopFn = startListening({
      lang: 'ta',
      onInterim: (t) => interims.push(t),
      onFinal: (t) => finals.push(t),
      onError: () => {},
      onEnd: () => {},
    });

    expect(instances[0].lang).toBe('ta-IN');
    expect(instances[0].continuous).toBe(true);
    // Simulate ta-IN unsupported -> should fallback to en-IN
    instances[0].onerror?.({ error: 'language-not-supported' });
    expect(instances.length).toBe(2);
    expect(instances[1].lang).toBe('en-IN');

    // Simulate interim speech without isFinal before user clicks stop
    instances[1].onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: 'two acres paddy rain', confidence: 0.9 } }],
    });
    expect(interims[0]).toBe('two acres paddy rain');
    stopFn();
    expect(finals[0]).toBe('two acres paddy rain');

    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  });

  it('renders landing, logs in as Demo Farmer, switches language, navigates voice, review, and timeline', async () => {
    const demoUser = {
      id: 'demo-user-1',
      name: 'Demo Farmer',
      mobile: '9876543210',
      role: 'farmer',
      language: 'en',
      is_demo: true,
    };
    let reportState = makeDemoReport();

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || 'GET';

        if (url.endsWith('/auth/demo-login')) {
          return new Response(
            JSON.stringify({ token: 'tok-demo', user: demoUser, auth_mode: 'demonstration', notice: 'ok' }),
            { status: 200 }
          );
        }
        if (url.endsWith('/users/me') && method === 'PUT') {
          const body = JSON.parse(String(init?.body || '{}'));
          Object.assign(demoUser, body);
          return new Response(JSON.stringify({ user: demoUser }), { status: 200 });
        }
        if (url.endsWith('/users/me')) {
          return new Response(JSON.stringify({ user: demoUser }), { status: 200 });
        }
        if (url.endsWith('/dashboard/stats')) {
          return new Response(
            JSON.stringify({
              is_demo: true,
              stats: {
                total_reports: 1,
                draft_reports: 0,
                ready_reports: 1,
                submission_attempted_reports: 0,
                acknowledged_reports: 0,
                average_completeness_pct: 100,
              },
              recent_reports: [reportState],
            }),
            { status: 200 }
          );
        }
        if (url.endsWith('/reports') && method === 'GET') {
          return new Response(JSON.stringify({ reports: [reportState] }), { status: 200 });
        }
        if (url.endsWith('/reports') && method === 'POST') {
          reportState = makeDemoReport({
            id: 'FP-2026-NEW01',
            status: 'DRAFT',
            crop: null,
            acres: null,
            village: null,
            evidence: [],
          });
          return new Response(
            JSON.stringify({ report: reportState, completeness: evaluateCompletenessLocally(reportState) }),
            { status: 201 }
          );
        }
        if (url.includes('/voice/parse')) {
          const body = JSON.parse(String(init?.body || '{}'));
          const ext = parseUtteranceLocally(body.text || '');
          return new Response(JSON.stringify({ intent: 'inform', extracted: ext, raw_text: body.text }), {
            status: 200,
          });
        }
        if (url.includes('/reports/') && url.endsWith('/validate')) {
          return new Response(
            JSON.stringify({
              completeness: evaluateCompletenessLocally(reportState),
              report: reportState,
            }),
            { status: 200 }
          );
        }
        if (url.includes('/reports/') && url.endsWith('/timeline')) {
          return new Response(
            JSON.stringify({ report_id: reportState.id, events: reportState.timeline_events }),
            { status: 200 }
          );
        }
        if (url.includes('/reports/') && method === 'PUT') {
          const patch = JSON.parse(String(init?.body || '{}'));
          reportState = { ...reportState, ...patch };
          return new Response(
            JSON.stringify({ report: reportState, completeness: evaluateCompletenessLocally(reportState) }),
            { status: 200 }
          );
        }
        if (url.includes('/reports/') && method === 'GET') {
          return new Response(
            JSON.stringify({ report: reportState, completeness: evaluateCompletenessLocally(reportState) }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
      })
    );

    const user = userEvent.setup();
    render(<App />);

    // 1. Landing Page
    expect(screen.getByText('Every Crop Loss Deserves Proof.')).toBeInTheDocument();

    // 2. Navigate to Demo Farmer Dashboard via Sample Farmer Tour button (rendered in Tamil by default)
    await user.click(screen.getByRole('button', { name: /Sample Farmer Tour|மாதிரிப் பார்வை|Launch Judge Demo|மாதிரி அனுபவம்/i }));
    await waitFor(
      () => {
        expect(screen.getByText(/Welcome to FasalProof/i)).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    expect(screen.getByText('FP-DEMO-TVR01')).toBeInTheDocument();

    // 3. Language switching (default 'en' from mock demoUser -> switch to Tamil 'ta')
    await user.click(screen.getByRole('button', { name: /Switch language/i }));
    await waitFor(
      () => {
        expect(screen.getByText(/புதிய பயிர் இழப்பு அறிக்கை/i)).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    // 4. Open Demo Report Timeline (currently in Tamil after switch)
    await user.click(screen.getByText('FP-DEMO-TVR01'));
    await waitFor(
      () => {
        expect(screen.getByRole('link', { name: /Proof Timeline|காலவரிசை/i })).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    await user.click(screen.getByRole('link', { name: /Proof Timeline|காலவரிசை/i }));
    await waitFor(() => {
      expect(screen.getByText('Report Initiated')).toBeInTheDocument();
      expect(screen.getByText('Structured Report Generated')).toBeInTheDocument();
    });

    // 5. Navigate to New Report -> Voice Assistant & test manual voice fallback
    await user.click(screen.getByRole('link', { name: /புதிய அறிக்கை|New Report/i }));
    await waitFor(() => {
      expect(screen.getByText(/தமிழ் குரல் உதவியாளருடன் தொடங்குக/i)).toBeInTheDocument();
    });
    await user.click(screen.getByText(/தமிழ் குரல் உதவியாளருடன் தொடங்குக/i));

    await waitFor(() => {
      expect(screen.getByText('வணக்கம். என்ன நடந்தது?')).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/தமிழ், Tanglish/i);
    await user.type(input, 'நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/நெல், 2 ஏக்கர்/)).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  }, 15000);

  it('clears stale session on 401 without storming protected endpoints or queueing offline retries', async () => {
    localStorage.setItem('fasalproof_token', 'stale-expired-token');
    localStorage.setItem(
      'fasalproof_user',
      JSON.stringify({
        id: 'old-user-1',
        name: 'Demo Farmer',
        mobile: '9876543210',
        role: 'farmer',
        language: 'en',
        is_demo: true,
      })
    );
    localStorage.setItem('fasalproof_active_report_id', 'FP-2026-7ECC75');
    window.history.pushState({}, '', '/dashboard');

    const calledUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        calledUrls.push(url);
        return new Response(JSON.stringify({ error: 'Authentication required', code: 'UNAUTHORIZED' }), {
          status: 401,
        });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(localStorage.getItem('fasalproof_token')).toBeNull();
      expect(localStorage.getItem('fasalproof_user')).toBeNull();
    });

    // Must not call protected report/dashboard endpoints after /users/me returned 401
    expect(calledUrls.some((u) => u.includes('/reports'))).toBe(false);
    expect(calledUrls.some((u) => u.includes('/dashboard/stats'))).toBe(false);

    vi.unstubAllGlobals();
  });

  it('merges duplicate update_report offline mutations and aborts sync immediately on 401', async () => {
    const existing = await listPendingMutations();
    for (const m of existing) {
      await removeMutation(m.id);
    }

    await enqueueMutation({
      id: 'm1',
      userId: 'u-1',
      reportId: 'FP-TEST-1',
      kind: 'update_report',
      payload: { crop: 'paddy' },
      baseUpdatedAt: '2026-11-30T10:00:00Z',
      createdAt: '2026-11-30T10:01:00Z',
      attempts: 0,
    });
    await enqueueMutation({
      id: 'm2',
      userId: 'u-1',
      reportId: 'FP-TEST-1',
      kind: 'update_report',
      payload: { acres: 3 },
      baseUpdatedAt: '2026-11-30T10:02:00Z',
      createdAt: '2026-11-30T10:02:00Z',
      attempts: 0,
    });
    await enqueueMutation({
      id: 'm3',
      userId: 'u-1',
      reportId: 'FP-TEST-2',
      kind: 'update_report',
      payload: { village: 'Thiruvaiyaru' },
      createdAt: '2026-11-30T10:03:00Z',
      attempts: 0,
    });

    const merged = await listPendingMutations();
    expect(merged.length).toBe(2);
    expect(merged[0].payload).toEqual({ crop: 'paddy', acres: 3 });
    expect(merged[0].baseUpdatedAt).toBe('2026-11-30T10:00:00Z');

    localStorage.setItem('fasalproof_token', 'stale-token');
    localStorage.setItem(
      'fasalproof_user',
      JSON.stringify({
        id: 'u-1',
        name: 'Farmer',
        mobile: '9876543210',
        role: 'farmer',
        language: 'en',
        is_demo: false,
      })
    );

    let putCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/users/me')) {
          return new Response(
            JSON.stringify({
              user: {
                id: 'u-1',
                name: 'Farmer',
                mobile: '9876543210',
                role: 'farmer',
                language: 'en',
                is_demo: false,
              },
            }),
            { status: 200 }
          );
        }
        if (init?.method === 'PUT') {
          putCalls += 1;
          return new Response(JSON.stringify({ error: 'Authentication required', code: 'UNAUTHORIZED' }), {
            status: 401,
          });
        }
        if (url.endsWith('/dashboard/stats')) {
          return new Response(
            JSON.stringify({
              is_demo: false,
              stats: {
                total_reports: 0,
                draft_reports: 0,
                ready_reports: 0,
                submission_attempted_reports: 0,
                acknowledged_reports: 0,
                average_completeness_pct: 0,
              },
              recent_reports: [],
            }),
            { status: 200 }
          );
        }
        if (url.endsWith('/reports')) {
          return new Response(JSON.stringify({ reports: [] }), { status: 200 });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      })
    );

    window.history.pushState({}, '', '/dashboard');
    render(<App />);

    await waitFor(() => {
      expect(putCalls).toBe(1);
      expect(localStorage.getItem('fasalproof_token')).toBeNull();
    });

    for (const m of await listPendingMutations()) {
      await removeMutation(m.id);
    }
    vi.unstubAllGlobals();
  });

  it('never renders Sync failed — Retry in display', () => {
    const { container } = render(<SyncStatusBadge status="sync_failed" lang="en" pendingCount={3} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByText(/Sync failed/i)).toBeNull();
  });

  it('normalizes VITE_API_BASE_URL without /api and resolves cross-origin evidence URLs', () => {
    expect(resolveApiBase(undefined)).toBe('/api');
    expect(resolveApiBase('https://fasalproof-7nbk.onrender.com')).toBe('https://fasalproof-7nbk.onrender.com/api');
    expect(resolveApiBase('https://fasalproof-7nbk.onrender.com/')).toBe('https://fasalproof-7nbk.onrender.com/api');
    expect(resolveApiBase('https://fasalproof-7nbk.onrender.com/api/')).toBe('https://fasalproof-7nbk.onrender.com/api');
    expect(
      resolveFileUrl('/api/evidence/file/demo_wide.jpg', 'https://fasalproof-7nbk.onrender.com/api')
    ).toBe('https://fasalproof-7nbk.onrender.com/api/evidence/file/demo_wide.jpg');
    expect(resolveFileUrl('blob:http://localhost:5173/123', 'https://fasalproof-7nbk.onrender.com/api')).toBe(
      'blob:http://localhost:5173/123'
    );
  });
});
