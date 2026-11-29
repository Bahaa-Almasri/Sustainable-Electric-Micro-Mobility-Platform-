import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const useNativeDriver = Platform.OS !== 'web';

/** Small, interruptible feedback shared by buttons and navigation. */
export function MotionPressable({ style, onPressIn, onPressOut, onHoverIn, onHoverOut, ...props }: PressableProps) {
  const reducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const animate = (toValue: number) => {
    if (reducedMotion) return;
    Animated.spring(scale, { toValue, speed: 28, bounciness: 0, useNativeDriver }).start();
  };

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => { setPressed(true); animate(0.97); onPressIn?.(event); }}
      onPressOut={(event) => { setPressed(false); animate(1); onPressOut?.(event); }}
      onHoverIn={(event) => { setHovered(true); onHoverIn?.(event); }}
      onHoverOut={(event) => { setHovered(false); onHoverOut?.(event); }}
      style={[typeof style === 'function' ? style({ pressed, hovered }) : style, { transform: [{ scale }] }]}
    />
  );
}

/** Content appears once, without motion when the device requests reduced motion. */
export function FadeIn({ children, style, delay = 0 }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 280, delay, useNativeDriver });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, reducedMotion]);

  return (
    <Animated.View style={[style, {
      opacity: progress,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
    }]}>
      {children}
    </Animated.View>
  );
}
