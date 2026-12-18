import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { goals, type Analysis, type Goal } from '@scanbite/contracts';
import type { ScanSession } from '@scanbite/contracts/session';
import { styles } from './styles';

type ResultsProps = {
  scan: ScanSession;
  onAlternative: (barcode: string, method: 'camera' | 'manual') => void;
};

function NutritionSummary({ result }: { result: Analysis }) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Diet fit · {result.diet.fit}</Text>
      <Text>
        Market {result.market} · Rules {result.rulesVersion}
      </Text>
      {Object.entries(result.diet.evidence).map(([key, ingredients]) =>
        ingredients ? (
          <Text key={key}>
            {key === 'packageIngredients' ? 'Package' : 'Catalog'} · {ingredients}
          </Text>
        ) : null,
      )}
      {result.findings.map((item) => (
        <View key={item.key + item.basis}>
          <Text>
            {item.key} per {item.basis} ·{' '}
            {item.value === null ? 'Unknown' : `${item.value} ${item.unit}`}
          </Text>
          {item.evidence.map((entry, index) => (
            <Text key={index}>
              {entry.source} · {entry.value} {entry.unit} per {entry.basis}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function ScanResults({ scan, onAlternative }: ResultsProps) {
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<'servings' | 'grams'>('servings');
  const [goal, setGoal] = useState<Goal>('addedSugar');

  // Keep portion and comparison choices when the user goes back to edit a label.
  if (scan.stage !== 'results' || !scan.result) return null;

  return (
    <>
      <NutritionSummary result={scan.result} />
      <View style={styles.card}>
        <Text style={styles.heading}>Portion</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="Portion amount"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <Button
          title="Servings"
          disabled={unit === 'servings'}
          onPress={() => setUnit('servings')}
        />
        <Button title="Grams" disabled={unit === 'grams'} onPress={() => setUnit('grams')} />
        <Button
          title="Calculate calories"
          disabled={scan.busy}
          onPress={() => scan.calculate(Number(amount), unit)}
        />
        {scan.calories !== undefined && (
          <Text>
            {scan.calories === null
              ? 'Calories unknown for this portion.'
              : `${Number(scan.calories.toFixed(2))} kcal`}
          </Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>AI Food Swaps</Text>
        {Object.entries(goals).map(([key, name]) => (
          <Button
            key={key}
            title={name}
            disabled={goal === key}
            onPress={() => setGoal(key as Goal)}
          />
        ))}
        <Button title="Find alternatives" disabled={scan.busy} onPress={() => scan.suggest(goal)} />
        {scan.swaps?.ideas.map((idea) => (
          <Text key={idea}>General food idea · {idea}</Text>
        ))}
        {scan.swaps?.swaps.map((item) => (
          <View style={styles.card} key={item.name}>
            <Text style={styles.heading}>{item.name}</Text>
            <Text>
              {item.from.value} → {item.to.value} {item.to.unit} per {item.to.basis}
            </Text>
            <Text>{item.explanation}</Text>
            <Text>
              {item.source} · {String(item.retrievedAt).slice(0, 10)}
            </Text>
            <Button
              title="Scan this alternative"
              onPress={() => onAlternative(item.barcode ?? '', 'camera')}
            />
            <Button
              title="Enter alternative barcode"
              onPress={() => onAlternative(item.barcode ?? '', 'manual')}
            />
          </View>
        ))}
      </View>
      <Button title="Edit label" onPress={() => scan.setStage('review')} />
    </>
  );
}
