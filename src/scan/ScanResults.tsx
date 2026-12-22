import { useEffect, useState } from 'react';
import { AccessibilityInfo, Alert, Image, Linking, Pressable, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useQuery } from '@tanstack/react-query';
import { Heart, Plus, ScanLine, Sparkles, Trash2, RotateCcw, Volume2 } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useAnimatedProps,
  useSharedValue,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { goals, type BodyPreview, type Goal, type Nutrition } from '@scanbite/contracts';
import { api, invalidate, localDay, type SavedScan, type Swaps } from '../api';
import {
  bodyGraphAmount,
  bodyAnimationDuration,
  bodyFoodFacts,
  bodyMeterScale,
  bodyOverviewValues,
  type BodyGraphView,
} from './bodyGraph';
import { organParts, organPartForBodyArea, type OrganPartId } from './organMap';
import { bodyGraphCopy as copy } from '../locales/en';
import {
  Action,
  Card,
  CircleButton,
  Copy,
  Field,
  Notice,
  Pill,
  Row,
  Screen,
  Title,
  forest,
  lavender,
  lime,
  useAction,
  usePalette,
} from '../ui';

const labels: Record<string, string> = {
  energy: 'Calories',
  protein: 'Protein',
  carbs: 'Carbohydrates',
  fat: 'Total fat',
  saturatedFat: 'Saturated fat',
  sugar: 'Sugar',
  addedSugar: 'Added sugar',
  fiber: 'Fibre',
  sodium: 'Sodium',
  vitaminC: 'Vitamin C',
  vitaminD: 'Vitamin D',
  fvn: 'Fruit, veg & nuts',
  servingWeight: 'Serving size',
  servingVolume: 'Serving volume',
  packageVolume: 'Package volume',
  packageWeight: 'Package size',
};
function label(key: string) {
  return labels[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}
function value(n: number | null | undefined, unit = '') {
  return n == null ? '—' : Number(n.toFixed(2)) + ' ' + unit;
}
export function serving(scan: SavedScan) {
  const n = scan.analysis.nutrition.find((v) => v.key === 'energy' && v.basis === 'serving');
  const kcal = n?.value ?? scan.servingKcal;
  const weight = scan.analysis.nutrition.find(
    (v) => v.key === 'servingWeight' && v.basis === 'serving',
  )?.value;
  if (scan.source === 'photo' && kcal != null)
    return `About ${value(kcal, 'kcal')} for pictured portion${weight ? ` (~${value(weight, 'g')})` : ''}`;
  return kcal != null ? value(kcal, 'kcal') + ' per serving' : 'Serving kcal unknown';
}
const Ring = Animated.createAnimatedComponent(Circle);
const BodyHighlight = Animated.createAnimatedComponent(Circle);
function Score({ score }: { score: number }) {
  const n = useSharedValue(0);
  useEffect(() => {
    n.value = withTiming(score, { duration: 880 });
  }, [n, score]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: Math.PI * 76 * (1 - n.value / 100) }));
  return (
    <View style={{ width: 92, height: 92, justifyContent: 'center', alignItems: 'center' }}>
      <Svg
        width={92}
        height={92}
        viewBox="0 0 92 92"
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle cx={46} cy={46} r={38} stroke="#BDCCBA" strokeWidth={8} fill="none" />
        <Ring
          cx={46}
          cy={46}
          r={38}
          stroke="#57902F"
          strokeWidth={8}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={Math.PI * 76}
          animatedProps={props}
        />
      </Svg>
      <Title size={23}>{score}</Title>
      <Copy size={12} muted>
        / 100
      </Copy>
    </View>
  );
}

function BodyMarker({
  x,
  y,
  name,
  labelY,
  labelSide,
  active,
  onPress,
}: {
  x: number;
  y: number;
  name: string;
  labelSide: 'left' | 'right';
  labelY: number;
  active: boolean;
  onPress: () => void;
}) {
  const reduce = useReducedMotion();
  const radius = useSharedValue(7.5);
  useEffect(() => {
    radius.value = withTiming(active ? 12 : 7.5, {
      duration: bodyAnimationDuration(reduce),
    });
  }, [active, radius, reduce]);
  const props = useAnimatedProps(() => ({ r: radius.value }));
  return (
    <G
      accessible
      accessibilityRole="button"
      accessibilityLabel={copy.showPart(name)}
      accessibilityState={{ selected: active }}
      onPress={onPress}
    >
      <Circle cx={x} cy={y} r={28} fill="transparent" />
      <BodyHighlight
        cx={x}
        cy={y}
        animatedProps={props}
        fill={active ? forest : '#FFFFFF'}
        stroke={active ? '#FFFFFF' : '#456B60'}
        strokeWidth={2.5}
      />
      <Circle cx={x} cy={y} r={active ? 4 : 2.5} fill={active ? '#FFFFFF' : '#456B60'} />
      <SvgText
        x={labelSide === 'left' ? 4 : 396}
        y={labelY + 3}
        textAnchor={labelSide === 'left' ? 'start' : 'end'}
        fontSize={9}
        fontWeight={active ? '700' : '500'}
        fill={active ? forest : '#24362F'}
      >
        {name}
      </SvgText>
    </G>
  );
}

function BodyMeter({
  today,
  next,
  showNext,
  replay,
  color = '#168152',
}: {
  today: number | null;
  next: number | null;
  showNext: boolean;
  replay: number;
  color?: string;
}) {
  const reduce = useReducedMotion();
  const scale = bodyMeterScale(today, next, showNext);
  const initial = scale?.initial ?? 0;
  const target = scale?.target ?? 0;
  const width = useSharedValue(initial);
  useEffect(() => {
    if (reduce) width.value = target;
    else {
      width.value = initial;
      width.value = withTiming(target, { duration: bodyAnimationDuration(false) });
    }
  }, [initial, reduce, replay, target, width]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: width.value }] }));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={copy.comparisonLabel(value(today), value(next))}
      style={{ height: 12, overflow: 'hidden', borderRadius: 8, backgroundColor: '#DCE8DE' }}
    >
      <Animated.View
        style={[
          {
            height: 12,
            width: '100%',
            borderRadius: 8,
            backgroundColor: color,
            transformOrigin: 'left center',
          },
          style,
        ]}
      />
    </View>
  );
}

export function BodyGraph({
  data,
  replacingExisting = false,
}: {
  data: BodyPreview;
  replacingExisting?: boolean;
}) {
  const [view, setView] = useState<BodyGraphView>('today');
  const [selectedPart, setSelectedPart] = useState<OrganPartId>('heart');
  const [focusedPart, setFocusedPart] = useState<OrganPartId | null>(null);
  const [replay, setReplay] = useState(0);
  const [showLiverContext, setShowLiverContext] = useState(false);
  const p = usePalette();
  const foodFacts = bodyFoodFacts(data);
  const part = organParts.find((entry) => entry.id === selectedPart)!;
  const partCopy = copy.parts[part.id];
  const area = part.bodyArea
    ? data.bodyAreas.find((entry) => entry.area === part.bodyArea)
    : undefined;
  const nutrient = area ? data.nutrients.find((entry) => entry.key === area.nutrient) : undefined;
  const current = nutrient ? bodyGraphAmount(nutrient, view) : undefined;
  const sharePercent =
    nutrient?.reference.status === 'known' &&
    nutrient.reference.value !== null &&
    current?.status === 'known' &&
    current.value !== null
      ? Math.round((current.value / nutrient.reference.value) * 100)
      : null;
  const lead = nutrient
    ? nutrient.item.value == null
      ? copy.unknownItem(copy.nutrientName(nutrient.key))
      : copy.itemAmount(value(nutrient.item.value, nutrient.unit), copy.nutrientName(nutrient.key))
    : '';
  const spoken = [
    lead,
    partCopy.system,
    partCopy.description,
    area?.sentence,
    current && nutrient
      ? `${view === 'today' ? copy.today : copy.todayPlus}: ${current.value == null ? copy.unknown : value(current.value, nutrient.unit)}`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Card>
      <Title size={20}>{copy.title}</Title>
      <Copy>{replacingExisting ? copy.editIntro : copy.intro}</Copy>
      <Row wrap>
        {(
          [
            ['today', copy.today],
            ['ifEaten', copy.todayPlus],
          ] as const
        ).map(([key, text]) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: view === key }}
            onPress={() => setView(key)}
            style={{
              minHeight: 44,
              minWidth: 100,
              justifyContent: 'center',
              paddingHorizontal: 16,
              borderRadius: 22,
              backgroundColor: view === key ? forest : p.tint,
            }}
          >
            <Copy strong style={{ color: view === key ? 'white' : p.text }}>
              {replacingExisting && key === 'today' ? copy.todayExcludingEntry : text}
            </Copy>
          </Pressable>
        ))}
      </Row>
      <Svg
        width="100%"
        height={390}
        viewBox="0 0 400 390"
        accessibilityLabel={copy.svgTitle}
        style={{ alignSelf: 'center', maxWidth: 400, backgroundColor: '#FFFFFF' }}
      >
        <Defs>
          <LinearGradient id="bodySkin" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F3D6B9" />
            <Stop offset="0.52" stopColor="#E6BD9B" />
            <Stop offset="1" stopColor="#D2A582" />
          </LinearGradient>
          <LinearGradient id="bodyShade" x1="0" y1="0" x2="0.9" y2="1">
            <Stop offset="0" stopColor="#FFF5E9" stopOpacity="0.8" />
            <Stop offset="1" stopColor="#B77E61" stopOpacity="0.38" />
          </LinearGradient>
          <LinearGradient id="muscleTint" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#7798A6" stopOpacity="0.8" />
            <Stop offset="1" stopColor="#416273" stopOpacity="0.55" />
          </LinearGradient>
        </Defs>
        {organParts.map((entry) => {
          const active = entry.id === selectedPart;
          const innerEdge = entry.side === 'left' ? 108 : 292;
          const rail = entry.side === 'left' ? 88 : 312;
          const labelEdge = entry.side === 'left' ? 68 : 332;
          return (
            <Path
              key={`${entry.id}-leader`}
              d={`M${entry.anchor.x},${entry.anchor.y} L${innerEdge},${entry.anchor.y} L${rail},${entry.labelY} L${labelEdge},${entry.labelY}`}
              fill="none"
              stroke={active ? forest : '#7A9B92'}
              strokeWidth={active ? 2.6 : 1.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
        <G transform="translate(40 8)">
          <Ellipse cx={160} cy={331} rx={71} ry={10} fill="#243E32" opacity={0.1} />
          {/* A softly shaded, neutral human figure keeps the graphic readable without depicting injury. */}
          <Path
            d="M143 77Q129 81 118 88L98 105Q91 111 88 123L69 183Q65 195 74 199Q82 202 87 191L110 139L115 165L108 217Q106 228 117 233L111 317Q110 329 122 331Q134 333 137 321L151 244L159 244L173 322Q175 333 187 331Q199 329 197 317L191 233Q204 228 212 217L205 165L210 139L233 191Q238 202 246 199Q255 195 251 183L232 123Q229 111 222 105L202 88Q191 81 177 77Z"
            fill="url(#bodySkin)"
            stroke="#A97C60"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M142 82Q160 91 178 82L195 95Q201 102 204 116L198 178Q197 197 191 216L178 231L168 238L160 233L152 238L142 231L129 216Q123 197 122 178L116 116Q119 102 125 95Z"
            fill="url(#bodyShade)"
            opacity={0.7}
          />
          <Path d="M142 76L140 91Q160 103 180 91L178 76Z" fill="#D5A887" />
          <Circle cx={160} cy={49} r={28} fill="url(#bodySkin)" stroke="#A97C60" strokeWidth={2} />
          <Path
            d="M133 43Q135 20 159 20Q184 20 187 43Q175 35 163 37Q149 39 133 43Z"
            fill="#61483B"
          />
          <Path
            d="M145 40Q142 34 147 30Q151 26 156 30Q160 25 165 29Q171 26 174 32Q179 35 175 41Q177 47 171 49Q166 52 161 48Q155 52 151 47Q145 48 145 40Z"
            fill="#D98A8D"
            stroke="#A85D65"
            strokeWidth={1.2}
          />
          <Path
            d="M151 32Q155 35 151 38M160 30Q156 34 161 37M169 32Q165 35 169 39M154 41Q159 39 158 45M166 41Q162 43 166 47"
            fill="none"
            stroke="#F1B9B4"
            strokeWidth={1.2}
            strokeLinecap="round"
          />
          <Path
            d="M146 53Q150 55 154 53M166 53Q170 55 174 53"
            fill="none"
            stroke="#75513F"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path
            d="M158 54L155 62L160 63"
            fill="none"
            stroke="#B77E61"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <Path
            d="M150 67Q154 63 157 67L160 69L163 67Q167 63 170 67Q166 75 160 75Q154 75 150 67Z"
            fill="#FFF8ED"
            stroke="#9B5F55"
            strokeWidth={1.2}
          />
          <Path d="M160 67V73" fill="none" stroke="#D6B59C" strokeWidth={1} />
          <Path
            d="M135 48Q132 53 136 59M185 48Q188 53 184 59"
            fill="none"
            stroke="#B77E61"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          {/* Subtle anatomical cues identify the selected areas without suggesting damage or a diagnosis. */}
          <Path
            d="M101 111Q111 105 121 113L111 148Q102 147 97 138Z"
            fill="url(#muscleTint)"
            opacity={0.82}
          />
          <Path
            d="M219 111Q209 105 199 113L209 148Q218 147 223 138Z"
            fill="url(#muscleTint)"
            opacity={0.82}
          />
          <Path
            d="M145 111Q135 105 130 115Q125 130 133 143Q137 149 148 145L156 130L156 119Z"
            fill="#C98B82"
            stroke="#A96862"
            strokeWidth={1.2}
            opacity={0.76}
          />
          <Path
            d="M175 111Q185 105 190 115Q195 130 187 143Q183 149 172 145L164 130L164 119Z"
            fill="#C98B82"
            stroke="#A96862"
            strokeWidth={1.2}
            opacity={0.76}
          />
          <Path
            d="M160 95L160 117M160 105L148 113M160 105L172 113"
            fill="none"
            stroke="#B96F68"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Path
            d="M130 120Q143 117 153 124M128 128Q141 125 151 131M130 136Q140 134 149 139M190 120Q177 117 167 124M192 128Q179 125 169 131M190 136Q180 134 171 139"
            fill="none"
            stroke="#E6B8AA"
            strokeWidth={1.5}
            opacity={0.86}
          />
          <Path
            d="M160 116C155 108 143 111 144 121C145 129 153 135 160 140C167 135 175 129 176 121C177 111 165 108 160 116Z"
            fill="#D87970"
            stroke="#9B514E"
            strokeWidth={1.5}
          />
          <Path
            d="M169 152Q180 149 185 155L181 164Q174 166 168 162Z"
            fill="#A96B55"
            opacity={0.75}
          />
          <Path
            d="M177 164Q181 163 182 168L180 174Q177 173 176 170Z"
            fill="#8FAE79"
            stroke="#64815C"
            strokeWidth={1}
          />
          <Path
            d="M143 160Q160 151 177 160L174 193Q160 202 146 193Z"
            fill="#F0C8A8"
            stroke="#C88970"
            strokeWidth={1.2}
            opacity={0.92}
          />
          <Path
            d="M151 159Q147 153 151 149Q158 146 166 151Q171 155 166 160Z"
            fill="#D98C78"
            stroke="#AE6D60"
            strokeWidth={1.2}
          />
          <Path
            d="M150 166C171 161 173 169 153 172C138 175 143 182 162 178C181 174 179 184 159 185C143 186 147 193 168 189M155 168L154 170M162 180L164 183M152 185L151 188"
            fill="none"
            stroke="#C88970"
            strokeWidth={2.6}
            strokeLinecap="round"
          />
          <Path
            d="M135 91Q147 98 160 98Q173 98 185 91M143 230Q160 238 177 230"
            fill="none"
            stroke="#B77E61"
            strokeWidth={1.4}
            opacity={0.75}
          />
          <Path
            d="M116 115L111 137M204 115L209 137M117 159L112 207M203 159L208 207"
            fill="none"
            stroke="#F4DDC5"
            strokeWidth={2}
            opacity={0.8}
          />
          <Path
            d="M160 244L160 315M153 249L138 316M167 249L182 316M120 244L119 310M200 244L201 310"
            fill="none"
            stroke="#F8E8D6"
            strokeWidth={3.5}
            opacity={0.85}
          />
          <Path
            d="M148 243Q160 249 172 243M153 254L145 287M167 254L175 287M119 309L124 318M201 309L196 318"
            fill="none"
            stroke="#B77E61"
            strokeWidth={1.5}
            opacity={0.8}
          />
        </G>
        {organParts.map((entry) => {
          const active = entry.id === selectedPart;
          return (
            <BodyMarker
              key={entry.id}
              x={entry.anchor.x}
              y={entry.anchor.y}
              name={copy.parts[entry.id].name}
              labelSide={entry.side}
              labelY={entry.labelY}
              active={active}
              onPress={() => setSelectedPart(entry.id)}
            />
          );
        })}
      </Svg>
      <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#D9E5DF', borderWidth: 1 }}>
        <Copy size={12} strong style={{ color: '#55766B' }}>
          {partCopy.system}
        </Copy>
        <Title size={19}>{partCopy.name}</Title>
        <Copy>{partCopy.description}</Copy>
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(copy.partSources[part.source].url)}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Copy size={12} muted>
            {copy.source}: {copy.partSources[part.source].name}
          </Copy>
        </Pressable>
        {nutrient && area ? (
          <>
            <Copy strong>{lead}</Copy>
            <Copy>{area.sentence}</Copy>
            {area.nuance ? <Copy>{area.nuance}</Copy> : null}
          </>
        ) : null}
      </Card>
      <Row wrap>
        {organParts.map((entry) => (
          <Pressable
            key={entry.id}
            accessibilityRole="button"
            accessibilityState={{ selected: entry.id === selectedPart }}
            accessibilityLabel={`${copy.parts[entry.id].name}, ${copy.parts[entry.id].system}. ${copy.parts[entry.id].description}`}
            focusable
            onFocus={() => {
              setFocusedPart(entry.id);
              setSelectedPart(entry.id);
            }}
            onBlur={() => setFocusedPart((focused) => (focused === entry.id ? null : focused))}
            onPress={() => setSelectedPart(entry.id)}
            style={{
              minHeight: 44,
              width: '48%',
              justifyContent: 'center',
              paddingHorizontal: 10,
              borderRadius: 12,
              borderColor:
                entry.id === focusedPart || entry.id === selectedPart ? forest : '#D9E5DF',
              borderWidth: entry.id === focusedPart ? 3 : 1,
              backgroundColor: entry.id === selectedPart ? '#EAF2EA' : '#FFFFFF',
            }}
          >
            <Copy strong={entry.id === selectedPart}>{copy.parts[entry.id].name}</Copy>
          </Pressable>
        ))}
      </Row>
      <Title size={17}>{copy.overviewTitle}</Title>
      <Copy size={13} muted>
        {replacingExisting ? copy.editOverviewHint : copy.overviewHint}
      </Copy>
      {data.bodyAreas.map((entry) => {
        const item = data.nutrients.find((candidate) => candidate.key === entry.nutrient);
        if (!item) return null;
        const metrics = bodyOverviewValues(
          item.today.value,
          item.ifEaten.value,
          item.reference.status === 'known' && item.ifEaten.status === 'known'
            ? item.reference.value
            : null,
        );
        const known = metrics.known;
        const base = item.today.value ?? 0;
        const after = item.ifEaten.value ?? 0;
        const share = item.reference.status === 'known' ? metrics.referencePercent : null;
        const barColor =
          item.key === 'sodium'
            ? '#BD4A13'
            : item.key === 'sugar'
              ? '#8152AD'
              : item.key === 'protein'
                ? '#2768AE'
                : item.key === 'calcium'
                  ? '#B27A15'
                  : '#168152';
        return (
          <Pressable
            key={entry.area}
            accessibilityRole="button"
            accessibilityState={{ selected: item.key === nutrient?.key }}
            accessibilityLabel={`${copy.showArea(entry.label)}. ${copy.nutrientName(item.key)}. ${known ? `${copy.todayAmount}: ${value(base, item.unit)}. ${copy.afterItem}: ${value(after, item.unit)}.` : copy.comparisonUnavailable}`}
            onPress={() => setSelectedPart(organPartForBodyArea[entry.area])}
            style={{
              minHeight: 44,
              padding: 12,
              gap: 7,
              borderRadius: 14,
              backgroundColor: item.key === nutrient?.key ? '#EAF2EA' : p.tint,
              borderWidth: item.key === nutrient?.key ? 1 : 0,
              borderColor: forest,
            }}
          >
            <Row style={{ justifyContent: 'space-between' }}>
              <Copy strong>{copy.nutrientName(item.key)}</Copy>
              <Copy>{entry.label}</Copy>
            </Row>
            {known ? (
              <>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Copy size={12}>
                    {copy.todayAmount}: {value(base, item.unit)}
                  </Copy>
                  <Copy size={12} strong>
                    {copy.afterItem}: {value(after, item.unit)}
                  </Copy>
                </Row>
                <View style={{ position: 'relative' }}>
                  <BodyMeter today={base} next={after} showNext replay={replay} color={barColor} />
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: `${metrics.todayPercent}%`,
                      top: 0,
                      bottom: 0,
                      width: 3,
                      backgroundColor: '#182821',
                    }}
                  />
                </View>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Copy size={12} muted>
                    {item.item.value === null
                      ? copy.unknownItem(copy.nutrientName(item.key))
                      : copy.adds(value(item.item.value, item.unit))}
                  </Copy>
                  {share !== null && item.reference.source ? (
                    <Copy size={12} strong>
                      {copy.dailyShare(share, item.reference.source.name)}
                    </Copy>
                  ) : null}
                </Row>
              </>
            ) : (
              <Copy>{copy.comparisonUnavailable}</Copy>
            )}
          </Pressable>
        );
      })}
      <Copy size={12} muted>
        {copy.comparisonHint}
      </Copy>
      <Title size={17}>{copy.factsTitle}</Title>
      {data.item.estimated ? <Copy>{copy.estimateNote}</Copy> : null}
      <Row wrap>
        <View style={{ flex: 1, minWidth: 220, gap: 6 }}>
          <Copy strong>{copy.pros}</Copy>
          {foodFacts.positives.length ? (
            foodFacts.positives.map((item) => (
              <Copy key={item.key}>
                • {copy.provides(value(item.item.value!, item.unit), copy.nutrientName(item.key))}
              </Copy>
            ))
          ) : (
            <Copy>{copy.noPositiveFacts}</Copy>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 220, gap: 6 }}>
          <Copy strong>{copy.considerations}</Copy>
          {foodFacts.considerations.length ? (
            foodFacts.considerations.map((item) => {
              const share =
                item.reference.status === 'known' &&
                item.reference.value !== null &&
                item.reference.value > 0
                  ? Math.round((item.item.value! / item.reference.value) * 100)
                  : null;
              return (
                <Copy key={item.key}>
                  • {copy.contains(value(item.item.value!, item.unit), copy.nutrientName(item.key))}
                  {share !== null && item.reference.source
                    ? ` ${copy.dailyShare(share, item.reference.source.name)}`
                    : ''}
                </Copy>
              );
            })
          ) : (
            <Copy>{copy.noConsiderationFacts}</Copy>
          )}
        </View>
      </Row>
      {foodFacts.hasSugar ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showLiverContext }}
            onPress={() => setShowLiverContext((shown) => !shown)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Copy strong>{copy.liverContextTitle}</Copy>
          </Pressable>
          {showLiverContext ? (
            <>
              <Copy>{copy.liverContext}</Copy>
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(
                    'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/symptoms-causes',
                  )
                }
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Copy>{copy.healthSource}</Copy>
              </Pressable>
            </>
          ) : null}
        </>
      ) : null}
      {nutrient && area && current ? (
        <View style={{ gap: 9 }}>
          <Title size={17}>{area.label}</Title>
          <Copy strong>{lead}</Copy>
          {nutrient.today.value !== null && nutrient.ifEaten.value !== null ? (
            <>
              <BodyMeter
                today={nutrient.today.value}
                next={nutrient.ifEaten.value}
                showNext={view === 'ifEaten'}
                replay={replay}
              />
              <Copy size={12} muted>
                {copy.comparisonHint}
              </Copy>
            </>
          ) : (
            <Copy>{copy.comparisonUnavailable}</Copy>
          )}
          <Copy strong>
            {view === 'today' ? copy.today : copy.todayPlus}:{' '}
            {current.value == null ? copy.unknown : value(current.value, nutrient.unit)}
          </Copy>
          {current.status === 'no_confirmed_intake' ? (
            <Copy>{replacingExisting ? copy.noOtherConfirmedIntake : copy.noConfirmedIntake}</Copy>
          ) : null}
          {current.status === 'partial' ? <Copy>{copy.partialIntake}</Copy> : null}
          {sharePercent !== null && nutrient.reference.source ? (
            <>
              <Copy strong>{copy.dailyShare(sharePercent, nutrient.reference.source.name)}</Copy>
              <Copy size={12} muted>
                {copy.shareIsNotOrganEffect}
              </Copy>
            </>
          ) : null}
          {view === 'ifEaten' && nutrient.item.value !== null ? (
            <Copy>{copy.ifEatenAmount(value(nutrient.item.value, nutrient.unit))}</Copy>
          ) : null}
          {nutrient.reference.status === 'unknown' ? <Copy>{copy.noReference}</Copy> : null}
          {nutrient.reference.status === 'known' && nutrient.reference.source ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(nutrient.reference.source!.url)}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Copy>
                {copy.dailyReference}: {nutrient.reference.source.name}
              </Copy>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(area.source.url)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Copy>
              {copy.source}: {area.source.name}
            </Copy>
          </Pressable>
        </View>
      ) : null}
      <Row wrap>
        <Action
          icon={Volume2}
          kind="ghost"
          label={copy.readAloud}
          onPress={() => AccessibilityInfo.announceForAccessibility(spoken)}
        />
        <Action
          icon={RotateCcw}
          kind="ghost"
          label={copy.replay}
          disabled={view !== 'ifEaten' || nutrient?.ifEaten.value == null}
          onPress={() => setReplay((n) => n + 1)}
        />
      </Row>
      <Copy size={12} muted>
        {copy.readAloudHint}
      </Copy>
      <Notice text={copy.education} />
    </Card>
  );
}

export function Comparison({
  first,
  second,
}: {
  first: SavedScan;
  second: { name: string; nutrition: Nutrition[] };
}) {
  const [basis, setBasis] = useState(
    first.analysis.nutrition.some((i) => i.basis === '100g') &&
      second.nutrition.some((i) => i.basis === '100g')
      ? '100g'
      : 'serving',
  );
  const facts = (a: Nutrition[], key: string) => a.find((n) => n.key === key && n.basis === basis);
  return (
    <Card>
      <Title size={19}>Compare products</Title>
      <Row wrap>
        {['100g', 'serving'].map((v) => (
          <Pill key={v} label={'Per ' + v} active={basis === v} onPress={() => setBasis(v)} />
        ))}
      </Row>
      <Row>
        <View style={{ flex: 1 }} />
        <Copy strong size={13} style={{ flex: 1 }}>
          {first.name}
        </Copy>
        <Copy strong size={13} style={{ flex: 1 }}>
          {second.name}
        </Copy>
      </Row>
      {['energy', 'protein', 'sugar', 'addedSugar', 'fat', 'fiber', 'sodium'].map((k) => {
        const a = facts(first.analysis.nutrition, k),
          b = facts(second.nutrition, k);
        return (
          <Row key={k}>
            <Copy muted size={13} style={{ flex: 1 }}>
              {label(k)}
            </Copy>
            <Copy size={13} style={{ flex: 1 }}>
              {value(a?.value, a?.unit)}
            </Copy>
            <View style={{ flex: 1 }}>
              <Copy strong size={13}>
                {value(b?.value, b?.unit)}
              </Copy>
              {a && b && a.unit === b.unit ? (
                <Copy size={12} muted>
                  {b.value > a.value ? '+' : ''}
                  {value(b.value - a.value, a.unit)}
                </Copy>
              ) : null}
            </View>
          </Row>
        );
      })}
      <Copy size={12} muted>
        — means unknown. Serving sizes can differ.
      </Copy>
    </Card>
  );
}
function payload(item: SavedScan) {
  return { label: item.label, barcode: item.barcode, diet: item.diet };
}
export function SmartSwap({
  item,
  alternative,
}: {
  item: SavedScan;
  alternative?: (code: string, camera: boolean) => void;
}) {
  const [goal, setGoal] = useState<Goal>('addedSugar'),
    [requested, setRequested] = useState(true),
    [compare, setCompare] = useState(-1);
  const swaps = useQuery({
    queryKey: ['swaps', item.id || item.createdAt, goal],
    queryFn: () =>
      item.id
        ? api<Swaps>('/recommendations/smart-swap', { scanId: item.id, goal })
        : api<Swaps>('/swaps', { ...payload(item), goal }),
    enabled: requested,
    retry: false,
  });
  return (
    <Animated.View entering={FadeInDown.duration(420)}>
      <Card style={{ backgroundColor: lavender }}>
        <Row>
          <Sparkles color={forest} />
          <Title color={forest} size={22} style={{ flex: 1 }}>
            Similar options
          </Title>
          <Image
            source={require('../../assets/swap.jpg')}
            style={{ width: 65, height: 65, borderRadius: 23 }}
          />
        </Row>
        <Copy style={{ color: forest }}>
          Suggestions to help you choose an option with {goals[goal].toLowerCase()}. Product
          comparisons use matching label data when available.
        </Copy>
        <Row wrap>
          {Object.entries(goals).map(([key, v]) => (
            <Pill
              key={key}
              label={v}
              active={key === goal}
              onPress={() => {
                setGoal(key as Goal);
                setRequested(false);
                setCompare(-1);
              }}
            />
          ))}
        </Row>
        <Action
          label={requested ? 'Refresh options' : 'Find alternatives'}
          kind="green"
          loading={swaps.isFetching}
          onPress={() => {
            if (requested) void swaps.refetch();
            else setRequested(true);
          }}
        />
        {requested ? (
          <>
            {swaps.isFetching && !swaps.data ? (
              <Copy style={{ color: forest }}>Finding options…</Copy>
            ) : null}
            <Notice text={swaps.error?.message} />
            {swaps.data && !swaps.data.swaps.length && !swaps.data.ideas.length ? (
              <Copy style={{ color: forest }}>No verified similar option found for this goal.</Copy>
            ) : null}
            {swaps.data?.ideas.map((v) => (
              <Copy key={v} style={{ color: forest }}>
                {item.source === 'photo' && /\b(?:chips?|crisps?|namkeen)\b/i.test(item.name)
                  ? `For a similar snack, try ${v}. Check the package and portion: calories, added sugar, oil and salt vary. This is an idea, not a verified nutrition comparison.`
                  : `Try ${v}. This is a general food idea, not a verified product comparison.`}
              </Copy>
            ))}
            {swaps.data?.swaps.map((s, i) => (
              <View key={s.name + i} style={{ gap: 9 }}>
                {s.imageUrl ? (
                  <Image
                    source={{ uri: s.imageUrl }}
                    style={{ height: 104, borderRadius: 12 }}
                    resizeMode="contain"
                  />
                ) : null}
                <Title color={forest} size={20}>
                  {s.name}
                </Title>
                <Copy strong style={{ color: forest }}>
                  {label(s.to.key)} · {s.from.value} → {s.to.value} {s.to.unit} per {s.to.basis}
                </Copy>
                <Copy style={{ color: forest }}>{s.explanation}</Copy>
                <Copy size={13} style={{ color: forest }}>
                  {s.source} · {String(s.retrievedAt).slice(0, 10)}
                </Copy>
                <Action
                  label={compare === i ? 'Hide comparison' : 'Compare'}
                  onPress={() => setCompare(compare === i ? -1 : i)}
                />
                {compare === i ? (
                  <Comparison
                    first={item}
                    second={{ name: s.name, nutrition: s.nutrition ?? [s.to] }}
                  />
                ) : null}
                {alternative ? (
                  <>
                    <Action
                      kind="ghost"
                      label="Scan this alternative"
                      onPress={() => alternative(s.barcode ?? '', true)}
                    />
                    <Action
                      kind="ghost"
                      label="Enter alternative barcode"
                      onPress={() => alternative(s.barcode ?? '', false)}
                    />
                  </>
                ) : null}
              </View>
            ))}
          </>
        ) : null}
        <Copy size={12} style={{ color: forest }}>
          Check the label for allergens before choosing a swap.
        </Copy>
      </Card>
    </Animated.View>
  );
}
type Props = {
  item: SavedScan;
  image?: string;
  back: () => void;
  edit: () => void;
  another: (code: string, camera: boolean) => void;
  diary: () => void;
  compare: () => void;
  deleted: () => void;
};
export function ScanResults({ item, image, back, edit, another, diary, compare, deleted }: Props) {
  const [fav, setFav] = useState(item.favourite),
    [added, setAdded] = useState(false),
    [amount, setAmount] = useState('1'),
    [unit, setUnit] = useState<'servings' | 'grams' | 'millilitres'>('servings'),
    [requestId] = useState(randomUUID);
  const p = usePalette(),
    task = useAction(),
    { nutrition, assessment, healthScore, ingredients, diet, findings } = item.analysis;
  const liquid = nutrition.some(
    (n) => n.basis === '100ml' || n.key === 'servingVolume' || n.key === 'packageVolume',
  );
  const pack = nutrition.find((n) => n.key === (liquid ? 'packageVolume' : 'packageWeight'))?.value;
  const options = [
    ['Serving', 1, 'servings'],
    liquid ? (['100 ml', 100, 'millilitres'] as const) : (['100 g', 100, 'grams'] as const),
    ...(pack ? [['Package', pack, liquid ? 'millilitres' : 'grams'] as const] : []),
  ] as const;
  const portion = { amount: Number(amount), unit };
  const valid = portion.amount >= 0.001 && portion.amount <= 100000;
  const previewDate = localDay();
  const preview = useQuery({
    queryKey: ['portion', item.id || item.createdAt, unit, amount, previewDate],
    queryFn: async () => {
      if (item.id) {
        const [result, body] = await Promise.all([
          api<{ totals: Record<string, number | null> }>(
            '/scans/history/' + item.id + '/portion',
            portion,
          ),
          api<BodyPreview>('/scans/history/' + item.id + '/body-preview', {
            ...portion,
            date: previewDate,
          }),
        ]);
        return { totals: result.totals, body };
      }
      return {
        totals: {
          energy: (
            await api<{ kcal: number | null }>('/calories', { ...payload(item), ...portion })
          ).kcal,
        },
        body: undefined,
      };
    },
    enabled: !!item.id,
    retry: false,
  });
  const pic = image || item.imageUrl;
  const [basis, setBasis] = useState(
    nutrition.some((n) => n.basis === 'serving' && !/(Weight|Volume)$/.test(n.key))
      ? 'serving'
      : liquid
        ? '100ml'
        : '100g',
  );
  const estimated = item.source === 'photo';
  return (
    <Screen
      title="Food analysis"
      back={back}
      extra={
        item.id ? (
          <CircleButton
            icon={Heart}
            selected={fav}
            label={fav ? 'Remove from favourites' : 'Save to favourites'}
            color={fav ? '#DE3849' : p.text}
            onPress={() =>
              task.run(async () => {
                const updated = fav
                  ? await api<SavedScan>('/favourites/' + item.id, undefined, 'DELETE')
                  : await api<SavedScan>('/favourites', { scanId: item.id });
                setFav(updated.favourite);
                invalidate();
              })
            }
          />
        ) : null
      }
    >
      {pic ? (
        <Image
          source={{ uri: pic }}
          accessibilityLabel={item.name}
          resizeMode="contain"
          style={{ width: '100%', height: 200, borderRadius: 24, backgroundColor: p.paper }}
        />
      ) : null}
      <Row>
        <View style={{ flex: 1 }}>
          <Title size={30}>{item.name}</Title>
          <Copy muted>{[item.brand, item.category, item.source].filter(Boolean).join(' · ')}</Copy>
        </View>
        {healthScore != null ? <Score score={healthScore} /> : null}
      </Row>
      {estimated ? (
        <Notice text="Photo estimate. Check calories and portion size before logging." />
      ) : null}
      <Animated.View entering={FadeInDown.duration(420)}>
        <Card style={{ backgroundColor: forest }}>
          <Copy style={{ color: lime }} strong>
            {serving(item)}
          </Copy>
          <Row wrap>
            {options.map(([text, n, u]) => (
              <Pill
                key={text}
                label={text}
                active={unit === u && Number(amount) === n}
                onPress={() => {
                  setAmount(String(n));
                  setUnit(u);
                }}
              />
            ))}
          </Row>
          <Row>
            <View style={{ flex: 1 }}>
              <Field
                label="Quantity"
                lightLabel
                style={{ fontSize: 19 }}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
            <Pill
              label={unit === 'grams' ? 'Grams' : unit === 'millilitres' ? 'ml' : 'Servings'}
              active
              onPress={() =>
                setUnit(unit === 'servings' ? (liquid ? 'millilitres' : 'grams') : 'servings')
              }
            />
          </Row>
          <Action
            label={copy.calculate}
            disabled={!valid}
            loading={preview.isFetching}
            onPress={() => void preview.refetch()}
          />
          <Notice text={preview.error?.message} />
          {preview.data ? (
            <>
              <Title color="white" size={27}>
                {preview.data.totals.energy == null
                  ? 'Calories unknown'
                  : value(preview.data.totals.energy, 'kcal')}
              </Title>
              {Object.entries(preview.data.totals)
                .filter(([k, v]) => k !== 'energy' && v != null)
                .map(([k, v]) => (
                  <Copy key={k} style={{ color: 'white' }}>
                    {label(k)} · {value(v, nutrition.find((n) => n.key === k)?.unit)}
                  </Copy>
                ))}
            </>
          ) : null}
          {preview.data?.body ? <BodyGraph data={preview.data.body} /> : null}
        </Card>
      </Animated.View>
      {item.id ? (
        <Action
          label={added ? 'View food diary' : 'Add to food diary'}
          icon={Plus}
          loading={task.busy}
          disabled={!valid && !added}
          onPress={() =>
            added
              ? diary()
              : Alert.alert(
                  'Confirm consumption',
                  amount + ' ' + unit + ' of ' + item.name + ' today?',
                  [
                    { text: 'Cancel' },
                    {
                      text: 'Add to diary',
                      onPress: () =>
                        task.run(async () => {
                          await api('/diary', {
                            scanId: item.id,
                            ...portion,
                            date: localDay(),
                            requestId,
                          });
                          setAdded(true);
                          invalidate();
                        }),
                    },
                  ],
                )
          }
        />
      ) : (
        <Copy muted>Guest scans are not saved. Log in to keep history and track meals.</Copy>
      )}
      {task.feedback}
      {assessment ? (
        <Card>
          <Title size={19}>What stands out</Title>
          {assessment.positives.map((v) => (
            <Copy key={v}>+ {v}</Copy>
          ))}
          {assessment.concerns.map((v) => (
            <Copy key={v}>• {v}</Copy>
          ))}
          {assessment.limitations.map((v) => (
            <Copy key={v} muted size={13}>
              {v}
            </Copy>
          ))}
          <Copy size={12} muted>
            {assessment.method}
          </Copy>
        </Card>
      ) : null}
      <Card>
        <Title size={20}>Nutrition facts</Title>
        <Row wrap>
          {['serving', liquid ? '100ml' : '100g'].map((b) => (
            <Pill key={b} label={'Per ' + b} active={basis === b} onPress={() => setBasis(b)} />
          ))}
        </Row>
        {findings
          .filter((f) => f.basis === basis || /(Weight|Volume)$/.test(f.key))
          .map((f) => (
            <View key={f.key + f.basis}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Copy>{label(f.key)}</Copy>
                <Copy strong>{value(f.value, f.unit)}</Copy>
              </Row>
              {f.evidence.map((e, i) => (
                <Copy key={i} muted size={12}>
                  {e.source} · {value(e.value, e.unit)} per {e.basis}
                </Copy>
              ))}
            </View>
          ))}
        <Copy muted size={13}>
          — means missing or conflicting data. Rules {item.analysis.rulesVersion} ·{' '}
          {item.analysis.market}
        </Copy>
      </Card>
      <Card>
        <Title size={20}>Ingredients</Title>
        <Copy strong>Diet fit · {diet.fit}</Copy>
        {Object.entries(diet.evidence).map(([k, v]) =>
          v ? (
            <Copy key={k}>
              {k === 'packageIngredients' ? 'Package' : 'Catalog'} · {v}
            </Copy>
          ) : null,
        )}
        {Object.entries(ingredients ?? {}).map(([key, v]) => (
          <Copy key={key}>
            {label(key)} · {Array.isArray(v) ? v.join(', ') || 'Unknown' : v}
          </Copy>
        ))}
        <Notice text="Ingredient lists may be incomplete. Check the original packaging for allergens and cross-contact." />
      </Card>
      <SmartSwap item={item} alternative={another} />
      {item.id ? <Action label="Compare with another scan" kind="ghost" onPress={compare} /> : null}
      <Action label="Edit extracted information" kind="ghost" onPress={edit} />
      <Action icon={ScanLine} label="Scan another product" onPress={() => another('', true)} />
      {item.id ? (
        <Action
          kind="danger"
          label="Delete scan"
          icon={Trash2}
          onPress={() =>
            Alert.alert('Delete this scan?', 'Confirmed diary entries will remain.', [
              { text: 'Cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  task.run(async () => {
                    await api('/scans/history/' + item.id, undefined, 'DELETE');
                    invalidate();
                    deleted();
                  }),
              },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}
