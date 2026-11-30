import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Compass,
  Focus,
  Image as ImageIcon,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { resolveFileUrl } from '../services/api';
import { PhotoCategory } from '../types';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ToastBanner, ToastItem } from '../components/Toast';

const PHOTO_CATEGORIES: Array<{
  category: PhotoCategory;
  icon: typeof ImageIcon;
  ta: string;
  en: string;
  hintTa: string;
  hintEn: string;
}> = [
  {
    category: 'wide',
    icon: ImageIcon,
    ta: '1. முழு வயல் புகைப்படம்',
    en: '1. Wide Field Photograph',
    hintTa: 'பாதிக்கப்பட்ட முழு வயல் பரப்பும் நீர் தேக்கமும் தெரியும்படி எடுக்கவும்.',
    hintEn: 'Capture the wider damaged field area and standing water.',
  },
  {
    category: 'closeup',
    icon: Focus,
    ta: '2. சேதமான பயிர் அருகில்',
    en: '2. Crop Damage Close-up',
    hintTa: 'சாய்ந்த, உடைந்த அல்லது அழுகிய பயிர் கதிர்களை அருகில் காட்டவும்.',
    hintEn: 'Focus closely on bent, snapped, or lodged crop stalks.',
  },
  {
    category: 'boundary',
    icon: Compass,
    ta: '3. வயல் எல்லை புகைப்படம்',
    en: '3. Field Boundary Photograph',
    hintTa: 'வரப்பு மற்றும் எல்லைக் கல் தெரியும்படி படம் எடுக்கவும்.',
    hintEn: 'Show the earthen bund, boundary stone, or adjacent plot.',
  },
];

export const EvidencePage: React.FC = () => {
  const {
    lang,
    activeReport,
    createNewReport,
    saveReportDraft,
    uploadReportPhoto,
    deleteReportPhoto,
  } = useApp();
  const navigate = useNavigate();

  const [cameraCategory, setCameraCategory] = useState<PhotoCategory | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<Partial<Record<PhotoCategory, string>>>({});
  const [uploading, setUploading] = useState<Partial<Record<PhotoCategory, number>>>({});
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'fetching' | 'granted' | 'denied'>(
    activeReport?.latitude != null ? 'granted' : 'idle'
  );
  const [manualLat, setManualLat] = useState(
    activeReport?.latitude != null ? String(activeReport.latitude) : ''
  );
  const [manualLng, setManualLng] = useState(
    activeReport?.longitude != null ? String(activeReport.longitude) : ''
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!activeReport) {
      createNewReport().catch(() => {});
    } else if (activeReport.latitude != null && activeReport.longitude != null) {
      setGpsStatus('granted');
      setManualLat(String(activeReport.latitude));
      setManualLng(String(activeReport.longitude));
    }
  }, [activeReport?.id, activeReport?.latitude, activeReport?.longitude, createNewReport]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const requestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('fetching');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGpsStatus('granted');
        setManualLat(String(lat));
        setManualLng(String(lng));
        if (activeReport) {
          await saveReportDraft(activeReport.id, {
            latitude: lat,
            longitude: lng,
            location_source: 'device_gps',
          });
          setToast({
            id: String(Date.now()),
            type: 'success',
            message: t(lang, 'GPS இருப்பிடம் சேமிக்கப்பட்டது.', 'Field GPS coordinates captured.'),
          });
        }
      },
      () => {
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveManualGps = async (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setToast({
        id: String(Date.now()),
        type: 'error',
        message: t(lang, 'சரியான அட்சரேகை / தீர்க்கரேகையை உள்ளிடவும்.', 'Enter valid GPS bounds.'),
      });
      return;
    }
    if (activeReport) {
      await saveReportDraft(activeReport.id, {
        latitude: lat,
        longitude: lng,
        location_source: 'manual_entry',
      });
      setGpsStatus('granted');
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(lang, 'கைமுறை GPS ஆயத்தொலைவுகள் சேமிக்கப்பட்டன.', 'Manual coordinates saved.'),
      });
    }
  };

  const startCamera = async (cat: PhotoCategory) => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        t(
          lang,
          'இந்த உலாவியில் நேரடி கேமரா இல்லை. பதிவேற்று (Upload) பொத்தானைப் பயன்படுத்தவும்.',
          'Camera access is unavailable in this browser. Please use Upload.'
        )
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraCategory(cat);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        t(
          lang,
          'கேமரா அனுமதி மறுக்கப்பட்டது. கோப்பு பதிவேற்றத்தைப் பயன்படுத்தவும்.',
          'Camera permission denied or unavailable. Please use file upload fallback.'
        )
      );
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraCategory(null);
  };

  const handleCaptureFrame = async () => {
    if (!videoRef.current || !cameraCategory) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const cat = cameraCategory;
    stopCamera();
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${cat}_${Date.now()}.jpg`, { type: 'image/jpeg' });
      await handleFileSelected(cat, file);
    }, 'image/jpeg', 0.9);
  };

  const handleFileSelected = async (category: PhotoCategory, file: File) => {
    setSlotError((prev) => ({ ...prev, [category]: undefined }));

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSlotError((prev) => ({
        ...prev,
        [category]: t(lang, 'JPEG, PNG அல்லது WebP படத்தை மட்டும் பதிவேற்றவும்.', 'Only JPEG, PNG, or WebP images are supported.'),
      }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSlotError((prev) => ({
        ...prev,
        [category]: t(lang, 'படம் 10 MB-க்கு குறைவாக இருக்க வேண்டும்.', 'Image must be smaller than 10 MB.'),
      }));
      return;
    }

    const report = activeReport || (await createNewReport());
    setUploading((prev) => ({ ...prev, [category]: 40 }));
    try {
      const capturedAt = file.lastModified
        ? new Date(file.lastModified).toISOString()
        : new Date().toISOString();
      setUploading((prev) => ({ ...prev, [category]: 75 }));
      await uploadReportPhoto(report.id, category, file, {
        latitude: report.latitude,
        longitude: report.longitude,
        location_source: report.location_source || undefined,
        captured_at: capturedAt,
      });
      setUploading((prev) => ({ ...prev, [category]: 100 }));
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(lang, 'புகைப்பட ஆதாரம் பாதுகாப்பாகச் சேமிக்கப்பட்டது.', 'Photo evidence attached and hashed.'),
      });
      setTimeout(() => {
        setUploading((prev) => ({ ...prev, [category]: undefined }));
      }, 400);
    } catch (err) {
      setUploading((prev) => ({ ...prev, [category]: undefined }));
      setSlotError((prev) => ({
        ...prev,
        [category]: err instanceof Error ? err.message : 'Upload failed',
      }));
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeReport || !deleteTargetId) return;
    await deleteReportPhoto(activeReport.id, deleteTargetId);
    setDeleteTargetId(null);
    setToast({
      id: String(Date.now()),
      type: 'info',
      message: t(lang, 'புகைப்படம் நீக்கப்பட்டது.', 'Photograph removed.'),
    });
  };

  const evidenceList = activeReport?.evidence || [];
  const capturedCount = new Set(evidenceList.map((e) => e.category)).size;

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={t(lang, 'புகைப்படத்தை நீக்கவா?', 'Remove this photograph?')}
        description={t(
          lang,
          'நீக்கிய பிறகு இந்தப் பகுதிக்குப் புதிய புகைப்படத்தை மீண்டும் எடுக்கலாம்.',
          'You can recapture or upload a replacement photograph afterwards.'
        )}
        confirmLabel={t(lang, 'நீக்கு', 'Remove')}
        cancelLabel={t(lang, 'ரத்து செய்', 'Cancel')}
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />

      <main className="page-fade mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <ReportFlowHeader />

        {/* Header & Progress */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-soft">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#28764B]">
              {t(lang, `முன்னேற்றம்: ${capturedCount} / 3 கோணங்கள்`, `Step Progress: ${capturedCount} of 3 Angles Captured`)}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#103D2B]">
              {t(lang, 'வயல் புகைப்பட ஆதாரங்கள்', 'Field Evidence Collection')}
            </h1>
            <p className="mt-1 text-xs text-[#7D857E]">
              {t(
                lang,
                '3 வகை புகைப்படங்களை எடுத்து நேரம் மற்றும் GPS இருப்பிடத்துடன் பாதுகாப்பாகச் சேமிக்கவும்.',
                'Capture or upload all 3 required angles with preserved timestamps, SHA-256 hashes, and GPS.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 sm:flex">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-2.5 w-8 rounded-full transition ${
                    i < capturedCount ? 'bg-[#28764B]' : 'bg-[#E8F0E7]'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/evidence-check')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
            >
              {t(lang, 'அடுத்து: முழுமை சரிபார்ப்பு', 'Next: Check Completeness')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* GPS Location Card */}
        <div className="mb-6 rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  activeReport?.latitude != null
                    ? 'bg-[#E8F0E7] text-[#28764B]'
                    : 'bg-[#FEF9EC] text-[#8A6112]'
                }`}
              >
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#103D2B]">
                    {t(lang, 'வயல் இருப்பிடம் (GPS)', 'Field Location (GPS)')}
                  </h2>
                  {activeReport?.latitude != null && (
                    <span className="rounded-full bg-[#E8F0E7] px-2 py-0.5 text-[10px] font-bold text-[#174D35]">
                      {t(lang, 'பதிவு செய்யப்பட்டது', 'Recorded')}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#7D857E]">
                  {activeReport?.latitude != null && activeReport?.longitude != null
                    ? `${Number(activeReport.latitude).toFixed(5)}, ${Number(activeReport.longitude).toFixed(5)} (${activeReport.location_source || 'recorded'})`
                    : t(
                        lang,
                        'GPS அனுமதி இல்லையெனில் அட்சரேகை/தீர்க்கரேகையை கைமுறையாக உள்ளிடலாம்.',
                        'Capture device GPS or enter coordinates manually if browser permission is denied.'
                      )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#28764B]" />
              {gpsStatus === 'fetching'
                ? t(lang, 'இருப்பிடம் எடுக்கிறது...', 'Locating...')
                : t(lang, 'GPS இருப்பிடம் பெறுக', 'Capture GPS')}
            </button>
          </div>

          {(gpsStatus === 'denied' || activeReport?.latitude == null) && (
            <form
              onSubmit={handleSaveManualGps}
              className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#EEF2ED] pt-4"
            >
              <div>
                <label className="block text-[11px] font-bold text-[#7D857E]">
                  {t(lang, 'அட்சரேகை (Latitude)', 'Latitude')}
                </label>
                <input
                  type="number"
                  step="any"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="10.8819"
                  className="mt-1 w-36 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#7D857E]">
                  {t(lang, 'தீர்க்கரேகை (Longitude)', 'Longitude')}
                </label>
                <input
                  type="number"
                  step="any"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="79.1046"
                  className="mt-1 w-36 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-semibold"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#28764B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#174D35]"
              >
                {t(lang, 'கைமுறை GPS சேமி', 'Save Manual Coordinates')}
              </button>
            </form>
          )}
        </div>

        {/* Live Camera Panel */}
        {cameraCategory && (
          <div className="mb-6 rounded-3xl border-2 border-[#174D35] bg-white p-5 shadow-elevated">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#174D35]">
                Camera: {cameraCategory.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-xl border border-[#DCE4DC] px-3 py-1.5 text-xs font-bold"
              >
                {t(lang, 'மூடு', 'Close')}
              </button>
            </div>
            <video ref={videoRef} className="max-h-80 w-full rounded-2xl bg-black object-cover" muted playsInline />
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={handleCaptureFrame}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-6 py-3 text-sm font-bold text-white shadow-soft"
              >
                <Camera className="h-4 w-4 text-[#D9A441]" />
                {t(lang, 'படம் எடு', 'Take Snapshot')}
              </button>
            </div>
          </div>
        )}

        {cameraError && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl border border-[#D9A441]/45 bg-[#FEF9EC] p-3.5 text-xs font-semibold text-[#7A540E]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {cameraError}
          </div>
        )}

        {/* 3 Evidence Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {PHOTO_CATEGORIES.map((slot) => {
            const SlotIcon = slot.icon;
            const existing = evidenceList.find((e) => e.category === slot.category);
            const progress = uploading[slot.category];
            const err = slotError[slot.category];
            const gpsReady =
              existing?.latitude != null ||
              (activeReport?.latitude != null && activeReport?.longitude != null);

            return (
              <div
                key={slot.category}
                className="flex flex-col justify-between rounded-3xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:border-[#6B9D70]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          existing ? 'bg-[#174D35] text-white' : 'bg-[#E8F0E7] text-[#174D35]'
                        }`}
                      >
                        <SlotIcon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-extrabold text-[#103D2B]">
                        {t(lang, slot.ta, slot.en)}
                      </h3>
                    </div>
                    {existing && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#28764B]" />}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#7D857E]">
                    {t(lang, slot.hintTa, slot.hintEn)}
                  </p>

                  {existing ? (
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1]">
                      <img
                        src={resolveFileUrl(existing.local_preview_url || existing.file_url)}
                        alt={slot.en}
                        className="h-48 w-full object-cover"
                      />
                      <div className="space-y-1.5 p-3 text-[11px] text-[#525A52]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#103D2B]">
                            {new Date(existing.captured_at).toLocaleString()}
                          </span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              gpsReady
                                ? 'bg-[#E8F0E7] text-[#174D35]'
                                : 'bg-[#FEF9EC] text-[#8A6112]'
                            }`}
                          >
                            {gpsReady ? 'GPS OK' : 'No GPS'}
                          </span>
                        </div>
                        {existing.sha256_hash && (
                          <p className="flex items-center gap-1 truncate font-mono text-[10px] text-[#7D857E]">
                            <ShieldCheck className="h-3 w-3 shrink-0 text-[#28764B]" />
                            SHA-256: {existing.sha256_hash.slice(0, 16)}...
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5CB] bg-[#F6F7F1] p-4 text-center">
                      <SlotIcon className="h-8 w-8 text-[#6B9D70]" />
                      <p className="mt-2 text-xs font-semibold text-[#7D857E]">
                        {t(lang, 'புகைப்படம் இன்னும் சேர்க்கப்படவில்லை', 'No photo attached yet')}
                      </p>
                    </div>
                  )}

                  {progress !== undefined && (
                    <div className="mt-3">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                        <div
                          className="h-full bg-[#28764B] transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] font-bold text-[#28764B]">
                        Uploading {progress}%...
                      </p>
                    </div>
                  )}

                  {err && (
                    <p className="mt-2 rounded-xl border border-[#C74B4B]/30 bg-[#C74B4B]/10 px-3 py-1.5 text-xs font-semibold text-[#9D2E2E]">
                      {err}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startCamera(slot.category)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#174D35] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#103D2B]"
                  >
                    {existing ? <RefreshCw className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
                    {existing ? t(lang, 'மீண்டும் எடு', 'Retake') : t(lang, 'கேமரா', 'Capture')}
                  </button>

                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]">
                    <Upload className="h-3.5 w-3.5" />
                    {t(lang, 'பதிவேற்று', 'Upload')}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileSelected(slot.category, f);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {existing && activeReport && !existing.pending_upload && (
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(existing.id)}
                      className="inline-flex items-center justify-center rounded-xl border border-[#C74B4B]/30 px-3 py-2.5 text-[#C74B4B] transition hover:bg-[#C74B4B]/10"
                      title={t(lang, 'நீக்கு', 'Delete')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
