import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  Camera,
  RefreshCw,
  AlertCircle,
  Move,
  Download,
  Share2,
  Maximize2,
  Minimize2,
  Ruler,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const MIN_SCALE = 0.2;
const MAX_SCALE = 3.0;
const SCALE_STEP = 0.15;

const MIN_CAM_ZOOM = 1;
const MAX_CAM_ZOOM = 2;
const CAM_ZOOM_STEP = 0.2;

const getPresetForCategory = (category = '') => {
  const lower = category.toLowerCase();
  if (lower.includes('tv') || lower.includes('television')) {
    return { id: 'wall', label: 'Wall Placement', position: { x: 0, y: -65 } };
  }
  if (lower.includes('refrigerator') || lower.includes('fridge')) {
    return { id: 'floor', label: 'Floor Placement', position: { x: 0, y: 65 } };
  }
  if (lower.includes('washing') || lower.includes('washer')) {
    return { id: 'floor', label: 'Floor Placement', position: { x: 0, y: 75 } };
  }
  return { id: 'center', label: 'Center', position: { x: 0, y: 0 } };
};

const PRESET_POSITIONS = {
  wall: { x: 0, y: -65 },
  floor: { x: 0, y: 70 },
  center: { x: 0, y: 0 },
};

export default function TryNowModal({ isOpen, onClose, product, overlayImageSrc }) {
  const { showToast } = useToast();

  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const overlayImgRef = useRef(null);
  const streamRef = useRef(null);

  const initialPreset = useMemo(
    () => getPresetForCategory(product?.category || ''),
    [product?.category]
  );

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraState, setCameraState] = useState('requesting'); // 'requesting' | 'active' | 'error'
  const [cameraError, setCameraError] = useState('');

  // AR Transform State
  const [activePreset, setActivePreset] = useState(initialPreset.id);
  const [position, setPosition] = useState(initialPreset.position);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [cameraZoom, setCameraZoom] = useState(1);

  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, originX: 0, originY: 0 });
  const activePointersRef = useRef(new Map());
  const pinchStartRef = useRef(null);

  // Captured Screenshot State
  const [capturedPreview, setCapturedPreview] = useState(null); // { dataUrl, blob }

  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCameraTracks();
    setCameraState('requesting');
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('error');
      setCameraError(
        'Camera API is unavailable in this browser or requires a secure (HTTPS / localhost) connection.'
      );
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('active');
    } catch (err) {
      setCameraState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Please allow camera access in your browser settings and retry.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera device was found on this device.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Camera is currently in use by another application.');
      } else {
        setCameraError(err.message || 'Unable to access camera.');
      }
    }
  }, [facingMode, stopCameraTracks]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraTracks();
      setCapturedPreview(null);
      return;
    }

    // Apply category placement preset on open
    setActivePreset(initialPreset.id);
    setPosition(initialPreset.position);
    setScale(1);
    setRotation(0);
    setCameraZoom(1);
    setCapturedPreview(null);

    startCamera();

    return () => {
      stopCameraTracks();
    };
  }, [isOpen, initialPreset, startCamera, stopCameraTracks]);

  const handleClose = () => {
    stopCameraTracks();
    setCapturedPreview(null);
    onClose();
  };

  const handleApplyPreset = (presetId) => {
    setActivePreset(presetId);
    setPosition(PRESET_POSITIONS[presetId] || { x: 0, y: 0 });
  };

  const handleReset = () => {
    setPosition(PRESET_POSITIONS[activePreset] || { x: 0, y: 0 });
    setScale(1);
    setRotation(0);
    setCameraZoom(1);
  };

  // Pointer drag & pinch-to-zoom handlers
  const getPinchDistance = (p1, p2) => Math.hypot(p2.x - p1.x, p2.y - p1.y);

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const [p1, p2] = Array.from(activePointersRef.current.values());
      pinchStartRef.current = {
        distance: getPinchDistance(p1, p2),
        initialScale: scale,
      };
      setDragging(false);
      return;
    }

    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: position.x,
      originY: position.y,
    };
  };

  const handlePointerMove = (e) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const [p1, p2] = Array.from(activePointersRef.current.values());
      const dist = getPinchDistance(p1, p2);
      if (pinchStartRef.current.distance > 0) {
        const nextScale =
          pinchStartRef.current.initialScale * (dist / pinchStartRef.current.distance);
        setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(nextScale.toFixed(2)))));
      }
      return;
    }

    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setPosition({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy,
    });
  };

  const handlePointerUp = (e) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (dragging) {
      setDragging(false);
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleStageWheel = (e) => {
    if (!overlayImageSrc || capturedPreview) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((s + delta).toFixed(2)))));
  };

  // HTML5 Canvas Screenshot with rotation, scale, position, and camera zoom
  const handleCaptureScreenshot = () => {
    const video = videoRef.current;
    const stage = stageRef.current;
    const overlayImg = overlayImgRef.current;

    if (!video || !stage || video.readyState < 2) {
      showToast('Camera feed is not ready yet.', 'error');
      return;
    }

    try {
      const stageRect = stage.getBoundingClientRect();
      const width = video.videoWidth || Math.round(stageRect.width);
      const height = video.videoHeight || Math.round(stageRect.height);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      // Draw video with cameraZoom centered
      ctx.save();
      const zoomedW = width * cameraZoom;
      const zoomedH = height * cameraZoom;
      const offsetX = (width - zoomedW) / 2;
      const offsetY = (height - zoomedH) / 2;
      ctx.drawImage(video, offsetX, offsetY, zoomedW, zoomedH);
      ctx.restore();

      // Draw rotated & scaled transparent PNG overlay at exact stage position
      if (overlayImg && overlayImg.complete && overlayImg.naturalWidth > 0) {
        const scaleX = width / stageRect.width;
        const scaleY = height / stageRect.height;

        const baseW = overlayImg.offsetWidth * scale;
        const baseH = overlayImg.offsetHeight * scale;
        const centerX = (stageRect.width / 2 + position.x) * scaleX;
        const centerY = (stageRect.height / 2 + position.y) * scaleY;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(
          overlayImg,
          (-baseW * scaleX) / 2,
          (-baseH * scaleY) / 2,
          baseW * scaleX,
          baseH * scaleY
        );
        ctx.restore();
      }

      const dataUrl = canvas.toDataURL('image/png');
      canvas.toBlob((blob) => {
        setCapturedPreview({ dataUrl, blob });
      }, 'image/png');
    } catch {
      showToast('Unable to capture screenshot due to browser canvas restrictions.', 'error');
    }
  };

  const handleDownloadPreview = () => {
    if (!capturedPreview?.dataUrl) return;
    const link = document.createElement('a');
    link.download = `tryon-${product?.slug || 'ar-preview'}.png`;
    link.href = capturedPreview.dataUrl;
    link.click();
    showToast('Preview downloaded!');
  };

  const handleSharePreview = async () => {
    if (!capturedPreview?.blob) {
      showToast('Sharing is not available for this capture.', 'info');
      return;
    }

    const file = new File([capturedPreview.blob], `tryon-${product?.slug || 'ar'}.png`, {
      type: 'image/png',
    });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `${product?.name} — TRYON AR Preview`,
          text: `Check out how ${product?.name} looks in my space!`,
          files: [file],
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          showToast('Unable to share preview on this device.', 'error');
        }
      }
    } else if (navigator.share) {
      try {
        await navigator.share({
          title: `${product?.name} — TRYON AR Preview`,
          text: `Check out ${product?.name} on TRYON!`,
          url: window.location.href,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          showToast('Web Share is not supported on this browser. Use Download instead.', 'info');
        }
      }
    } else {
      showToast('Web Share is not supported on this browser. Please use Download Preview.', 'info');
    }
  };

  if (!isOpen) return null;

  const hasDimensions =
    product?.width !== null &&
    product?.width !== undefined &&
    product?.height !== null &&
    product?.height !== undefined;
  const dimensionText = hasDimensions
    ? `${product.width} × ${product.height}${
        product.depth ? ` × ${product.depth}` : ''
      } ${product.dimensionUnit || 'cm'}`
    : null;

  const displayPrice =
    product?.salePrice !== null &&
    product?.salePrice !== undefined &&
    Number(product.salePrice) < Number(product?.regularPrice ?? 0)
      ? product.salePrice
      : product?.regularPrice;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Try Now AR preview for ${product?.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-neutral-950 text-white"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-neutral-950/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Camera className="h-3.5 w-3.5" />
            AR Scale Preview
          </span>

          {/* Placement Presets */}
          <div className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 sm:flex">
            {[
              { id: 'wall', label: 'Wall' },
              { id: 'floor', label: 'Floor' },
              { id: 'center', label: 'Center' },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  activePreset === preset.id
                    ? 'bg-white text-neutral-900'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {cameraState === 'active' && (
            <>
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                title="Switch camera"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Flip</span>
              </button>

              <button
                type="button"
                onClick={handleCaptureScreenshot}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-emerald-400"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Screenshot</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-200"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close Preview</span>
          </button>
        </div>
      </div>

      {/* Main AR Stage */}
      <div
        ref={stageRef}
        onWheel={handleStageWheel}
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-neutral-900"
      >
        {/* Live Video with Camera Zoom */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ transform: `scale(${cameraZoom})` }}
          className={`h-full w-full object-cover transition-transform duration-200 ${
            cameraState === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Requesting State */}
        {cameraState === 'requesting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-white/10">
              <Camera className="h-7 w-7 text-white" />
            </div>
            <p className="text-sm font-semibold text-white">Requesting camera permission...</p>
            <p className="max-w-xs text-xs text-neutral-400">
              Allow camera access to position {product?.name} in your space.
            </p>
          </div>
        )}

        {/* Camera Error State */}
        {cameraState === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/20 text-red-400">
              <AlertCircle className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-white">Camera Unavailable</p>
            <p className="max-w-md text-xs leading-relaxed text-neutral-300">{cameraError}</p>
            <button
              type="button"
              onClick={startCamera}
              className="mt-1 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Camera
            </button>
          </div>
        )}

        {/* Draggable, Scalable & Rotatable Transparent PNG Overlay */}
        {overlayImageSrc && (
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
            }}
            className={`touch-none select-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            } relative z-10 flex max-h-[55vh] max-w-[75vw] flex-col items-center justify-center sm:max-w-[400px]`}
          >
            <img
              ref={overlayImgRef}
              src={overlayImageSrc}
              alt={product?.name}
              crossOrigin="anonymous"
              draggable={false}
              className="pointer-events-none max-h-[50vh] w-auto max-w-full object-contain drop-shadow-[0_22px_35px_rgba(0,0,0,0.45)]"
            />
            {dimensionText && (
              <span className="pointer-events-none mt-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                <Ruler className="h-3 w-3 text-emerald-300" />
                {dimensionText}
              </span>
            )}
          </div>
        )}

        {/* Floating Product Information Panel */}
        <div className="absolute left-4 top-4 z-20 hidden w-64 rounded-2xl border border-white/15 bg-neutral-950/75 p-4 backdrop-blur-md md:block">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            {product?.brand || product?.category}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-white">{product?.name}</p>
          <p className="mt-1 text-base font-bold text-emerald-300">${displayPrice}</p>
          {dimensionText && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-300">
              <Ruler className="h-3.5 w-3.5 text-neutral-400" />
              <span>{dimensionText}</span>
            </p>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ExternalLink className="h-3 w-3" />
            View Details
          </button>
        </div>

        {/* Drag Hint */}
        {cameraState === 'active' && !capturedPreview && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xs">
            <span className="inline-flex items-center gap-1.5">
              <Move className="h-3 w-3" />
              Drag to move • {activePreset.toUpperCase()} preset
            </span>
          </div>
        )}

        {/* Captured Screenshot Modal Overlay */}
        {capturedPreview && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-neutral-900 p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Captured AR Preview</h3>
                <button
                  type="button"
                  onClick={() => setCapturedPreview(null)}
                  className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black">
                <img
                  src={capturedPreview.dataUrl}
                  alt="Captured AR Preview"
                  className="max-h-72 w-full object-contain"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPreview}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white py-2.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Preview
                </button>
                <button
                  type="button"
                  onClick={handleSharePreview}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Floating AR Control Panel */}
      <div className="border-t border-white/10 bg-neutral-950/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          {/* Product Size Controls */}
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-medium text-neutral-400 sm:inline">
              Size:
            </span>
            <button
              type="button"
              onClick={() =>
                setScale((s) => Math.max(MIN_SCALE, Number((s - SCALE_STEP).toFixed(2))))
              }
              disabled={scale <= MIN_SCALE}
              title="Decrease Size"
              aria-label="Decrease Size"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center text-xs font-semibold">
              {Math.round(scale * 100)}%
            </span>
            <input
              type="range"
              min={MIN_SCALE}
              max={MAX_SCALE}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              aria-label="Product Size Slider"
              className="hidden h-1.5 w-24 cursor-pointer accent-emerald-400 sm:block"
            />
            <button
              type="button"
              onClick={() =>
                setScale((s) => Math.min(MAX_SCALE, Number((s + SCALE_STEP).toFixed(2))))
              }
              disabled={scale >= MAX_SCALE}
              title="Increase Size"
              aria-label="Increase Size"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Rotation Controls */}
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-medium text-neutral-400 sm:inline">
              Rotate:
            </span>
            <button
              type="button"
              onClick={() => setRotation((r) => r - 15)}
              title="Rotate Left"
              aria-label="Rotate Left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-xs font-semibold">{rotation}°</span>
            <button
              type="button"
              onClick={() => setRotation((r) => r + 15)}
              title="Rotate Right"
              aria-label="Rotate Right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Camera Zoom Controls */}
          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-medium text-neutral-400 sm:inline">
              Zoom:
            </span>
            <button
              type="button"
              onClick={() =>
                setCameraZoom((z) =>
                  Math.max(MIN_CAM_ZOOM, Number((z - CAM_ZOOM_STEP).toFixed(1)))
                )
              }
              disabled={cameraZoom <= MIN_CAM_ZOOM}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-9 text-center text-xs font-semibold">{cameraZoom}x</span>
            <button
              type="button"
              onClick={() =>
                setCameraZoom((z) =>
                  Math.min(MAX_CAM_ZOOM, Number((z + CAM_ZOOM_STEP).toFixed(1)))
                )
              }
              disabled={cameraZoom >= MAX_CAM_ZOOM}
              title="Zoom In"
              aria-label="Zoom In"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Reset Position */}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset Position
          </button>
        </div>
      </div>
    </div>
  );
}
