import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, ViewStyle, StyleProp, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useScreen } from './web';

export const C = {
  canvas: '#16161A',
  surface: '#23232A',
  surfaceHigh: '#2E2E36',
  text: '#F5F1EA',
  secondary: '#9A968E',
  accent: '#FF9F5A',
  accentDeep: '#FF8C45',
  accentLight: '#FFC78C',
  carbs: '#F2D16B',
  protein: '#8FD3A4',
  fat: '#E58B8B',
  track: 'rgba(255,255,255,0.09)',
  hairline: 'rgba(255,255,255,0.07)',
};
export const RADIUS = 20;
export const ROUNDED = Platform.OS === 'ios' ? 'ui-rounded' : undefined;
/** A soft coloured glow. iOS draws it around the content's shape; other platforms skip it. */
export const glow = (color: string, opacity: number, radius: number) =>
  Platform.OS === 'ios' ? { shadowColor: color, shadowOpacity: opacity, shadowRadius: radius, shadowOffset: { width: 0, height: 0 } } : {};

export const kcalString = (n: number) => Math.round(n).toLocaleString('en-US');
export const fmtServings = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
export const withAlpha = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
};

export function Card({ children, padding = 18, style }: { children: React.ReactNode; padding?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, { padding }, style]}>{children}</View>;
}

/** The dark slate photo with tomatoes and basil that sits behind the main screens. */
export function Backdrop({ height = 420 }: { height?: number }) {
  const { width } = useScreen();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.canvas }]} pointerEvents="none">
      <Image source={require('../assets/backdrop.jpg')} style={{ width, height }} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(22,22,26,0)', 'rgba(22,22,26,0.4)', C.canvas]}
        locations={[0, 0.5, 1]}
        style={{ position: 'absolute', top: 0, left: 0, width, height }}
      />
    </View>
  );
}

/** Corner brackets around a camera, like the SF Symbol camera.viewfinder. */
export function ViewfinderIcon({ size = 24, color = C.accent, weight = 2 }: { size?: number; color?: string; weight?: number }) {
  const s = 24, l = 6.5, a = 2, b = 22;
  const d = `M${a},${a + l} V${a + 1.5} Q${a},${a} ${a + 1.5},${a} H${a + l} M${b - l},${a} H${b - 1.5} Q${b},${a} ${b},${a + 1.5} V${a + l} M${b},${b - l} V${b - 1.5} Q${b},${b} ${b - 1.5},${b} H${b - l} M${a + l},${b} H${a + 1.5} Q${a},${b} ${a},${b - 1.5} V${b - l}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${s} ${s}`} style={{ position: 'absolute' }}>
        <Path d={d} stroke={color} strokeWidth={weight} fill="none" strokeLinecap="round" />
      </Svg>
      <Ionicons name="camera" size={size * 0.46} color={color} />
    </View>
  );
}

export function BrandMark() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <ViewfinderIcon size={24} />
      <Text style={{ fontSize: 18, fontWeight: '600', color: C.text }}>NutriVision+</Text>
    </View>
  );
}

export function MacroBar({ label, grams, target, color }: { label: string; grams: number; target: number; color: string }) {
  const pct = Math.min(1, target > 0 ? grams / target : 0);
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Text style={{ fontSize: 15, color: withAlpha(C.text, 0.85) }} numberOfLines={1} adjustsFontSizeToFit>
        {label} <Text style={{ fontWeight: '700', color: C.text }}>{Math.round(grams)}g</Text>
      </Text>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden' }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${Math.max(4, pct * 100)}%` }} />
      </View>
    </View>
  );
}

export function MacroRow({ carbs, protein, fat, goalKcal }: { carbs: number; protein: number; fat: number; goalKcal: number }) {
  const div = <View style={{ width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.1)' }} />;
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <MacroBar label="Carbs" grams={carbs} target={(goalKcal * 0.5) / 4} color={C.carbs} />
      {div}
      <MacroBar label="Protein" grams={protein} target={(goalKcal * 0.2) / 4} color={C.protein} />
      {div}
      <MacroBar label="Fat" grams={fat} target={(goalKcal * 0.3) / 9} color={C.fat} />
    </View>
  );
}

export function PrimaryButton({ title, onPress, disabled, loading, style }: { title: string; onPress: () => void; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }], opacity: disabled ? 0.45 : 1 }, style]}>
      <View style={styles.primaryShadow}>
        <LinearGradient colors={[C.accent, C.accentDeep]} style={styles.primary}>
          {loading && <ActivityIndicator color="#fff" style={{ marginRight: 10 }} />}
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '600' }}>{title}</Text>
        </LinearGradient>
      </View>
    </Pressable>
  );
}

export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: C.hairline, marginLeft: inset }, style]} />;
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: C.surface,
    borderRadius: RADIUS,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  primaryShadow: {
    borderRadius: 29,
    shadowColor: C.accent,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  primary: {
    height: 58,
    borderRadius: 29,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
