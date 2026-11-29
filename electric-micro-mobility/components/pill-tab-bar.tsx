import type { Tabs } from 'expo-router';
import React, { memo, useEffect, useState, type ComponentProps } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { FontFamily } from '@/constants/theme';
import { MotionPressable } from '@/components/wayfinder/motion';
import { TAB_BAR_HEIGHT, useWayfinder } from '@/hooks/use-wayfinder';

/** expo-router bundles its own React Navigation, so take the props type from its `Tabs`. */
export type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function PillTabBarInner({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { c } = useWayfinder();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [barWidth, setBarWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(state.index));
  const tabWidth = Math.max(0, (barWidth - 12 - (state.routes.length - 1) * 2) / state.routes.length);

  useEffect(() => {
    if (reducedMotion) {
      position.setValue(state.index);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: state.index,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [position, reducedMotion, state.index]);

  return (
    <View onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)} style={[styles.bar, {
      backgroundColor: c.inverse,
      bottom: Math.max(insets.bottom, 12),
      left: Math.max(12, (width - 580) / 2),
      right: Math.max(12, (width - 580) / 2),
    }]} accessibilityRole="tablist">
      {barWidth > 0 && (
        <Animated.View
          testID="active-tab-highlight"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.highlight, {
            width: tabWidth,
            backgroundColor: c.accent,
            transform: [{ translateX: position.interpolate({
              inputRange: [0, 1],
              outputRange: [0, tabWidth + 2],
            }) }],
          }]}
        />
      )}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = (typeof options.tabBarLabel === 'string' ? options.tabBarLabel : options.title ?? route.name) as string;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        const iconEl =
          options.tabBarIcon?.({
            focused: isFocused,
            color: isFocused ? c.onAccent : c.inverseMuted,
            size: 20,
          }) ?? null;

        return (
          <MotionPressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            aria-selected={isFocused}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            onPressIn={() => {
              if (Platform.OS !== 'ios') return;
              void import('expo-haptics').then((Haptics) =>
                Haptics.selectionAsync()
              ).catch(() => {});
            }}
            style={({ pressed }) => [styles.tab, {
              opacity: pressed ? 0.8 : 1,
            }]}>
            <View style={styles.icon}>
              {iconEl}
            </View>
            <Text style={[styles.label, { color: isFocused ? c.onAccent : c.inverseMuted }]} numberOfLines={1}>
              {label}
            </Text>
          </MotionPressable>
        );
      })}
    </View>
  );
}

/** Stable reference for `<Tabs tabBar={PillTabBar} />` — avoids new render prop each layout pass. */
export const PillTabBar = memo(PillTabBarInner);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    height: TAB_BAR_HEIGHT,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 2,
    shadowColor: '#121212',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  highlight: {
    position: 'absolute',
    top: 6,
    left: 6,
    height: 52,
    borderRadius: 18,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 18,
  },
  icon: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FontFamily.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
});
