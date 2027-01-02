import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder } from 'react-native';

// Panneau du bas déplaçable avec le doigt, qui se cale sur 3 positions.
export function useBottomSheet(height: number) {
  const FULL = Math.round(height * 0.75);
  const snaps = useMemo(() => [0, FULL - Math.round(height * 0.38), FULL - 150], [FULL, height]);
  const y = useRef(new Animated.Value(snaps[1])).current;
  const yNow = useRef(snaps[1]);
  const startY = useRef(0);
  const snapIndex = useRef(1);
  const [fullOpen, setFullOpen] = useState(false);

  useEffect(() => {
    const id = y.addListener(({ value }) => { yNow.current = value; });
    return () => y.removeListener(id);
  }, [y]);

  const snapTo = useCallback((i: number) => {
    snapIndex.current = i;
    setFullOpen(i === 0);
    Animated.spring(y, { toValue: snaps[i], useNativeDriver: true, bounciness: 4 }).start();
  }, [y, snaps]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { startY.current = yNow.current; },
    onPanResponderMove: (_, g) => {
      y.setValue(Math.min(snaps[2], Math.max(snaps[0], startY.current + g.dy)));
    },
    onPanResponderRelease: (_, g) => {
      const target = startY.current + g.dy + g.vy * 120;
      let best = 0;
      snaps.forEach((s, i) => { if (Math.abs(s - target) < Math.abs(snaps[best] - target)) best = i; });
      snapTo(best);
    },
  }), [snaps, snapTo, y]);

  return { y, FULL, snapTo, snapIndex, fullOpen, panHandlers: pan.panHandlers };
}

export type BottomSheetState = ReturnType<typeof useBottomSheet>;
