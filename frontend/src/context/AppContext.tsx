import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AccessibilitySettings,
  CompletenessResult,
  CropLossReport,
  DashboardStats,
  Language,
  PhotoCategory,
  SyncStatus,
  User,
  UserRole,
} from '../types';
import { api, ApiError, setUnauthorizedHandler } from '../services/api';
import {
  cacheReportLocally,
  cacheReportsListLocally,
  deleteLocalReport,
  enqueueMutation,
  getLocalReport,
  listLocalReports,
  listPendingMutations,
  PendingMutation,
  removeMutation,
  updateMutation,
} from '../services/offlineDb';
import { evaluateCompletenessLocally } from '../services/localValidation';

const A11Y_KEY = 'fasalproof_a11y';
const USER_KEY = 'fasalproof_user';
const TOKEN_KEY = 'fasalproof_token';
const ACTIVE_REPORT_KEY = 'fasalproof_active_report_id';

const DEFAULT_A11Y: AccessibilitySettings = {
  largeText: false,
  highContrast: false,
  voiceOutput: true,
  speechRate: 0.95,
};

export interface SyncConflictInfo {
  mutation: PendingMutation;
  serverReport: CropLossReport;
  localReport?: CropLossReport;
}

interface AppContextValue {
  user: User | null;
  lang: Language;
  isOffline: boolean;
  reports: CropLossReport[];
  activeReport: CropLossReport | null;
  activeCompleteness: CompletenessResult | null;
  dashboardStats: DashboardStats | null;
  pendingCount: number;
  globalSyncStatus: SyncStatus;
  syncConflict: SyncConflictInfo | null;
  a11y: AccessibilitySettings;
  authLoading: boolean;
  setLanguage: (next: Language) => Promise<void>;
  updateA11y: (patch: Partial<AccessibilitySettings>) => void;
  loginDemoFarmer: (langOverride?: Language) => Promise<User>;
  loginSimulatedOtp: (payload: {
    mobile: string;
    otp: string;
    name?: string;
    role: UserRole;
    language: Language;
  }) => Promise<User>;
  updateUserProfile: (patch: Partial<Pick<User, 'name' | 'role' | 'language'>>) => Promise<User>;
  logout: () => void;
  refreshReports: () => Promise<void>;
  selectReport: (reportId: string) => Promise<CropLossReport | null>;
  createNewReport: (initial?: Record<string, unknown>) => Promise<CropLossReport>;
  saveReportDraft: (
    reportId: string,
    patch: Record<string, unknown>,
    options?: { forceOverwrite?: boolean }
  ) => Promise<CropLossReport>;
  uploadReportPhoto: (
    reportId: string,
    category: PhotoCategory,
    file: File,
    meta?: { latitude?: number | null; longitude?: number | null; location_source?: string; captured_at?: string }
  ) => Promise<CropLossReport>;
  deleteReportPhoto: (reportId: string, evidenceId: string) => Promise<CropLossReport>;
  runCompletenessCheck: (reportId: string) => Promise<CompletenessResult>;
  generateFinalReport: (reportId: string, patch?: Record<string, unknown>) => Promise<CropLossReport>;
  recordSubmissionAttempt: (
    reportId: string,
    payload: { channel: string; ticket_number?: string; notes?: string }
  ) => Promise<CropLossReport>;
  recordAcknowledgement: (
    reportId: string,
    payload: { channel: string; ticket_number: string; notes?: string }
  ) => Promise<CropLossReport>;
  syncPendingQueue: () => Promise<void>;
  resolveSyncConflict: (choice: 'keep_local' | 'use_server') => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const raw = localStorage.getItem(USER_KEY);
      if (!token) {
        localStorage.removeItem(USER_KEY);
        return null;
      }
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });
  const [lang, setLang] = useState<Language>(() => user?.language || 'ta');
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [reports, setReports] = useState<CropLossReport[]>([]);
  const [activeReport, setActiveReport] = useState<CropLossReport | null>(null);
  const [activeCompleteness, setActiveCompleteness] = useState<CompletenessResult | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [globalSyncStatus, setGlobalSyncStatus] = useState<SyncStatus>('synced');
  const [syncConflict, setSyncConflict] = useState<SyncConflictInfo | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const userIdRef = useRef<string | undefined>(user?.id);
  const activeReportIdRef = useRef<string | undefined>(activeReport?.id);
  const isOfflineRef = useRef<boolean>(isOffline);
  const syncingRef = useRef<boolean>(false);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  useEffect(() => {
    activeReportIdRef.current = activeReport?.id;
  }, [activeReport?.id]);

  useEffect(() => {
    isOfflineRef.current = isOffline;
  }, [isOffline]);
  const [a11y, setA11y] = useState<AccessibilitySettings>(() => {
    try {
      const raw = localStorage.getItem(A11Y_KEY);
      return raw ? { ...DEFAULT_A11Y, ...JSON.parse(raw) } : DEFAULT_A11Y;
    } catch {
      return DEFAULT_A11Y;
    }
  });

  useEffect(() => {
    document.body.classList.toggle('a11y-large', a11y.largeText);
    document.body.classList.toggle('a11y-contrast', a11y.highContrast);
    localStorage.setItem(A11Y_KEY, JSON.stringify(a11y));
  }, [a11y]);

  const updateA11y = useCallback((patch: Partial<AccessibilitySettings>) => {
    setA11y((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearSessionState = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ACTIVE_REPORT_KEY);
    userIdRef.current = undefined;
    activeReportIdRef.current = undefined;
    setUser(null);
    setReports([]);
    setActiveReport(null);
    setActiveCompleteness(null);
    setDashboardStats(null);
    setSyncConflict(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSessionState);
    return () => setUnauthorizedHandler(null);
  }, [clearSessionState]);

  const refreshQueueCount = useCallback(async () => {
    const q = await listPendingMutations();
    const uid = userIdRef.current;
    const scoped = uid ? q.filter((m) => !m.userId || m.userId === uid) : q;
    setPendingCount(scoped.length);
    if (scoped.length > 0) {
      setGlobalSyncStatus(isOfflineRef.current ? 'saved_offline' : 'pending_sync');
    } else {
      setGlobalSyncStatus(isOfflineRef.current ? 'saved_offline' : 'synced');
    }
  }, []);

  const computeStatsFromList = (list: CropLossReport[]): DashboardStats => {
    const total = list.length;
    return {
      total_reports: total,
      draft_reports: list.filter((r) => r.status === 'DRAFT').length,
      ready_reports: list.filter((r) => r.status === 'READY_FOR_REPORTING').length,
      submission_attempted_reports: list.filter((r) => r.status === 'SUBMISSION_ATTEMPTED').length,
      acknowledged_reports: list.filter((r) => r.status === 'ACKNOWLEDGED').length,
      average_completeness_pct:
        total > 0
          ? Math.round(
              list.reduce(
                (acc, r) => acc + (r.completeness_score / Math.max(r.completeness_total || 9, 1)) * 100,
                0
              ) / total
            )
          : 0,
    };
  };

  const refreshReports = useCallback(async (userIdOverride?: string) => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    const effectiveUserId = userIdOverride ?? userIdRef.current;
    try {
      const [listRes, statsRes] = await Promise.all([api.listReports(), api.getDashboardStats()]);
      const localDrafts = await listLocalReports(effectiveUserId);
      const localPending = localDrafts.filter(
        (d) => d.sync_status === 'saved_offline' || d.sync_status === 'pending_sync' || d.sync_status === 'sync_failed'
      );
      const mergedMap = new Map<string, CropLossReport>();
      for (const r of listRes.reports) {
        mergedMap.set(r.id, { ...r, sync_status: 'synced' });
      }
      for (const local of localPending) {
        mergedMap.set(local.id, local);
      }
      const merged = Array.from(mergedMap.values()).sort((a, b) =>
        (b.updated_at || b.local_updated_at || '').localeCompare(
          a.updated_at || a.local_updated_at || ''
        )
      );
      setReports(merged);
      setDashboardStats(statsRes.stats);
      await cacheReportsListLocally(listRes.reports);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      const cached = await listLocalReports(effectiveUserId);
      setReports(cached);
      setDashboardStats(computeStatsFromList(cached));
    }
    await refreshQueueCount();
  }, [refreshQueueCount]);

  const selectReport = useCallback(async (reportId: string): Promise<CropLossReport | null> => {
    if (!localStorage.getItem(TOKEN_KEY)) return null;
    localStorage.setItem(ACTIVE_REPORT_KEY, reportId);
    try {
      const res = await api.getReport(reportId);
      const localCopy = await getLocalReport(reportId);
      if (
        localCopy &&
        (localCopy.sync_status === 'saved_offline' || localCopy.sync_status === 'pending_sync')
      ) {
        setActiveReport(localCopy);
        setActiveCompleteness(evaluateCompletenessLocally(localCopy));
        return localCopy;
      }
      const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
      setActiveReport(stamped);
      setActiveCompleteness(res.completeness);
      await cacheReportLocally(stamped, 'synced');
      return stamped;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.status === 404)) {
        return null;
      }
      const localCopy = await getLocalReport(reportId);
      if (localCopy) {
        setActiveReport(localCopy);
        setActiveCompleteness(evaluateCompletenessLocally(localCopy));
        return localCopy;
      }
      return null;
    }
  }, []);

  const syncPendingQueue = useCallback(async () => {
    if (isOfflineRef.current || !localStorage.getItem(TOKEN_KEY) || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const allQueue = await listPendingMutations();
      const uid = userIdRef.current;
      const rawQueue = uid ? allQueue.filter((m) => !m.userId || m.userId === uid) : allQueue;
      if (rawQueue.length === 0) {
        setGlobalSyncStatus('synced');
        setPendingCount(0);
        return;
      }

      // Collapse any duplicate update_report entries per reportId so sequential edits
      // do not self-conflict (409) against an earlier mutation in the same queue.
      const collapsedUpdateByReport = new Map<string, PendingMutation>();
      const queue: PendingMutation[] = [];
      for (const item of rawQueue) {
        if (item.kind !== 'update_report') {
          queue.push(item);
          continue;
        }
        const prev = collapsedUpdateByReport.get(item.reportId);
        if (prev) {
          prev.payload = { ...prev.payload, ...item.payload };
          prev.createdAt = item.createdAt;
          prev.baseUpdatedAt = prev.baseUpdatedAt || item.baseUpdatedAt;
          await removeMutation(item.id);
          await updateMutation(prev);
        } else {
          const clone = { ...item, payload: { ...item.payload } };
          collapsedUpdateByReport.set(item.reportId, clone);
          queue.push(clone);
        }
      }

      const tempIdMap = new Map<string, string>();

      for (const item of queue) {
        if (!localStorage.getItem(TOKEN_KEY) || isOfflineRef.current) {
          return;
        }
        const targetId = tempIdMap.get(item.reportId) || item.reportId;
        try {
          if (item.kind === 'create_report') {
            const res = await api.createReport(item.payload);
            tempIdMap.set(item.reportId, res.report.id);
            await deleteLocalReport(item.reportId);
            await cacheReportLocally(res.report, 'synced');
            if (activeReportIdRef.current === item.reportId) {
              setActiveReport({ ...res.report, sync_status: 'synced' });
              setActiveCompleteness(res.completeness);
              localStorage.setItem(ACTIVE_REPORT_KEY, res.report.id);
            }
            await removeMutation(item.id);
          } else if (item.kind === 'update_report') {
            const payload = { ...item.payload };
            if (item.baseUpdatedAt) payload.base_updated_at = item.baseUpdatedAt;
            const res = await api.updateReport(targetId, payload);
            await cacheReportLocally(res.report, 'synced');
            if (activeReportIdRef.current === targetId) {
              setActiveReport({ ...res.report, sync_status: 'synced' });
              setActiveCompleteness(res.completeness);
            }
            await removeMutation(item.id);
          } else if (item.kind === 'upload_evidence' && item.fileBlob && item.category) {
            const fd = new FormData();
            fd.append('category', item.category);
            fd.append('file', item.fileBlob, item.fileName || `${item.category}.jpg`);
            if (item.payload.latitude) fd.append('latitude', String(item.payload.latitude));
            if (item.payload.longitude) fd.append('longitude', String(item.payload.longitude));
            if (item.payload.captured_at) fd.append('captured_at', String(item.payload.captured_at));
            const res = await api.uploadEvidence(targetId, fd);
            await cacheReportLocally(res.report, 'synced');
            await removeMutation(item.id);
          }
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            return;
          }
          if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
            await removeMutation(item.id);
            continue;
          }
          if (err instanceof ApiError && err.status === 409 && err.code === 'SYNC_CONFLICT') {
            const localCopy = await getLocalReport(targetId);
            setSyncConflict({
              mutation: item,
              serverReport: err.data.server_report as CropLossReport,
              localReport: localCopy,
            });
            setGlobalSyncStatus('sync_failed');
            return;
          }
          await updateMutation({
            ...item,
            attempts: item.attempts + 1,
            lastError: err instanceof Error ? err.message : 'Sync failed',
          });
          setGlobalSyncStatus('sync_failed');
          if (!(err instanceof ApiError)) {
            break;
          }
        }
      }
      await refreshReports();
    } finally {
      syncingRef.current = false;
    }
  }, [refreshReports]);

  const resolveSyncConflict = useCallback(
    async (choice: 'keep_local' | 'use_server') => {
      if (!syncConflict) return;
      const { mutation, serverReport } = syncConflict;
      if (choice === 'keep_local') {
        const res = await api.updateReport(serverReport.id, {
          ...mutation.payload,
          force_overwrite: true,
        });
        await cacheReportLocally(res.report, 'synced');
        setActiveReport({ ...res.report, sync_status: 'synced' });
        setActiveCompleteness(res.completeness);
      } else {
        await cacheReportLocally(serverReport, 'synced');
        setActiveReport({ ...serverReport, sync_status: 'synced' });
        setActiveCompleteness(evaluateCompletenessLocally(serverReport));
      }
      await removeMutation(mutation.id);
      const remaining = await listPendingMutations();
      for (const m of remaining) {
        if (m.kind === 'update_report' && m.reportId === serverReport.id) {
          await removeMutation(m.id);
        }
      }
      setSyncConflict(null);
      await refreshReports();
      await syncPendingQueue();
    },
    [syncConflict, syncPendingQueue]
  );

  // Restore session & bind network events (runs once on mount)
  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        localStorage.removeItem(USER_KEY);
        if (!cancelled) {
          setUser(null);
          setAuthLoading(false);
        }
        return;
      }
      try {
        const res = await api.getMe();
        if (cancelled) return;
        userIdRef.current = res.user.id;
        setUser(res.user);
        setLang(res.user.language);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        await refreshReports(res.user.id);
        const savedReportId = localStorage.getItem(ACTIVE_REPORT_KEY);
        if (savedReportId && !cancelled) {
          await selectReport(savedReportId);
        }
        if (!cancelled && !isOfflineRef.current) {
          await syncPendingQueue();
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearSessionState();
        } else if (!navigator.onLine) {
          await refreshReports();
        } else {
          clearSessionState();
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    };
    restore();
    return () => {
      cancelled = true;
    };
  }, [clearSessionState, refreshReports, selectReport, syncPendingQueue]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      syncPendingQueue();
    };
    const onOffline = () => {
      setIsOffline(true);
      setGlobalSyncStatus('saved_offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncPendingQueue]);

  const setLanguage = useCallback(
    async (next: Language) => {
      setLang(next);
      if (user) {
        const updated = { ...user, language: next };
        setUser(updated);
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        try {
          await api.updateMe({ language: next });
        } catch {
          // Local language still preserved
        }
      }
    },
    [user]
  );

  const loginDemoFarmer = useCallback(
    async (langOverride?: Language): Promise<User> => {
      const res = await api.demoLogin({
        mode: 'demo_farmer',
        language: langOverride || lang,
      });
      localStorage.setItem(TOKEN_KEY, res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      userIdRef.current = res.user.id;
      setUser(res.user);
      setLang(res.user.language);
      await refreshReports(res.user.id);
      return res.user;
    },
    [lang, refreshReports]
  );

  const loginSimulatedOtp = useCallback(
    async (payload: {
      mobile: string;
      otp: string;
      name?: string;
      role: UserRole;
      language: Language;
    }): Promise<User> => {
      const res = await api.demoLogin({
        mode: 'simulated_otp',
        ...payload,
      });
      localStorage.setItem(TOKEN_KEY, res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      userIdRef.current = res.user.id;
      setUser(res.user);
      setLang(res.user.language);
      await refreshReports(res.user.id);
      return res.user;
    },
    [refreshReports]
  );

  const updateUserProfile = useCallback(
    async (patch: Partial<Pick<User, 'name' | 'role' | 'language'>>): Promise<User> => {
      const res = await api.updateMe(patch);
      setUser(res.user);
      setLang(res.user.language);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      return res.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearSessionState();
  }, [clearSessionState]);

  const createNewReport = useCallback(
    async (initial: Record<string, unknown> = {}): Promise<CropLossReport> => {
      const nowIso = new Date().toISOString();
      const payload = {
        farmer_name: user?.name || 'Farmer',
        mobile: user?.mobile || '',
        created_at: nowIso,
        ...initial,
      };
      if (!isOffline) {
        if (!localStorage.getItem(TOKEN_KEY)) {
          throw new ApiError('Authentication required', 401, 'UNAUTHORIZED');
        }
        try {
          const res = await api.createReport(payload);
          const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
          setActiveReport(stamped);
          setActiveCompleteness(res.completeness);
          localStorage.setItem(ACTIVE_REPORT_KEY, stamped.id);
          await cacheReportLocally(stamped, 'synced');
          await refreshReports();
          return stamped;
        } catch (err) {
          if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
            throw err;
          }
          // Fall through to offline draft creation
        }
      }

      const offlineId = `LOCAL-${Date.now().toString(36).toUpperCase()}`;
      const localReport: CropLossReport = {
        id: offlineId,
        user_id: user?.id || 'offline-user',
        farmer_name: String(payload.farmer_name || ''),
        mobile: String(payload.mobile || ''),
        status: 'DRAFT',
        completeness_score: 1,
        completeness_total: 9,
        is_demo: Boolean(user?.is_demo),
        evidence: [],
        timeline_events: [
          {
            id: `ev-${Date.now()}`,
            report_id: offlineId,
            event_type: 'REPORT_INITIATED',
            title: 'Report Initiated (Saved Offline)',
            description: 'Draft created locally on phone and queued for synchronization.',
            status: 'completed',
            timestamp: nowIso,
          },
        ],
        created_at: nowIso,
        updated_at: nowIso,
        sync_status: 'saved_offline',
      };
      await cacheReportLocally(localReport, 'saved_offline');
      await enqueueMutation({
        id: `mut-${Date.now()}`,
        userId: user?.id,
        reportId: offlineId,
        kind: 'create_report',
        payload,
        createdAt: nowIso,
        attempts: 0,
      });
      setActiveReport(localReport);
      setActiveCompleteness(evaluateCompletenessLocally(localReport));
      localStorage.setItem(ACTIVE_REPORT_KEY, offlineId);
      setReports((prev) => [localReport, ...prev]);
      await refreshQueueCount();
      return localReport;
    },
    [user, isOffline, refreshReports, refreshQueueCount]
  );

  const saveReportDraft = useCallback(
    async (
      reportId: string,
      patch: Record<string, unknown>,
      options?: { forceOverwrite?: boolean }
    ): Promise<CropLossReport> => {
      const current = activeReport?.id === reportId ? activeReport : await getLocalReport(reportId);
      if (!isOffline && !reportId.startsWith('LOCAL-')) {
        try {
          const payload = { ...patch };
          if (options?.forceOverwrite) payload.force_overwrite = true;
          const res = await api.updateReport(reportId, payload);
          const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
          setActiveReport(stamped);
          setActiveCompleteness(res.completeness);
          await cacheReportLocally(stamped, 'synced');
          setReports((prev) => prev.map((r) => (r.id === reportId ? stamped : r)));
          return stamped;
        } catch (err) {
          if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
            throw err;
          }
          // Network outage -> fall back to offline draft save
        }
      }

      const merged: CropLossReport = {
        ...(current || ({ id: reportId, user_id: user?.id || '', status: 'DRAFT', completeness_score: 0, completeness_total: 9, is_demo: false } as CropLossReport)),
        ...(patch as Partial<CropLossReport>),
        updated_at: new Date().toISOString(),
        sync_status: 'saved_offline',
      };
      const comp = evaluateCompletenessLocally(merged);
      merged.completeness_score = comp.score;
      merged.completeness_total = comp.total;
      await cacheReportLocally(merged, 'saved_offline');
      await enqueueMutation({
        id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: user?.id,
        reportId,
        kind: 'update_report',
        payload: patch,
        baseUpdatedAt: current?.updated_at,
        createdAt: new Date().toISOString(),
        attempts: 0,
      });
      setActiveReport(merged);
      setActiveCompleteness(comp);
      setReports((prev) => prev.map((r) => (r.id === reportId ? merged : r)));
      await refreshQueueCount();
      return merged;
    },
    [activeReport, isOffline, user?.id, refreshQueueCount]
  );

  const uploadReportPhoto = useCallback(
    async (
      reportId: string,
      category: PhotoCategory,
      file: File,
      meta?: { latitude?: number | null; longitude?: number | null; location_source?: string; captured_at?: string }
    ): Promise<CropLossReport> => {
      const capturedAt = meta?.captured_at || new Date().toISOString();
      if (!isOffline && !reportId.startsWith('LOCAL-')) {
        try {
          const fd = new FormData();
          fd.append('category', category);
          fd.append('file', file);
          fd.append('captured_at', capturedAt);
          if (meta?.latitude != null && meta?.longitude != null) {
            fd.append('latitude', String(meta.latitude));
            fd.append('longitude', String(meta.longitude));
          }
          if (meta?.location_source) {
            fd.append('location_source', meta.location_source);
          }
          const res = await api.uploadEvidence(reportId, fd);
          const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
          setActiveReport(stamped);
          setActiveCompleteness(res.completeness);
          await cacheReportLocally(stamped, 'synced');
          setReports((prev) => prev.map((r) => (r.id === reportId ? stamped : r)));
          return stamped;
        } catch (err) {
          if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
            throw err;
          }
        }
      }

      // Offline photo queue
      const previewUrl = URL.createObjectURL(file);
      const current = activeReport?.id === reportId ? activeReport : await getLocalReport(reportId);
      const existingEv = (current?.evidence || []).filter((e) => e.category !== category);
      const offlineEv = {
        id: `local-ev-${Date.now()}`,
        report_id: reportId,
        category,
        file_path: file.name,
        file_url: previewUrl,
        local_preview_url: previewUrl,
        original_filename: file.name,
        mime_type: file.type || 'image/jpeg',
        file_size: file.size,
        latitude: meta?.latitude ?? null,
        longitude: meta?.longitude ?? null,
        captured_at: capturedAt,
        pending_upload: true,
      };
      const merged: CropLossReport = {
        ...(current as CropLossReport),
        latitude: current?.latitude ?? meta?.latitude ?? null,
        longitude: current?.longitude ?? meta?.longitude ?? null,
        evidence: [...existingEv, offlineEv],
        sync_status: 'saved_offline',
      };
      const comp = evaluateCompletenessLocally(merged);
      merged.completeness_score = comp.score;
      await cacheReportLocally(merged, 'saved_offline');
      await enqueueMutation({
        id: `mut-photo-${Date.now()}`,
        userId: user?.id,
        reportId,
        kind: 'upload_evidence',
        category,
        fileBlob: file,
        fileName: file.name,
        payload: {
          latitude: meta?.latitude,
          longitude: meta?.longitude,
          captured_at: capturedAt,
        },
        createdAt: new Date().toISOString(),
        attempts: 0,
      });
      setActiveReport(merged);
      setActiveCompleteness(comp);
      await refreshQueueCount();
      return merged;
    },
    [activeReport, isOffline, user?.id, refreshQueueCount]
  );

  const deleteReportPhoto = useCallback(
    async (reportId: string, evidenceId: string): Promise<CropLossReport> => {
      const res = await api.deleteEvidence(reportId, evidenceId);
      const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
      setActiveReport(stamped);
      setActiveCompleteness(res.completeness);
      await cacheReportLocally(stamped, 'synced');
      return stamped;
    },
    []
  );

  const runCompletenessCheck = useCallback(
    async (reportId: string): Promise<CompletenessResult> => {
      if (!isOffline && !reportId.startsWith('LOCAL-')) {
        try {
          const res = await api.validateReport(reportId);
          setActiveCompleteness(res.completeness);
          setActiveReport((prev) =>
            prev && prev.id === reportId
              ? {
                  ...prev,
                  completeness_score: res.completeness.score,
                  completeness_total: res.completeness.total,
                }
              : prev
          );
          return res.completeness;
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            throw err;
          }
          // fallback
        }
      }
      const target = activeReport?.id === reportId ? activeReport : await getLocalReport(reportId);
      const localRes = evaluateCompletenessLocally(target as CropLossReport);
      setActiveCompleteness(localRes);
      return localRes;
    },
    [activeReport, isOffline]
  );

  const generateFinalReport = useCallback(
    async (reportId: string, patch: Record<string, unknown> = {}): Promise<CropLossReport> => {
      const res = await api.generateReport(reportId, patch);
      const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
      setActiveReport(stamped);
      setActiveCompleteness(res.completeness);
      await cacheReportLocally(stamped, 'synced');
      await refreshReports();
      return stamped;
    },
    [refreshReports]
  );

  const recordSubmissionAttempt = useCallback(
    async (
      reportId: string,
      payload: { channel: string; ticket_number?: string; notes?: string }
    ): Promise<CropLossReport> => {
      const res = await api.recordSubmissionAttempt(reportId, payload);
      const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
      setActiveReport(stamped);
      await cacheReportLocally(stamped, 'synced');
      await refreshReports();
      return stamped;
    },
    [refreshReports]
  );

  const recordAcknowledgement = useCallback(
    async (
      reportId: string,
      payload: { channel: string; ticket_number: string; notes?: string }
    ): Promise<CropLossReport> => {
      const res = await api.recordAcknowledgement(reportId, payload);
      const stamped: CropLossReport = { ...res.report, sync_status: 'synced' };
      setActiveReport(stamped);
      await cacheReportLocally(stamped, 'synced');
      await refreshReports();
      return stamped;
    },
    [refreshReports]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        lang,
        isOffline,
        reports,
        activeReport,
        activeCompleteness,
        dashboardStats,
        pendingCount,
        globalSyncStatus,
        syncConflict,
        a11y,
        authLoading,
        setLanguage,
        updateA11y,
        loginDemoFarmer,
        loginSimulatedOtp,
        updateUserProfile,
        logout,
        refreshReports,
        selectReport,
        createNewReport,
        saveReportDraft,
        uploadReportPhoto,
        deleteReportPhoto,
        runCompletenessCheck,
        generateFinalReport,
        recordSubmissionAttempt,
        recordAcknowledgement,
        syncPendingQueue,
        resolveSyncConflict,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
