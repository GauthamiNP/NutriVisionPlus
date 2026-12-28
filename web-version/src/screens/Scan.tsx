import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { glow, C, Card, Divider, MacroRow, PrimaryButton, RADIUS, ROUNDED, fmtServings, kcalString, withAlpha } from '../theme';
import { MealSlot, SLOTS, food, slotForNow, slotTitle, useStore } from '../store';
import { Food } from '../foods';
import { Prediction, preparePhoto, recognize } from '../recognizer';
import { isWeb, useScreen } from '../web';
import FoodSearch from './FoodSearch';

const THRESHOLD = 0.6; // below this, nothing is preselected

type Stage =
  | { kind: 'camera' }
  | { kind: 'analyzing'; uri: string }
  | { kind: 'result'; uri: string | null; thumb?: string; predictions: Prediction[]; fromScan: boolean }
  | { kind: 'failed'; uri: string; width: number; height: number; message: string };

export default function Scan({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [stage, setStage] = useState<Stage>({ kind: 'camera' });
  const [showSearch, setShowSearch] = useState(false);
  useEffect(() => {
    if (visible) setStage({ kind: 'camera' });
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.canvas }}>
        <Flow stage={stage} setStage={setStage} onClose={onClose} openSearch={() => setShowSearch(true)} />
        <FoodSearch
          visible={showSearch}
          title="Search dishes"
          onClose={() => setShowSearch(false)}
          onPick={(f) => {
            setShowSearch(false);
            setStage({ kind: 'result', uri: null, predictions: [{ foodId: f.id, prob: 1 }], fromScan: false });
          }}
        />
      </View>
    </Modal>
  );
}

function Flow({ stage, setStage, onClose, openSearch }: { stage: Stage; setStage: (s: Stage) => void; onClose: () => void; openSearch: () => void }) {
  const { apiKey } = useStore();

  const analyze = async (uri: string, width: number, height: number) => {
    setStage({ kind: 'analyzing', uri });
    try {
      const prepared = await preparePhoto(uri, width, height);
      const predictions = await recognize(prepared.recognitionBase64, apiKey);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setStage({ kind: 'result', uri, thumb: prepared.thumb, predictions, fromScan: true });
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setStage({ kind: 'failed', uri, width, height, message: e?.message ?? 'Something went wrong.' });
    }
  };

  switch (stage.kind) {
    case 'camera':
      return <CameraStage onClose={onClose} onSearch={openSearch} onPhoto={analyze} />;
    case 'analyzing':
      return <Analyzing uri={stage.uri} onClose={onClose} />;
    case 'result':
      return <ScanResult key={stage.uri ?? stage.predictions[0]?.foodId} {...stage} onDone={onClose} />;
    case 'failed':
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 20 }}>
          <Image source={{ uri: stage.uri }} style={{ width: 180, height: 180, borderRadius: RADIUS }} />
          <Text style={{ fontSize: 17, color: C.text, textAlign: 'center' }}>{stage.message}</Text>
          <PrimaryButton title="Try again" onPress={() => analyze(stage.uri, stage.width, stage.height)} style={{ alignSelf: 'stretch' }} />
          <View style={{ flexDirection: 'row', gap: 24 }}>
            <Pressable onPress={() => setStage({ kind: 'camera' })}>
              <Text style={styles.link}>Retake</Text>
            </Pressable>
            <Pressable onPress={openSearch}>
              <Text style={styles.link}>Search by name</Text>
            </Pressable>
          </View>
          <Pressable onPress={onClose} style={{ position: 'absolute', top: 60, left: 20 }}>
            <CircleIcon name="close" />
          </Pressable>
        </View>
      );
  }
}

function CircleIcon({ name }: { name: any }) {
  return (
    <BlurView intensity={40} tint="systemUltraThinMaterialDark" style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={20} color={C.text} />
    </BlurView>
  );
}

function Brackets({ padding = 48 }: { padding?: number }) {
  const { width, height } = useScreen();
  const w = width - padding * 2, h = height - padding * 2;
  const side = Math.min(w, h * 0.6), len = 36;
  const x0 = padding + (w - side) / 2, y0 = padding + (h - side) / 2.4, x1 = x0 + side, y1 = y0 + side;
  const d = `M${x0},${y0 + len} L${x0},${y0} L${x0 + len},${y0} M${x1 - len},${y0} L${x1},${y0} L${x1},${y0 + len} M${x1},${y1 - len} L${x1},${y1} L${x1 - len},${y1} M${x0 + len},${y1} L${x0},${y1} L${x0},${y1 - len}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, glow(C.accent, 0.6, 8)]}>
      <Svg width={width} height={height}>
        <Path d={d} stroke={C.accent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

function CameraStage({ onClose, onSearch, onPhoto }: { onClose: () => void; onSearch: () => void; onPhoto: (uri: string, w: number, h: number) => void }) {
  const [perm, requestPerm] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const cam = useRef<CameraView>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (perm && !perm.granted && perm.canAskAgain) requestPerm();
  }, [perm?.status]);

  const shoot = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    const p = await cam.current?.takePictureAsync({ quality: 0.8 });
    if (p) onPhoto(p.uri, p.width, p.height);
  };
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (!r.canceled && r.assets[0]) onPhoto(r.assets[0].uri, r.assets[0].width, r.assets[0].height);
  };

  const running = !!perm?.granted;
  return (
    <View style={{ flex: 1 }}>
      {running ? (
        <>
          <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)} />
          <Brackets />
        </>
      ) : perm ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
          <Ionicons name="camera" size={42} color={C.accent} />
          <Text style={{ fontSize: 22, fontWeight: '700', color: C.text }}>Camera access is off</Text>
          <Text style={{ fontSize: 16, color: C.secondary, textAlign: 'center' }}>{isWeb ? 'Allow the camera for this site in your browser, or pick a photo from your library.' : 'Allow camera access in Settings to snap your meals, or pick a photo from your library.'}</Text>
          <Pressable onPress={() => (isWeb ? requestPerm() : Linking.openSettings())}>
            <Text style={[styles.link, { marginTop: 4 }]}>{isWeb ? 'Allow camera' : 'Open Settings'}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={C.accent} />
        </View>
      )}

      <View style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 }}>
          <Pressable onPress={onClose}>
            <CircleIcon name="close" />
          </Pressable>
          <Pressable onPress={onSearch}>
            <BlurView intensity={40} tint="systemUltraThinMaterialDark" style={{ height: 40, borderRadius: 20, overflow: 'hidden', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="search" size={16} color={C.text} />
              <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>Search</Text>
            </BlurView>
          </Pressable>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ alignItems: 'center', opacity: running ? 1 : 0 }}>
          <BlurView intensity={40} tint="systemUltraThinMaterialDark" style={{ borderRadius: 999, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '500', color: withAlpha(C.text, 0.85) }}>One dish, centered in the frame</Text>
          </BlurView>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 32, paddingTop: 20 }}>
          <Pressable onPress={pick}>
            <BlurView intensity={40} tint="systemUltraThinMaterialDark" style={{ width: 54, height: 54, borderRadius: 27, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="images" size={22} color={C.text} />
            </BlurView>
          </Pressable>
          <Pressable onPress={shoot} disabled={!running || !ready} style={({ pressed }) => ({ opacity: running && ready ? 1 : 0.4, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
            <View style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.accent }} />
            </View>
          </Pressable>
          <View style={{ width: 54, height: 54 }} />
        </View>
      </View>
    </View>
  );
}

function Analyzing({ uri, onClose }: { uri: string; onClose: () => void }) {
  const { height } = useScreen();
  const insets = useSafeAreaInsets();
  const sweep = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(sweep, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={{ flex: 1 }}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} blurRadius={2} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
      <Brackets />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height: 90, transform: [{ translateY: sweep.interpolate({ inputRange: [0, 1], outputRange: [height * 0.1, height * 0.75] }) }] }}>
        <LinearGradient colors={['transparent', withAlpha(C.accent, 0.55), 'transparent']} style={{ flex: 1 }} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: 20 }]} pointerEvents="box-none">
        <Pressable onPress={onClose} style={{ alignSelf: 'flex-start' }}>
          <CircleIcon name="close" />
        </Pressable>
        <View style={{ flex: 1 }} />
        <View style={{ alignItems: 'center' }}>
          <BlurView intensity={40} tint="systemUltraThinMaterialDark" style={{ borderRadius: 999, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 12 }}>
            <ActivityIndicator color={C.text} />
            <Text style={{ fontSize: 17, fontWeight: '600', color: C.text }}>Identifying your dish…</Text>
          </BlurView>
        </View>
      </View>
    </View>
  );
}

function ScanResult({ uri, thumb, predictions, fromScan, onDone }: { uri: string | null; thumb?: string; predictions: Prediction[]; fromScan: boolean; onDone: () => void }) {
  const s = useStore();
  const insets = useSafeAreaInsets();
  const top = predictions[0];
  const [selectedId, setSelectedId] = useState<number | null>(top && (top.prob >= THRESHOLD || !fromScan) ? top.foodId : null);
  const [searched, setSearched] = useState<Food | null>(null);
  const [servings, setServings] = useState(1);
  const [slot, setSlot] = useState<MealSlot>(slotForNow());
  const [showSearch, setShowSearch] = useState(false);
  const [saving, setSaving] = useState(false);
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(grow, { toValue: 1, duration: 800, delay: 100, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, []);

  const selected = selectedId != null ? food(selectedId) : undefined;
  const weight = (f: Food) => {
    const g = f.grams * servings;
    return s.profile?.units === 'imperial' ? `${(g / 28.35).toFixed(1)} oz` : `${Math.round(g)} g`;
  };

  const add = async () => {
    if (!selected) return;
    setSaving(true);
    await s.logMeal(selected, servings, slot, thumb, fromScan ? selected.id !== top?.foodId : undefined);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone();
  };

  const row = (f: Food, prob: number | null) => {
    const on = selectedId === f.id;
    return (
      <Pressable
        key={f.id}
        onPress={() => {
          Haptics.selectionAsync();
          setSelectedId(f.id);
        }}
        style={{ paddingHorizontal: 20, paddingVertical: 14, gap: 10, backgroundColor: on ? withAlpha(C.accent, 0.06) : 'transparent' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? C.accent : withAlpha(C.secondary, 0.6)} />
          <Text style={{ flex: 1, fontSize: 17, fontWeight: on ? '600' : '400', color: C.text }}>{f.name}</Text>
          <Text style={{ fontSize: 16, fontWeight: '500', color: on ? C.text : C.secondary, fontVariant: ['tabular-nums'] }}>{prob != null ? `${Math.round(prob * 100)}%` : 'Searched'}</Text>
        </View>
        {prob != null && (
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden' }}>
            <Animated.View style={{ height: 8, borderRadius: 4, backgroundColor: on ? C.accent : withAlpha(C.accent, 0.45), width: grow.interpolate({ inputRange: [0, 1], outputRange: ['2%', `${Math.max(2, prob * 100)}%`] }) }} />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ height: uri ? 340 : 220 }}>
          {uri ? (
            <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }]}>
              <Ionicons name="restaurant" size={44} color={withAlpha(C.accent, 0.7)} />
            </View>
          )}
          <LinearGradient colors={['rgba(0,0,0,0.5)', 'transparent', 'transparent', C.canvas]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', top: insets.top + 8, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onDone}>
              <CircleIcon name="close" />
            </Pressable>
            <Text style={{ fontSize: 19, fontWeight: '600', color: C.text }} numberOfLines={1}>
              {selected?.name ?? 'Pick your dish'}
            </Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 16, marginTop: 16 }}>
          {fromScan && (
            <Card padding={0}>
              {(top?.prob ?? 0) < THRESHOLD && <Text style={{ fontSize: 14, fontWeight: '600', color: C.accent, paddingHorizontal: 20, paddingTop: 16 }}>Not sure. Which one is it?</Text>}
              {predictions.map((p, i) => {
                const f = food(p.foodId);
                return f ? (
                  <View key={p.foodId}>
                    {row(f, p.prob)}
                    {i < predictions.length - 1 && <Divider style={{ marginHorizontal: 20 }} />}
                  </View>
                ) : null;
              })}
              {searched && !predictions.some((p) => p.foodId === searched.id) && (
                <>
                  <Divider style={{ marginHorizontal: 20 }} />
                  {row(searched, null)}
                </>
              )}
              <Divider />
              <Pressable onPress={() => setShowSearch(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 16 }}>
                <Ionicons name="search" size={17} color={C.secondary} />
                <Text style={{ flex: 1, fontSize: 16, fontWeight: '500', color: C.secondary }}>Not these? Search 101 dishes</Text>
                <Ionicons name="chevron-forward" size={15} color={C.secondary} />
              </Pressable>
            </Card>
          )}

          <Card>
            <View style={{ gap: 16 }}>
              {selected ? (
                <>
                  <Text style={{ fontSize: 44, fontWeight: '700', fontFamily: ROUNDED, color: C.text }}>{kcalString(selected.kcal * servings)} kcal</Text>
                  <Text style={{ fontSize: 14, color: C.secondary, marginTop: -8 }}>
                    {fmtServings(servings)} × {selected.serving} · {weight(selected)}
                  </Text>
                  <MacroRow carbs={selected.carbs * servings} protein={selected.protein * servings} fat={selected.fat * servings} goalKcal={s.goalKcal} />
                </>
              ) : (
                <Text style={{ fontSize: 17, color: C.secondary }}>Tap the right dish above to see its calories.</Text>
              )}
              <Divider />
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 17, color: C.text }}>Servings</Text>
                <ServingsStepper value={servings} onChange={setServings} />
              </View>
            </View>
          </Card>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {SLOTS.map((x) => {
              const on = x === slot;
              return (
                <Pressable
                  key={x}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSlot(x);
                  }}
                  style={{ flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? withAlpha(C.accent, 0.18) : C.surface, borderWidth: 1.5, borderColor: on ? C.accent : 'transparent' }}
                >
                  <Text style={{ fontSize: 15, fontWeight: '600', color: on ? C.accent : C.secondary }}>{slotTitle(x)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ fontSize: 13, color: C.secondary, textAlign: 'center' }}>Calories are estimates for one standard serving.</Text>
        </View>
      </ScrollView>

      <LinearGradient colors={[withAlpha(C.canvas, 0), C.canvas]} locations={[0, 0.5]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 8 }}>
        <PrimaryButton title={`Add to ${slotTitle(slot)}`} onPress={add} disabled={!selected} loading={saving} />
      </LinearGradient>

      <FoodSearch
        visible={showSearch}
        title="Find the right dish"
        onClose={() => setShowSearch(false)}
        onPick={(f) => {
          setShowSearch(false);
          setSearched(f);
          setSelectedId(f.id);
        }}
      />
    </View>
  );
}

function ServingsStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const btn = (icon: any, enabled: boolean, next: number) => (
    <Pressable
      disabled={!enabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onChange(next);
      }}
      style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name={icon} size={18} color={enabled ? C.text : withAlpha(C.secondary, 0.4)} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 46, borderRadius: 23, backgroundColor: C.surfaceHigh }}>
      {btn('remove', value > 0.5, Math.max(0.5, value - 0.5))}
      <View style={{ width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.15)' }} />
      <Text style={{ width: 58, textAlign: 'center', fontSize: 17, fontWeight: '600', color: C.text, fontVariant: ['tabular-nums'] }}>{fmtServings(value)}x</Text>
      <View style={{ width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.15)' }} />
      {btn('add', value < 3, Math.min(3, value + 0.5))}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { fontSize: 16, fontWeight: '600', color: C.accent },
});
