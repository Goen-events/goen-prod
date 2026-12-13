/**
 * Live QR scanner for the web app. Opens the back camera with getUserMedia and reads each
 * frame with the browser's BarcodeDetector where it exists (Chrome, Android) or jsQR
 * otherwise (iPhone Safari). Calls onCode once per new code. Nothing leaves the device.
 *
 * iOS/Android builds will use expo-camera instead; this component renders a note there.
 */
import { createElement, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import jsQR from 'jsqr';
import { Txt } from './Txt';
import { colors } from '@/theme/tokens';

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export function QrCamera({ onCode, torch, paused }: { onCode: (text: string) => void; torch?: boolean; paused?: boolean }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cb = useRef(onCode);
  useEffect(() => {
    cb.current = onCode;
  });
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let stop = false;
    let last = '';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const W = window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector };
    const detector = W.BarcodeDetector ? new W.BarcodeDetector({ formats: ['qr_code'] }) : null;

    const read = async (v: HTMLVideoElement): Promise<string | null> => {
      if (detector) {
        try {
          const r = await detector.detect(v);
          if (r[0]?.rawValue) return r[0].rawValue;
          return null;
        } catch {
          /* fall through to jsQR */
        }
      }
      if (!ctx || !v.videoWidth) return null;
      const scale = Math.min(1, 640 / v.videoWidth);
      canvas.width = Math.round(v.videoWidth * scale);
      canvas.height = Math.round(v.videoHeight * scale);
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
    };

    const loop = async () => {
      while (!stop) {
        const v = video.current;
        if (v && v.readyState >= 2 && !pausedRef.current) {
          const text = await read(v);
          if (text && text !== last) {
            last = text;
            cb.current(text);
          }
        }
        await new Promise((r) => setTimeout(r, 180));
      }
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setError('This browser can’t use the camera. Try Safari or Chrome.');
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (stop) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) {
          video.current.srcObject = s;
          await video.current.play().catch(() => {});
        }
        loop();
      } catch (e) {
        const name = (e as { name?: string }).name;
        setError(name === 'NotAllowedError' ? 'Camera access is off. Allow it in your browser settings, then reload.' : 'Couldn’t open the camera.');
      }
    })();

    return () => {
      stop = true;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, []);

  // Torch works on Android Chrome; iPhone browsers don't offer it.
  useEffect(() => {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    track.applyConstraints({ advanced: [{ torch: !!torch } as MediaTrackConstraintSet] }).catch(() => {});
  }, [torch]);

  if (Platform.OS !== 'web')
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Txt color={colors.white} align="center">
          Scanning in the app is coming with the iPhone and Android builds. For now, scan with your phone’s camera.
        </Txt>
      </View>
    );

  return (
    <View style={{ position: 'absolute', inset: 0, backgroundColor: '#000' } as object}>
      {createElement('video', {
        ref: video,
        muted: true,
        playsInline: true,
        autoPlay: true,
        style: { width: '100%', height: '100%', objectFit: 'cover' },
      })}
      {error ? (
        <View style={{ position: 'absolute', left: 24, right: 24, top: '45%' } as object}>
          <Txt color={colors.white} align="center">
            {error}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
