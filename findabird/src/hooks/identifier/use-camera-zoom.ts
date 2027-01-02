import { useRef, useState } from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

// Distance entre deux doigts.
function fingers(e: GestureResponderEvent) {
  const [a, b] = e.nativeEvent.touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

// Zoom de la caméra en pinçant avec deux doigts (0 = pas de zoom, 1 = maximum).
// `touchHandlers` est à poser sur une vue qui couvre la caméra.
export function useCameraZoom() {
  const [zoom, setZoom] = useState(0);
  const pinch = useRef<{ start: number; zoom: number } | null>(null);

  function onTouchMove(e: GestureResponderEvent) {
    if (e.nativeEvent.touches.length !== 2) return;
    if (!pinch.current) {
      pinch.current = { start: fingers(e), zoom };
      return;
    }
    const ratio = fingers(e) / pinch.current.start;
    setZoom(Math.min(1, Math.max(0, pinch.current.zoom + (ratio - 1) * 0.5)));
  }

  function end() {
    pinch.current = null;
  }

  const touchHandlers: ViewProps = { onTouchMove, onTouchEnd: end, onTouchCancel: end };
  return { zoom, touchHandlers };
}
