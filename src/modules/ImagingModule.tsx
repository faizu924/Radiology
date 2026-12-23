import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Grid,
  List,
  RotateCw,
  Search,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { StatusBadge } from '../components/StatusBadge';
import { TECHNICIANS } from '../data/seedData';
import type { ImagingRecord, ScanType } from '../types/hospital';

export const ImagingModule: React.FC = () => {
  const { patients, imagingRecords, addImagingRecord, updateImageStatus, setActiveModule } =
    useHospital();

  const [searchUhid, setSearchUhid] = useState('');
  const [scanTypeFilter, setScanTypeFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('table');
  const [previewRecord, setPreviewRecord] = useState<ImagingRecord | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  // DICOM Viewer Controls
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [compareMode, setCompareMode] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const openPreview = (rec: ImagingRecord) => {
    setPreviewRecord(rec);
    setSlideIndex(0);
    setZoom(1);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
  };

  useEffect(() => {
    if (!previewRecord) return;
    const totalSlides =
      previewRecord.images && previewRecord.images.length > 0
        ? previewRecord.images.length
        : 1;
    if (totalSlides <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((i) => (i - 1 + totalSlides) % totalSlides);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideIndex((i) => (i + 1) % totalSlides);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewRecord]);

  const imgStats = useMemo(() => {
    const totalStudies = imagingRecords.length;
    const dicomVerified = imagingRecords.filter(
      (r) => r.imageStatus === 'DICOM Verified' || r.imageStatus === 'Verified'
    ).length;
    const pendingReview = imagingRecords.filter(
      (r) => r.imageStatus === 'Uploaded' || r.imageStatus === 'Review Required' || r.imageStatus === 'Processing'
    ).length;
    const recentUploads = imagingRecords.filter((r) => r.scanDate === '2026-12-16').length;
    return {
      totalStudies,
      dicomVerified,
      pendingReview,
      recentUploads,
      storageUsed: `${(totalStudies * 18.4).toFixed(1)} MB`,
    };
  }, [imagingRecords]);

  // Upload form state
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [scanType, setScanType] = useState<ScanType>('X-ray');
  const [bodyPart, setBodyPart] = useState('Left Knee');
  const [scanDate, setScanDate] = useState('2026-12-16');
  const [technician, setTechnician] = useState(TECHNICIANS[0].name);
  const [fileName, setFileName] = useState('study_series_01.dcm');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    return imagingRecords.filter((rec) => {
      const matchesUhid =
        rec.uhid.toLowerCase().includes(searchUhid.toLowerCase()) ||
        rec.patientName.toLowerCase().includes(searchUhid.toLowerCase());
      const matchesType = scanTypeFilter === 'All' || rec.scanType === scanTypeFilter;
      const matchesDate = !dateFilter || rec.scanDate === dateFilter;
      return matchesUhid && matchesType && matchesDate;
    });
  }, [imagingRecords, searchUhid, scanTypeFilter, dateFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setPreviewUrl(String(reader.result));
      reader.readAsDataURL(file);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === patientId);
    if (!patient) return;

    const fallbackSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#0f172a"/><text x="30" y="50" fill="#38bdf8" font-family="monospace" font-size="16">DICOM STUDY // ${scanType.toUpperCase()}</text><text x="30" y="80" fill="#e2e8f0" font-family="monospace" font-size="14">${patient.name} (${patient.uhid}) - ${bodyPart}</text></svg>`
    )}`;

    addImagingRecord({
      patientId: patient.id,
      patientName: patient.name,
      uhid: patient.uhid,
      scanType,
      bodyPart,
      scanDate,
      technician,
      imageStatus: 'DICOM Verified',
      dicomStudyUid: `1.2.840.113619.2.55.3.${Date.now()}`,
      modality: scanType === 'MRI' ? 'MR' : scanType === 'CT Scan' ? 'CT' : scanType === 'Ultrasound' ? 'US' : 'DX',
      fileName,
      previewUrl: previewUrl || fallbackSvg,
      notes,
    });

    setUploadOpen(false);
    setPreviewUrl('');
    setNotes('');
  };

  const handleDownload = (rec: ImagingRecord, customUrl?: string, slideNum?: number) => {
    const url = customUrl || rec.previewUrl;
    const ext = url.endsWith('.jpg') ? 'jpg' : url.endsWith('.png') ? 'png' : 'svg';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.uhid}_${rec.scanType}_${rec.id}${slideNum ? `_slide${slideNum}` : ''}.${ext}`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Image Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            DICOM-compatible medical imaging repository, study preview, and patient association
          </p>
        </div>
        <button
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Upload Medical Image
        </button>
      </div>

      {/* 5 Dashboard Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Studies', value: imgStats.totalStudies, cls: 'text-sky-700 bg-sky-50' },
          { label: 'DICOM Verified', value: imgStats.dicomVerified, cls: 'text-emerald-700 bg-emerald-50' },
          { label: 'Pending Review', value: imgStats.pendingReview, cls: 'text-amber-700 bg-amber-50' },
          { label: 'Recent Uploads', value: imgStats.recentUploads, cls: 'text-indigo-700 bg-indigo-50' },
          { label: 'Storage Used', value: imgStats.storageUsed, cls: 'text-slate-700 bg-slate-100' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
            <div className="text-xs font-medium text-slate-500">{s.label}</div>
            <div className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-lg text-lg font-bold ${s.cls}`}>
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchUhid}
              onChange={(e) => setSearchUhid(e.target.value)}
              placeholder="Search by UHID or Patient Name..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
            />
          </div>

          <select
            value={scanTypeFilter}
            onChange={(e) => setScanTypeFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
          >
            <option value="All">All Scan Types</option>
            <option value="X-ray">X-ray</option>
            <option value="CT Scan">CT Scan</option>
            <option value="MRI">MRI</option>
            <option value="Ultrasound">Ultrasound</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
          />
        </div>

        <div className="inline-flex bg-slate-100 rounded-xl p-1">
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-lg cursor-pointer ${
              viewMode === 'table' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500'
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('gallery')}
            className={`p-1.5 rounded-lg cursor-pointer ${
              viewMode === 'gallery' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500'
            }`}
            title="Gallery View"
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table or Gallery */}
      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Image ID</th>
                  <th className="py-3 px-4">Patient &amp; UHID</th>
                  <th className="py-3 px-4">Scan Type</th>
                  <th className="py-3 px-4">Body Part</th>
                  <th className="py-3 px-4">Scan Date</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600">{rec.id}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{rec.patientName}</div>
                      <div className="text-[11px] text-slate-500">UHID: {rec.uhid}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{rec.scanType}</td>
                    <td className="py-3 px-4 text-slate-600">{rec.bodyPart}</td>
                    <td className="py-3 px-4 text-slate-600">{rec.scanDate}</td>
                    <td className="py-3 px-4 text-slate-600">{rec.technician}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={rec.imageStatus} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openPreview(rec)}
                        className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 font-medium cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>
                      <button
                        onClick={() => handleDownload(rec)}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs hover:shadow-sm transition-shadow"
            >
              <div
                onClick={() => openPreview(rec)}
                className="aspect-video bg-slate-900 cursor-pointer overflow-hidden"
              >
                <img
                  src={rec.previewUrl}
                  alt={rec.fileName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{rec.patientName}</span>
                  <StatusBadge status={rec.imageStatus} />
                </div>
                <div className="text-slate-500 mt-0.5">
                  UHID: {rec.uhid} • {rec.scanType} ({rec.bodyPart})
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">{rec.scanDate}</span>
                  <button
                    onClick={() => openPreview(rec)}
                    className="text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
                  >
                    Open DICOM View →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image Preview Modal */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {previewRecord.scanType} — {previewRecord.bodyPart}
                </h3>
                <p className="text-xs text-slate-500">
                  Patient: {previewRecord.patientName} (UHID: {previewRecord.uhid}) • Study UID:{' '}
                  <span className="font-mono">{previewRecord.dicomStudyUid}</span>
                </p>
              </div>
              <button
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3">
              <div className="lg:col-span-2 bg-slate-950 flex flex-col items-center justify-center p-4 gap-3">
                {/* DICOM Viewer Toolbar */}
                <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      title="Rotate 90°"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setZoom(1);
                        setRotation(0);
                        setBrightness(100);
                        setContrast(100);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      onClick={() => setCompareMode((c) => !c)}
                      className={`px-2 py-1 rounded-lg cursor-pointer ${
                        compareMode ? 'bg-sky-600 text-white' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      Compare
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1">
                      W:
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={contrast}
                        onChange={(e) => setContrast(Number(e.target.value))}
                        className="w-16"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      L:
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={brightness}
                        onChange={(e) => setBrightness(Number(e.target.value))}
                        className="w-16"
                      />
                    </label>
                  </div>
                </div>

                <div className={`relative w-full grid ${compareMode ? 'grid-cols-2 gap-3' : 'grid-cols-1'} items-center justify-items-center overflow-hidden bg-black rounded-lg min-h-[320px]`}>
                  {(() => {
                    const slides =
                      previewRecord.images && previewRecord.images.length > 0
                        ? previewRecord.images
                        : [
                            {
                              imageId: previewRecord.id,
                              uhid: previewRecord.uhid,
                              studyId: previewRecord.id,
                              scanType: previewRecord.scanType,
                              bodyPart: previewRecord.bodyPart,
                              imageUrl: previewRecord.previewUrl,
                              viewName: previewRecord.fileName,
                              slideNumber: 1,
                            },
                          ];
                    const currentSlide = slides[slideIndex] || slides[0];
                    const hasMultiple = slides.length > 1;
                    return (
                      <>
                        {hasMultiple && (
                          <button
                            type="button"
                            onClick={() =>
                              setSlideIndex((i) => (i - 1 + slides.length) % slides.length)
                            }
                            aria-label="Previous slide"
                            className="absolute left-2 z-10 p-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                        )}
                        <img
                          src={currentSlide.imageUrl}
                          alt={currentSlide.viewName || previewRecord.fileName}
                          style={{
                            transform: `scale(${zoom}) rotate(${rotation}deg)`,
                            filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                          }}
                          className="max-h-[360px] w-full rounded-lg object-contain transition-transform"
                        />
                        {hasMultiple && (
                          <button
                            type="button"
                            onClick={() => setSlideIndex((i) => (i + 1) % slides.length)}
                            aria-label="Next slide"
                            className="absolute right-2 z-10 p-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700 cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    );
                  })()}
                  {compareMode && (
                    <div className="text-center">
                      <img
                        src={imagingRecords[1]?.previewUrl || previewRecord.previewUrl}
                        alt="Prior Study"
                        className="max-h-[320px] rounded-lg object-contain opacity-90"
                      />
                      <span className="text-[10px] text-slate-400 block mt-1">Prior Comparison Study</span>
                    </div>
                  )}
                </div>

                {/* Thumbnail Navigation Strip & Slide Count */}
                {(() => {
                  const slides =
                    previewRecord.images && previewRecord.images.length > 0
                      ? previewRecord.images
                      : [
                          {
                            imageId: previewRecord.id,
                            uhid: previewRecord.uhid,
                            studyId: previewRecord.id,
                            scanType: previewRecord.scanType,
                            bodyPart: previewRecord.bodyPart,
                            imageUrl: previewRecord.previewUrl,
                            viewName: previewRecord.fileName,
                            slideNumber: 1,
                          },
                        ];
                  const currentSlide = slides[slideIndex] || slides[0];
                  return (
                    <div className="w-full flex flex-col gap-2 px-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          {currentSlide.viewName} •{' '}
                          <span className="text-slate-500">
                            Demonstration sample image (not an actual patient scan)
                          </span>
                        </span>
                        <span className="font-mono text-slate-300">
                          {slideIndex + 1}/{slides.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {slides.map((s, idx) => (
                          <button
                            key={s.imageId}
                            type="button"
                            onClick={() => setSlideIndex(idx)}
                            title={s.viewName}
                            aria-label={`Image ${idx + 1}: ${s.viewName}`}
                            className={`flex flex-col rounded-lg overflow-hidden bg-slate-900 transition-all cursor-pointer text-left ${
                              idx === slideIndex
                                ? 'border-2 border-sky-400 ring-2 ring-sky-400/30'
                                : 'border border-slate-700 opacity-75 hover:opacity-100 hover:border-slate-500'
                            }`}
                          >
                            <div className="h-[72px] w-full bg-black flex items-center justify-center overflow-hidden">
                              <img
                                src={s.imageUrl}
                                alt={s.viewName}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="px-2 py-1 bg-slate-900 border-t border-slate-800">
                              <div className="text-[10px] font-semibold text-slate-200 leading-tight">
                                Image {idx + 1}
                              </div>
                              <div className="text-[9px] text-slate-400 truncate leading-tight">
                                {s.viewName}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="p-5 space-y-3 text-xs border-t lg:border-t-0 lg:border-l border-slate-100">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                  Examination Metadata
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Image ID</span>
                    <span className="font-mono font-semibold">{previewRecord.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Modality</span>
                    <span className="font-semibold">{previewRecord.modality}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Scan Date</span>
                    <span>{previewRecord.scanDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Technician</span>
                    <span>{previewRecord.technician}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Quality Status</span>
                    <select
                      value={previewRecord.imageStatus}
                      onChange={(e) => {
                        const st = e.target.value as ImagingRecord['imageStatus'];
                        updateImageStatus(previewRecord.id, st);
                        setPreviewRecord({ ...previewRecord, imageStatus: st });
                      }}
                      className="border border-slate-200 rounded-lg px-2 py-1 text-[11px] bg-white"
                    >
                      <option value="Uploaded">Uploaded</option>
                      <option value="Processing">Processing</option>
                      <option value="DICOM Verified">DICOM Verified</option>
                      <option value="Verified">Verified</option>
                      <option value="Review Required">Review Required</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>
                {previewRecord.notes && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                    <span className="font-semibold block mb-1">Technician Notes:</span>
                    {previewRecord.notes}
                  </div>
                )}
                <button
                  onClick={() => {
                    setPreviewRecord(null);
                    setActiveModule('reports');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Create Report from Study
                </button>
                <button
                  onClick={() => {
                    const slides =
                      previewRecord.images && previewRecord.images.length > 0
                        ? previewRecord.images
                        : [];
                    const active = slides[slideIndex];
                    handleDownload(previewRecord, active?.imageUrl, active ? slideIndex + 1 : undefined);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Authorized Image
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Upload Medical Image</h3>
              <button onClick={() => setUploadOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Patient</label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.uhid})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Scan Type</label>
                  <select
                    value={scanType}
                    onChange={(e) => setScanType(e.target.value as ScanType)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="X-ray">X-ray</option>
                    <option value="CT Scan">CT Scan</option>
                    <option value="MRI">MRI</option>
                    <option value="Ultrasound">Ultrasound</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Body Part</label>
                  <input
                    type="text"
                    value={bodyPart}
                    onChange={(e) => setBodyPart(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Scan Date</label>
                  <input
                    type="date"
                    value={scanDate}
                    onChange={(e) => setScanDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Technician</label>
                  <select
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  >
                    {TECHNICIANS.filter((t) => t.department === 'Radiology').map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Select Image / DICOM File
                </label>
                <input
                  type="file"
                  accept="image/*,.dcm"
                  onChange={handleFileChange}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
                >
                  Upload &amp; Associate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
