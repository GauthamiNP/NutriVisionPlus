import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop, BrandMark, C, Card, Divider, ROUNDED, kcalString } from '../theme';
import { dayKey, keyToDate, useStore } from '../store';

export default function History() {
  const s = useStore();
  const insets = useSafeAreaInsets();
  const todayK = dayKey();
  const week = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = dayKey(d);
    const kcal = key === todayK ? s.today.kcal : s.summaries.find((x) => x.date === key)?.kcal ?? 0;
    return { key, label: d.toLocaleDateString('en-US', { weekday: 'short' }), kcal, isToday: key === todayK };
  });
  const logged = week.filter((d) => d.kcal > 0);
  const average = logged.length ? logged.reduce((a, d) => a + d.kcal, 0) / logged.length : 0;
  const pastDays = s.summaries.filter((d) => d.kcal > 0).sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <View style={{ flex: 1 }}>
      <Backdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 120, gap: 18 }}>
        <BrandMark />
        <Text style={{ fontSize: 34, fontWeight: '700', color: C.text }}>History</Text>
        <Card>
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 17, fontWeight: '600', color: C.text }}>Last 7 days</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: C.secondary }} />
                <Text style={{ fontSize: 13, color: C.secondary }}>Goal {kcalString(s.goalKcal)}</Text>
              </View>
            </View>
            <WeekChart week={week} goal={s.goalKcal} />
          </View>
        </Card>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stat title="Daily average" value={kcalString(average)} unit="kcal" icon="bar-chart" />
          <Stat title="Streak" value={String(s.streak)} unit={s.streak === 1 ? 'day' : 'days'} icon="flame" />
        </View>
        <Text style={{ fontSize: 20, fontWeight: '600', color: C.text, marginTop: 4 }}>Past days</Text>
        {pastDays.length === 0 ? (
          <Card>
            <Text style={{ fontSize: 15, color: C.secondary }}>Days you log will show up here.</Text>
          </Card>
        ) : (
          <Card padding={0}>
            {pastDays.map((d, i) => {
              const onGoal = d.kcal <= d.goalKcal;
              return (
                <View key={d.date}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 13, gap: 8 }}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={{ fontSize: 17, color: C.text }}>{keyToDate(d.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
                      <Text style={{ fontSize: 13, color: C.secondary }}>Goal {kcalString(d.goalKcal)} kcal</Text>
                    </View>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: C.text, fontVariant: ['tabular-nums'] }}>{kcalString(d.kcal)} kcal</Text>
                    <Ionicons name={onGoal ? 'checkmark-circle' : 'arrow-up-circle'} size={22} color={onGoal ? C.protein : C.fat} />
                  </View>
                  {i < pastDays.length - 1 && <Divider inset={18} />}
                </View>
              );
            })}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ title, value, unit, icon }: { title: string; value: string; unit: string; icon: any }) {
  return (
    <Card style={{ flex: 1 }}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name={icon} size={14} color={C.secondary} />
          <Text style={{ fontSize: 14, fontWeight: '500', color: C.secondary }}>{title}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <Text style={{ fontSize: 32, fontWeight: '800', fontFamily: ROUNDED, color: C.text }}>{value}</Text>
          <Text style={{ fontSize: 15, color: C.secondary }}>{unit}</Text>
        </View>
      </View>
    </Card>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

function WeekChart({ week, goal }: { week: { key: string; label: string; kcal: number; isToday: boolean }[]; goal: number }) {
  const [w, setW] = useState(0);
  const H = 200, left = 40, bottom = 22, top = 6;
  const max = Math.max(goal * 1.3, Math.max(...week.map((d) => d.kcal)) * 1.1);
  const step = niceStep(max);
  const ticks = [...Array(Math.floor(max / step) + 1)].map((_, i) => i * step);
  const plotH = H - bottom - top;
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const colW = (w - left) / 7;
  const barW = colW * 0.55;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 && (
        <Svg width={w} height={H}>
          {ticks.map((t) => (
            <React.Fragment key={t}>
              <Line x1={left} x2={w} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
              <SvgText x={left - 8} y={y(t) + 4} fill={C.secondary} fontSize={11} textAnchor="end">
                {t.toLocaleString('en-US')}
              </SvgText>
            </React.Fragment>
          ))}
          {week.map((d, i) => {
            const x = left + i * colW + (colW - barW) / 2;
            const h = Math.max(0, (d.kcal / max) * plotH);
            const opacity = d.isToday ? 1 : d.kcal > goal ? 0.9 : 0.5;
            return (
              <React.Fragment key={d.key}>
                {h > 0 && <Rect x={x} y={y(d.kcal)} width={barW} height={h} rx={6} fill={C.accent} fillOpacity={opacity} />}
                <SvgText x={x + barW / 2} y={H - 4} fill={C.secondary} fontSize={11} textAnchor="middle">
                  {d.label}
                </SvgText>
              </React.Fragment>
            );
          })}
          <Line x1={left} x2={w} y1={y(goal)} y2={y(goal)} stroke="rgba(245,241,234,0.6)" strokeWidth={1.5} strokeDasharray="5,4" />
        </Svg>
      )}
    </View>
  );
}
