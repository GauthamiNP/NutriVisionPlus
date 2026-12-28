import React, { useEffect, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, ROUNDED, withAlpha } from '../theme';
import { GOALS, GoalType, Units, useStore } from '../store';
import { confirmDestructive, isWeb } from '../web';

const CELL = '#232328';
const SEP = 'rgba(84,84,88,0.5)';

export default function Profile() {
  const s = useStore();
  const insets = useSafeAreaInsets();
  const p = s.profile!;
  const [goal, setGoal] = useState<GoalType>(p.goal);
  const [kcal, setKcal] = useState(p.kcalGoal);
  const [units, setUnits] = useState<Units>(p.units);
  const [name, setName] = useState(p.name);
  const [key, setKey] = useState(s.apiKey);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setGoal(p.goal);
    setKcal(p.kcalGoal);
    setUnits(p.units);
    setName(p.name);
  }, [p]);

  const dirty = goal !== p.goal || kcal !== p.kcalGoal || units !== p.units || name.trim() !== p.name;
  const keyDirty = key.trim() !== s.apiKey;
  const initials = (name.trim() || 'NutriVision').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

  const save = async () => {
    setSaving(true);
    await s.saveProfile({ name: name.trim(), goal, kcalGoal: kcal, units });
    setSaving(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const erase = () =>
    confirmDestructive('Erase all data?', "This removes your goal, meals and photos from this phone. It can't be undone.", 'Erase everything', () => s.resetAll());

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.canvas }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 17, fontWeight: '600', color: C.text, textAlign: 'center', marginTop: 6, marginBottom: 20 }}>Profile</Text>

      <Group>
        <View style={[styles.row, { paddingVertical: 12, gap: 14 }]}>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: withAlpha(C.accent, 0.18), alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '700', fontFamily: ROUNDED, color: C.accent }}>{initials}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={C.secondary} style={{ fontSize: 18, fontWeight: '600', color: C.text, padding: 0 }} />
            <Text style={{ fontSize: 14, color: C.secondary }}>{isWeb ? 'Your data stays in this browser' : 'Your data stays on this iPhone'}</Text>
          </View>
        </View>
      </Group>

      <Group title="Goal">
        <View style={[styles.row, { paddingVertical: 8 }]}>
          <Segmented options={GOALS.map((g) => ({ id: g.id, title: g.title }))} value={goal} onChange={(g) => {
            const old = GOALS.find((x) => x.id === goal)!;
            if (kcal === old.kcal) setKcal(GOALS.find((x) => x.id === g)!.kcal);
            setGoal(g as GoalType);
          }} />
        </View>
        <Sep />
        <View style={styles.row}>
          <Text style={styles.label}>Daily calories</Text>
          <Text style={{ fontSize: 17, color: C.secondary, fontVariant: ['tabular-nums'], marginRight: 10 }}>{kcal.toLocaleString('en-US')} kcal</Text>
          <Stepper onMinus={() => setKcal((k) => Math.max(1000, k - 50))} onPlus={() => setKcal((k) => Math.min(5000, k + 50))} />
        </View>
        <Sep />
        <Pressable
          style={styles.row}
          onPress={() => {
            // The action sheet is iPhone-only; elsewhere a tap switches between the two units.
            if (Platform.OS !== 'ios') return setUnits(units === 'metric' ? 'imperial' : 'metric');
            ActionSheetIOS.showActionSheetWithOptions(
              { options: ['Metric (g)', 'Imperial (oz)', 'Cancel'], cancelButtonIndex: 2, userInterfaceStyle: 'dark', tintColor: C.accent },
              (i) => i < 2 && setUnits(i === 0 ? 'metric' : 'imperial'),
            );
          }}
        >
          <Text style={styles.label}>Units</Text>
          <Text style={{ fontSize: 17, color: C.accent }}>{units === 'metric' ? 'Metric (g)' : 'Imperial (oz)'}</Text>
          <Ionicons name="chevron-expand" size={15} color={C.accent} style={{ marginLeft: 4 }} />
        </Pressable>
        {dirty && (
          <>
            <Sep />
            <Pressable onPress={save} style={styles.row}>
              <Text style={{ flex: 1, fontSize: 17, fontWeight: '600', color: C.accent }}>Save changes</Text>
              {saving && <ActivityIndicator />}
            </Pressable>
          </>
        )}
      </Group>

      <Group title="Photo recognition" footer={s.apiKey ? 'Key saved. Photos are matched to the 101 dishes by Google Gemini.' : 'To identify dishes from photos, paste a free Google Gemini key. Without one, you can still search dishes by name.'}>
        <View style={styles.row}>
          <Ionicons name="key" size={18} color={C.accent} style={{ marginRight: 12 }} />
          <TextInput
            value={key}
            onChangeText={setKey}
            placeholder="Paste your Gemini key"
            placeholderTextColor={C.secondary}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            style={{ flex: 1, fontSize: 17, color: C.text, padding: 0 }}
          />
        </View>
        {keyDirty && (
          <>
            <Sep />
            <Pressable onPress={() => { s.setApiKey(key); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }} style={styles.row}>
              <Text style={{ fontSize: 17, fontWeight: '600', color: C.accent }}>Save key</Text>
            </Pressable>
          </>
        )}
        <Sep />
        <Pressable onPress={() => Linking.openURL('https://aistudio.google.com/apikey')} style={styles.row}>
          <Text style={{ flex: 1, fontSize: 17, color: C.text }}>Get a free key</Text>
          <Ionicons name="open-outline" size={17} color={C.secondary} />
        </Pressable>
      </Group>

      <Group title="How estimates work">
        <View style={{ padding: 16, gap: 10 }}>
          <Note icon="camera-outline" text="Each photo is matched to one of 101 common dishes. You always see the top three guesses and pick the right one." />
          <Note icon="scale-outline" text="Calories and macros are for one standard serving of that dish, based on USDA reference values. Use the servings stepper for bigger or smaller portions." />
          <Note icon="sync" text="When you correct a guess, it is noted with the meal to help improve recognition." />
        </View>
      </Group>

      <Group footer="Erasing removes your goal, meals and photos from this phone.">
        <Pressable onPress={erase} style={styles.row}>
          <Text style={{ fontSize: 17, color: '#FF453A' }}>Erase all data</Text>
        </Pressable>
      </Group>
    </ScrollView>
  );
}

function Group({ title, footer, children }: { title?: string; footer?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 28 }}>
      {title && <Text style={{ fontSize: 17, fontWeight: '500', color: C.secondary, marginLeft: 16, marginBottom: 10 }}>{title}</Text>}
      <View style={{ backgroundColor: CELL, borderRadius: 24, overflow: 'hidden' }}>{children}</View>
      {footer && <Text style={{ fontSize: 13, color: C.secondary, marginHorizontal: 16, marginTop: 7 }}>{footer}</Text>}
    </View>
  );
}
const Sep = () => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: SEP, marginLeft: 16 }} />;

function Note({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Ionicons name={icon} size={18} color={C.accent} style={{ width: 22, marginTop: 1 }} />
      <Text style={{ flex: 1, fontSize: 15, color: C.secondary }}>{text}</Text>
    </View>
  );
}

function Segmented({ options, value, onChange }: { options: { id: string; title: string }[]; value: string; onChange: (id: string) => void }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(118,118,128,0.24)', borderRadius: 9, padding: 2 }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => { Haptics.selectionAsync(); onChange(o.id); }} style={{ flex: 1, paddingVertical: 6, borderRadius: 7, alignItems: 'center', backgroundColor: on ? '#636366' : 'transparent' }}>
            <Text style={{ fontSize: 13, fontWeight: on ? '600' : '500', color: C.text }}>{o.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stepper({ onMinus, onPlus }: { onMinus: () => void; onPlus: () => void }) {
  const btn = (icon: any, fn: () => void) => (
    <Pressable onPress={() => { Haptics.selectionAsync(); fn(); }} style={{ width: 46, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color={C.text} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(118,118,128,0.24)', borderRadius: 8 }}>
      {btn('remove', onMinus)}
      <View style={{ width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.15)' }} />
      {btn('add', onPlus)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 44, paddingVertical: 11 },
  label: { flex: 1, fontSize: 17, color: C.text },
});
