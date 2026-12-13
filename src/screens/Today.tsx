import React, { useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Animated, Easing, Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { glow, ViewfinderIcon, Backdrop, BrandMark, C, Card, Divider, MacroRow, PrimaryButton, ROUNDED, fmtServings, kcalString, withAlpha } from '../theme';
import { MealLog, SLOTS, food, slotTitle, useStore } from '../store';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function CalorieRing({ eaten, goal, size = 270 }: { eaten: number; goal: number; size?: number }) {
  const stroke = 22;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const progress = Math.min(1, goal > 0 ? eaten / goal : 0);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: progress, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress]);
  const offset = anim.interpolate({ inputRange: [0, 1], outputRange: [circ, 0] });
  const under = eaten <= goal;

  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.track} strokeWidth={stroke} fill="none" />
      </Svg>
      <View style={{ position: 'absolute', ...glow(C.accent, 0.55, 14) }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <Defs>
            <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={C.accentDeep} />
              <Stop offset="0.5" stopColor={C.accent} />
              <Stop offset="1" stopColor={C.accentLight} />
            </SvgGradient>
          </Defs>
          {eaten > 0 && (
            <AnimatedCircle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke="url(#ring)"
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circ} ${circ}`}
              strokeDashoffset={offset as any}
            />
          )}
        </Svg>
      </View>
      <View style={{ alignItems: 'center', padding: 30 }}>
        <Text style={{ fontSize: 56, fontWeight: '800', fontFamily: ROUNDED, color: C.text }} numberOfLines={1} adjustsFontSizeToFit>
          {kcalString(eaten)}
        </Text>
        <Text style={{ fontSize: 17, color: C.secondary }}>of {kcalString(goal)} kcal</Text>
        <Text style={{ fontSize: 14, fontWeight: '600', color: under ? C.accent : C.fat, marginTop: 6 }}>
          {under ? `${kcalString(goal - eaten)} left` : `${kcalString(eaten - goal)} over`}
        </Text>
      </View>
    </View>
  );
}

export default function Today({ onScan }: { onScan: () => void }) {
  const s = useStore();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 120, gap: 18 }}>
        <BrandMark />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 34, fontWeight: '700', color: C.text }}>Today</Text>
          {s.streak > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: withAlpha(C.accent, 0.14), marginBottom: 4 }}>
              <Ionicons name="flame" size={14} color={C.accent} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: C.accent }}>{s.streak}-day streak</Text>
            </View>
          )}
        </View>
        <View style={{ paddingVertical: 8 }}>
          <CalorieRing eaten={s.today.kcal} goal={s.goalKcal} />
        </View>
        <Card>
          <MacroRow carbs={s.today.carbs} protein={s.today.protein} fat={s.today.fat} goalKcal={s.goalKcal} />
        </Card>
        {s.todayLogs.length === 0 ? (
          <Card>
            <View style={{ alignItems: 'center', gap: 14, paddingVertical: 8 }}>
              <ViewfinderIcon size={40} />
              <Text style={{ fontSize: 19, fontWeight: '600', color: C.text }}>Nothing logged yet</Text>
              <Text style={{ fontSize: 15, color: C.secondary, textAlign: 'center' }}>Snap your next meal and NutriVision+ will name the dish and its calories.</Text>
              <PrimaryButton title="Scan a meal" onPress={onScan} style={{ alignSelf: 'stretch', marginTop: 4 }} />
            </View>
          </Card>
        ) : (
          SLOTS.map((slot) => {
            const logs = s.todayLogs.filter((l) => l.slot === slot);
            if (!logs.length) return null;
            return (
              <View key={slot} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 20, fontWeight: '600', color: C.text }}>{slotTitle(slot)}</Text>
                  <Text style={{ fontSize: 15, fontWeight: '500', color: C.secondary, fontVariant: ['tabular-nums'] }}>{kcalString(logs.reduce((a, l) => a + l.kcal, 0))} kcal</Text>
                </View>
                <Card padding={0}>
                  {logs.map((log, i) => (
                    <View key={log.id}>
                      <MealRow log={log} onDelete={() => s.deleteLog(log.id)} />
                      {i < logs.length - 1 && <Divider inset={82} />}
                    </View>
                  ))}
                </Card>
              </View>
            );
          })
        )}
        <Text style={{ fontSize: 13, color: C.secondary, textAlign: 'center', marginTop: 4 }}>Calories are estimates for standard servings.</Text>
      </ScrollView>
    </View>
  );
}

function MealRow({ log, onDelete }: { log: MealLog; onDelete: () => void }) {
  const f = food(log.foodId);
  const ask = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: f?.name, options: ['Delete', 'Cancel'], destructiveButtonIndex: 0, cancelButtonIndex: 1, userInterfaceStyle: 'dark' },
        (i) => i === 0 && onDelete(),
      );
    } else {
      Alert.alert(f?.name ?? 'Meal', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDelete }]);
    }
  };
  return (
    <Pressable onLongPress={ask} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.surfaceHigh, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {log.photo ? <Image source={{ uri: log.photo }} style={{ width: 52, height: 52 }} /> : <Ionicons name="restaurant" size={20} color={withAlpha(C.accent, 0.8)} />}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: 17, fontWeight: '500', color: C.text }}>{f?.name ?? 'Meal'}</Text>
        <Text style={{ fontSize: 14, color: C.secondary }}>{log.servings === 1 ? '1 serving' : `${fmtServings(log.servings)} servings`}</Text>
      </View>
      <Text style={{ fontSize: 16, fontWeight: '600', color: C.text, fontVariant: ['tabular-nums'] }}>{kcalString(log.kcal)} kcal</Text>
    </Pressable>
  );
}
