import React, { useState } from 'react';
import { Pressable, Text, View, LayoutAnimation } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { glow, ViewfinderIcon, Backdrop, BrandMark, C, Card, PrimaryButton, RADIUS, ROUNDED, withAlpha } from '../theme';
import { GOALS, GoalType, useStore } from '../store';

export default function Onboarding() {
  const { saveProfile } = useStore();
  const insets = useSafeAreaInsets();
  const [, requestCamera] = useCameraPermissions();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<GoalType>('maintain');
  const [kcal, setKcal] = useState(2000);

  const finish = () => saveProfile({ name: '', goal, kcalGoal: kcal, units: 'metric' });
  const go = (s: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStep(s);
  };

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <View style={{ flex: 1, paddingHorizontal: 22, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <BrandMark />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[0, 1].map((i) => (
              <View key={i} style={{ height: 8, width: i === step ? 22 : 8, borderRadius: 4, backgroundColor: i <= step ? C.accent : C.track }} />
            ))}
          </View>
        </View>

        {step === 0 ? (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1, minHeight: 40 }} />
            <Text style={{ fontSize: 34, fontWeight: '700', color: C.text }}>What's your goal?</Text>
            <Text style={{ fontSize: 17, color: C.secondary, marginTop: 8 }}>We'll suggest a daily calorie target. You can change it anytime.</Text>
            <View style={{ gap: 12, marginTop: 24 }}>
              {GOALS.map((g) => {
                const on = goal === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setGoal(g.id);
                      setKcal(g.kcal);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 14,
                      padding: 16,
                      backgroundColor: C.surface,
                      borderRadius: RADIUS,
                      borderWidth: on ? 1.5 : 1,
                      borderColor: on ? C.accent : 'rgba(255,255,255,0.05)',
                    }}
                  >
                    <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(on ? C.accent : C.secondary, 0.14) }}>
                      <Ionicons name={g.icon as any} size={21} color={on ? C.accent : C.secondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: '600', color: C.text }}>{g.title}</Text>
                      <Text style={{ fontSize: 14, color: C.secondary }}>{g.subtitle}</Text>
                    </View>
                    <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.accent : withAlpha(C.secondary, 0.5)} />
                  </Pressable>
                );
              })}
            </View>
            <Card style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, color: C.secondary }}>Daily goal</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                    <Text style={{ fontSize: 36, fontWeight: '800', fontFamily: ROUNDED, color: C.text }}>{kcal.toLocaleString('en-US')}</Text>
                    <Text style={{ fontSize: 16, color: C.secondary }}>kcal</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <RoundButton icon="remove" onPress={() => setKcal((k) => Math.max(1000, k - 50))} />
                  <RoundButton icon="add" onPress={() => setKcal((k) => Math.min(5000, k + 50))} />
                </View>
              </View>
            </Card>
            <View style={{ flex: 1, minHeight: 20 }} />
            <PrimaryButton title="Continue" onPress={() => go(1)} />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }} />
            <View style={{ alignItems: 'center', justifyContent: 'center', height: 200, ...glow(C.accent, 0.4, 30) }}>
              <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: withAlpha(C.accent, 0.4) }} />
              <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: withAlpha(C.accent, 0.12) }} />
              <ViewfinderIcon size={68} weight={1.6} />
            </View>
            <Text style={{ fontSize: 34, fontWeight: '700', color: C.text, marginTop: 36 }}>Point, snap, done</Text>
            <Text style={{ fontSize: 17, color: C.secondary, marginTop: 8 }}>
              NutriVision+ uses your camera to recognise the dish on your plate. Photos stay on your phone.
            </Text>
            <View style={{ flex: 1 }} />
            <PrimaryButton
              title="Allow camera"
              onPress={async () => {
                await requestCamera();
                finish();
              }}
            />
            <Pressable onPress={finish} style={{ paddingTop: 14, alignItems: 'center' }}>
              <Text style={{ fontSize: 17, fontWeight: '600', color: C.secondary }}>Not now</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

export function RoundButton({ icon, onPress }: { icon: any; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.surfaceHigh, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name={icon} size={20} color={C.text} />
    </Pressable>
  );
}
