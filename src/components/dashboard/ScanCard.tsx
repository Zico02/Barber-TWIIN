"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ScanLine } from "lucide-react";
import { findLoyaltyCustomerAction } from "@/actions/loyalty";
import { cardCodeFromScan } from "@/lib/domain/scan";
import { LoyaltyPanel } from "@/components/loyalty/LoyaltyPanel";
import { Dialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui";

const SIZE = 600; // side of the square analysed, in pixels
const EVERY_MS = 150;

/** "Scanner une carte": reads the client's QR code with the phone camera and opens their card, without leaving the app. */
export function ScanCard({ className = "btn-outline btn-sm" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        <ScanLine className="h-4 w-4" /> Scanner une carte
      </button>
      {open && <ScanDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function ScanDialog({ onClose }: { onClose: () => void }) {
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const onRead = useCallback(async (text: string) => {
    const code = cardCodeFromScan(text);
    if (!code) return setMessage("Ce QR code n'est pas une carte fidélité Barber TWIIN.");
    setMessage(null);
    setChecking(true);
    try {
      const r = await findLoyaltyCustomerAction(code);
      if (!r.ok) setMessage(r.message);
      else if (!r.data) setMessage(`Aucun client avec le code ${code}.`);
      else setCustomerId(r.data);
    } catch {
      setMessage("Connexion impossible. Vérifiez internet et réessayez.");
    } finally {
      setChecking(false);
    }
  }, []);

  return (
    <Dialog open onClose={onClose} title={customerId ? "Carte fidélité" : "Scanner une carte"}>
      {customerId ? (
        <>
          <LoyaltyPanel customerId={customerId} />
          <button className="btn-outline mt-4 w-full" onClick={() => setCustomerId(null)}>
            <ScanLine className="h-4 w-4" /> Scanner une autre carte
          </button>
        </>
      ) : (
        <>
          <Scanner paused={checking} onRead={onRead} />
          <p className="mt-3 text-center text-sm text-ivory-muted">Placez le QR code de la carte du client dans le cadre.</p>
          <p className="mt-2 min-h-5 text-center text-sm text-bad" role="status">{message}</p>
        </>
      )}
    </Dialog>
  );
}

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: "L'accès à la caméra est refusé. Autorisez-la dans les réglages du téléphone, puis réessayez.",
  NotFoundError: "Aucune caméra trouvée sur cet appareil.",
  NotReadableError: "La caméra est utilisée par une autre application. Fermez-la, puis réessayez.",
};

function Scanner({ paused, onRead }: { paused: boolean; onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let last = { text: "", at: 0 };
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
        const [media, { default: jsQR }] = await Promise.all([
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }),
          import("jsqr"),
        ]);
        stream = media;
        const v = video.current;
        if (stopped || !v) return stop();
        v.srcObject = media;
        await v.play();
        if (stopped) return;
        setReady(true);

        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = SIZE;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        const tick = () => {
          if (stopped) return;
          const side = Math.min(v.videoWidth, v.videoHeight);
          if (!pausedRef.current && side > 0) {
            // Same centred square as the one shown on screen
            ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
            const text = jsQR(ctx.getImageData(0, 0, SIZE, SIZE).data, SIZE, SIZE, { inversionAttempts: "dontInvert" })?.data;
            // The same code stays in view for many frames: report it again only after a pause
            if (text && (text !== last.text || Date.now() - last.at > 3000)) {
              last = { text, at: Date.now() };
              onRead(text);
            }
          }
          timer = setTimeout(tick, EVERY_MS);
        };
        tick();
      } catch (e) {
        if (stopped) return;
        stop();
        setError(CAMERA_ERRORS[(e as Error)?.name] ?? "La caméra n'a pas pu démarrer. Réessayez.");
      }
    })();
    return stop;
  }, [attempt, onRead]);

  if (error)
    return (
      <div className="rounded-lg border border-hair p-6 text-center">
        <Camera className="mx-auto h-8 w-8 text-gold" />
        <p className="mt-3 text-sm text-ivory">{error}</p>
        <p className="mt-2 text-xs text-ivory-muted">Vous pouvez aussi taper le code TW-… dans la recherche de la page Clients.</p>
        <button
          className="btn-outline btn-sm mt-4"
          onClick={() => {
            setError(null);
            setReady(false);
            setAttempt((n) => n + 1);
          }}
        >
          Réessayer
        </button>
      </div>
    );

  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl bg-black">
      <video ref={video} className="h-full w-full object-cover" playsInline muted />
      <div className="pointer-events-none absolute inset-[14%] rounded-2xl border-2 border-gold shadow-[0_0_0_999px_rgba(0,0,0,0.4)]" />
      {(!ready || paused) && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <Spinner />
        </div>
      )}
    </div>
  );
}
