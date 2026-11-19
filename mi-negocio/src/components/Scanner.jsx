import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Sheet, toastError } from "@/components/ui";

/** Escáner de código de barras con la cámara (html5-qrcode). */
export function Scanner({ open, onClose, onResult }) {
  const [error, setError] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    let scanner;
    let parado = false;
    setError("");
    (async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats: F } = await import("html5-qrcode");
        scanner = new Html5Qrcode("scanner-view", {
          formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.QR_CODE],
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        });
        ref.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: (w, h) => ({ width: Math.min(w * 0.85, 320), height: Math.min(h * 0.5, 160) }) },
          (texto) => {
            if (parado) return;
            parado = true;
            navigator.vibrate?.(60);
            scanner.stop().catch(() => {}).finally(() => onResult(texto.trim()));
          },
          () => {}
        );
      } catch (e) {
        setError("No pude abrir la cámara. Revisa los permisos del navegador o escribe el código a mano.");
      }
    })();
    return () => {
      parado = true;
      const s = ref.current;
      if (s?.isScanning) s.stop().catch(() => {});
    };
  }, [open, onResult]);

  return (
    <Sheet open={open} onClose={onClose} title="Escanear código de barras">
      <div id="scanner-view" className="overflow-hidden rounded-2xl bg-slate-900" style={{ minHeight: 260 }} />
      {error ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Camera className="h-4 w-4" /> Apunta al código y mantén el celular quieto.</p>
      )}
    </Sheet>
  );
}

/** Subida de foto a Base44 (UploadFile). */
export function PhotoInput({ value, onChange, label = "Foto", className = "" }) {
  const [subiendo, setSubiendo] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendo(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onChange(file_url);
    } catch (err) {
      toastError(err, "No se pudo subir la imagen");
    } finally {
      setSubiendo(false);
      e.target.value = "";
    }
  };
  return (
    <label className={`relative flex cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-slate-400 transition hover:border-green-400 ${className}`}>
      {value ? <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" /> : (
        <span className="flex flex-col items-center gap-1 text-xs font-semibold">
          {subiendo ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
          {subiendo ? "Subiendo…" : label}
        </span>
      )}
      {value && subiendo && <span className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="h-6 w-6 animate-spin text-slate-600" /></span>}
      <input type="file" accept="image/*" className="hidden" onChange={pick} />
    </label>
  );
}
