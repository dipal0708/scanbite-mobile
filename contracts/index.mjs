export const reportPeriods = ['daily', 'weekly', 'monthly', 'quarterly'];
export const periodLabels = {
  daily: 'Day',
  weekly: 'Week',
  monthly: 'Month',
  quarterly: 'Quarter',
};
export const scoreGuide =
  'This score measures tracking habits. The score averages the percentage of days logged and the percentage of personal targets met. Without measurable targets it shows logging consistency alone. Missing nutrient values are skipped. Scans alone never count as meals.';
export const targetGuide =
  'Protein and fibre are minimums. Sugars, saturated fat and sodium are limits. Calories, carbs and fat count within 10% of your target. Only confirmed entries count.';
export function progressPath(period) {
  return (
    '/dashboard/progress?period=' +
    period +
    '&zone=' +
    encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  );
}
export function reportSummary(report) {
  const change =
    report.change == null
      ? ''
      : ' (' + (report.change > 0 ? '+' : '') + report.change + ' vs previous period)';
  const score =
    report.score == null
      ? 'No confirmed meals yet'
      : 'Habit score ' + report.score + '/100' + change;
  return (
    score +
    '. ' +
    report.logged +
    ' of ' +
    report.days +
    ' days logged. ' +
    report.scans +
    (report.scans === 1 ? ' scan.' : ' scans.')
  );
}
export function intakeText(row) {
  const value =
    row.amount == null
      ? '—'
      : (row.missing ? 'At least ' : '') + Number(row.amount.toFixed(2)) + ' ' + row.unit;
  return value + (row.limit == null ? '' : ' / ' + row.limit + ' ' + row.unit);
}
export const heightCm = (feet, inches) => Math.round((feet * 12 + inches) * 254) / 100;
export function heightParts(cm) {
  const total = Math.round(cm / 2.54);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

export function heightOptions(imperial, saved) {
  const options = Array.from({ length: imperial ? 118 : 300 }, (_, i) => {
    const cm = imperial ? heightCm(0, i + 1) : i + 1;
    return {
      cm,
      label: imperial ? Math.floor((i + 1) / 12) + ' ft ' + ((i + 1) % 12) + ' in' : cm + ' cm',
    };
  });
  if (saved && !options.some((item) => item.cm === saved)) {
    const parts = heightParts(saved);
    options.push({
      cm: saved,
      label: (imperial ? parts.feet + ' ft ' + parts.inches + ' in · ' : '') + saved + ' cm',
    });
    options.sort((a, b) => a.cm - b.cm);
  }
  return options;
}

export const sample = {
  barcode: '4006381333931',
  diet: 'vegan',
  label: 'Ingredients: oats, raisins\n120 kcal per serving\nServing size: 30 g',
};
export const goals = {
  addedSugar: 'Less added sugar',
  sodium: 'Less sodium',
  fiber: 'More fiber',
  protein: 'More protein',
};

export function validBarcode(code) {
  if (typeof code !== 'string' || !/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  const total = [...code.slice(0, -1)]
    .reverse()
    .reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 1 : 3), 0);
  return (10 - (total % 10)) % 10 === Number(code.at(-1));
}
