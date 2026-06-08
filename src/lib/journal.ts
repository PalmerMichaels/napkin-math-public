export type Goal =
  | 'steady-energy'
  | 'digestive-comfort'
  | 'training-support'
  | 'consistent-logging'
  | 'balanced-choices';

export type DietaryPreference =
  | 'vegetarian'
  | 'vegan'
  | 'gluten-free'
  | 'dairy-light'
  | 'nut-free'
  | 'halal'
  | 'kosher'
  | 'no-red-meat';

export type Constraint =
  | 'catered-lunches'
  | 'early-training'
  | 'late-work'
  | 'social-meals'
  | 'limited-cooking'
  | 'travel-weeks'
  | 'budget-aware';

export type MealContext = 'home' | 'catered-work' | 'restaurant' | 'travel' | 'training' | 'social';

export type InsightTone = 'positive' | 'watch' | 'neutral';

export interface Profile {
  name: string;
  goals: Goal[];
  dietaryPreferences: DietaryPreference[];
  constraints: Constraint[];
  usualBreakfast: string;
  mealPrepMinutes: number;
  disclaimerAccepted: boolean;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  timestamp: string;
  mealText: string;
  tags: string[];
  symptoms: string;
  energy: number;
  trainingNotes: string;
  context: MealContext;
}

export interface DailyLog {
  key: string;
  label: string;
  count: number;
  averageEnergy: number;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface GoalProgress {
  goal: Goal;
  label: string;
  value: number;
  detail: string;
}

export interface Insight {
  id: string;
  title: string;
  detail: string;
  evidence: string;
  tone: InsightTone;
}

export interface JournalAnalysis {
  metrics: {
    totalEntries: number;
    loggingDays: number;
    daysObserved: number;
    averageEnergy: number;
    highEnergyRate: number;
    symptomEntries: number;
  };
  dailyLogs: DailyLog[];
  topTags: TagCount[];
  goalProgress: GoalProgress[];
  insights: Insight[];
}

export interface Suggestion {
  id: string;
  title: string;
  reason: string;
  steps: string[];
  matchingConstraints: string[];
}

export const goalLabels: Record<Goal, string> = {
  'steady-energy': 'Steady energy',
  'digestive-comfort': 'Digestive comfort',
  'training-support': 'Training support',
  'consistent-logging': 'Consistent logging',
  'balanced-choices': 'Balanced choices'
};

export const dietaryPreferenceLabels: Record<DietaryPreference, string> = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  'gluten-free': 'Gluten-free',
  'dairy-light': 'Dairy-light',
  'nut-free': 'Nut-free',
  halal: 'Halal',
  kosher: 'Kosher',
  'no-red-meat': 'No red meat'
};

export const constraintLabels: Record<Constraint, string> = {
  'catered-lunches': 'Catered lunches',
  'early-training': 'Early training',
  'late-work': 'Late work nights',
  'social-meals': 'Social meals',
  'limited-cooking': 'Limited cooking time',
  'travel-weeks': 'Travel weeks',
  'budget-aware': 'Budget-aware'
};

export const contextLabels: Record<MealContext, string> = {
  home: 'Home or packed',
  'catered-work': 'Catered work meal',
  restaurant: 'Restaurant',
  travel: 'Travel',
  training: 'Training day',
  social: 'Social meal'
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function uid(prefix = 'entry'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function splitTags(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
    )
  );
}

export function inferTags(mealText: string, context: MealContext, userTags: string[] = []): string[] {
  const text = mealText.toLowerCase();
  const tags = new Set(userTags.map((tag) => tag.trim().toLowerCase()).filter(Boolean));

  const addWhenPresent = (tag: string, words: string[]) => {
    if (words.some((word) => text.includes(word))) {
      tags.add(tag);
    }
  };

  addWhenPresent('protein-rich', [
    'chicken',
    'turkey',
    'fish',
    'salmon',
    'tuna',
    'egg',
    'tofu',
    'tempeh',
    'lentil',
    'bean',
    'greek yogurt',
    'cottage cheese',
    'protein',
    'edamame',
    'shrimp'
  ]);
  addWhenPresent('fiber-rich', [
    'oat',
    'berry',
    'berries',
    'salad',
    'greens',
    'vegetable',
    'veggie',
    'beans',
    'lentil',
    'apple',
    'pear',
    'broccoli',
    'quinoa',
    'brown rice'
  ]);
  addWhenPresent('caffeine', ['coffee', 'espresso', 'latte', 'matcha', 'energy drink', 'cold brew']);
  addWhenPresent('spicy', ['spicy', 'hot sauce', 'chili', 'jalapeno', 'curry', 'sriracha']);
  addWhenPresent('alcohol', ['wine', 'beer', 'cocktail', 'margarita', 'whiskey', 'vodka']);
  addWhenPresent('high-sugar', ['dessert', 'cookie', 'cake', 'candy', 'soda', 'milkshake', 'pastry']);
  addWhenPresent('fried', ['fried', 'fries', 'chips', 'crispy', 'tempura']);
  addWhenPresent('dairy', ['milk', 'cheese', 'yogurt', 'cream', 'ice cream']);

  if (context === 'catered-work') tags.add('catered');
  if (context === 'social') tags.add('social');
  if (context === 'training') tags.add('training');
  if (context === 'travel') tags.add('travel');
  if (context === 'restaurant') tags.add('restaurant');

  return Array.from(tags).sort();
}

export function analyzeJournal(profile: Profile, entries: JournalEntry[]): JournalAnalysis {
  const sorted = [...entries].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  const anchor = sorted.length > 0 ? Date.parse(sorted[0].timestamp) : Date.now();
  const recent = sorted.filter((entry) => Date.parse(entry.timestamp) >= anchor - 14 * DAY_MS);
  const lastSeven = sorted.filter((entry) => Date.parse(entry.timestamp) >= anchor - 6 * DAY_MS);
  const dailyLogs = buildDailyLogs(lastSeven, anchor);
  const averageEnergy = roundOne(average(recent.map((entry) => entry.energy)));
  const highEnergyEntries = recent.filter((entry) => entry.energy >= 4).length;
  const highEnergyRate = recent.length > 0 ? Math.round((highEnergyEntries / recent.length) * 100) : 0;
  const symptomEntries = recent.filter((entry) => entry.symptoms.trim().length > 0).length;
  const loggingDays = new Set(lastSeven.map((entry) => dayKey(entry.timestamp))).size;
  const topTags = buildTopTags(recent);

  const metrics = {
    totalEntries: entries.length,
    loggingDays,
    daysObserved: 7,
    averageEnergy,
    highEnergyRate,
    symptomEntries
  };

  const goalProgress = buildGoalProgress(profile, recent, metrics);
  const insights = buildInsights(profile, recent, metrics, topTags, loggingDays);

  return {
    metrics,
    dailyLogs,
    topTags,
    goalProgress,
    insights
  };
}

export function generateSuggestions(
  profile: Profile,
  entries: JournalEntry[],
  analysis: JournalAnalysis
): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const preferences = preferencePhrase(profile);
  const hasSymptoms = analysis.metrics.symptomEntries > 0;
  const hasTraining =
    profile.goals.includes('training-support') ||
    profile.constraints.includes('early-training') ||
    entries.some((entry) => entry.context === 'training' || entry.tags.includes('training'));

  if (profile.constraints.includes('catered-lunches')) {
    suggestions.push({
      id: 'catered-lunch-template',
      title: 'Catered lunch decision template',
      reason: 'Catered meals are easier to navigate with a repeatable scan before the line starts moving.',
      steps: [
        `Pick one ${preferences} protein-compatible item first, then add one color or fiber item.`,
        'Choose the starch or treat intentionally instead of letting the default plate decide.',
        'Log the caterer/context tag and afternoon energy so the pattern engine can compare options.'
      ],
      matchingConstraints: ['Catered lunches']
    });
  }

  if (hasTraining) {
    suggestions.push({
      id: 'training-day-rhythm',
      title: 'Training day fuel rhythm',
      reason: 'Training notes plus energy scores can show whether meals are supporting activity days.',
      steps: [
        'For early sessions, log a small pre-training option and a post-training meal separately.',
        `After training, bias toward a ${preferences} protein-rich anchor plus a familiar carbohydrate.`,
        'Compare energy on training days with and without the post-training anchor.'
      ],
      matchingConstraints: ['Early training', 'Training support']
    });
  }

  if (profile.constraints.includes('social-meals')) {
    suggestions.push({
      id: 'social-meal-guardrails',
      title: 'Social meal guardrails',
      reason: 'A flexible default helps social meals stay enjoyable without becoming untracked guesswork.',
      steps: [
        'Before the meal, choose one anchor: protein, vegetables, hydration, or dessert budget.',
        'Log social context and energy the next morning rather than judging the meal in isolation.',
        'Use the pattern view to separate enjoyable exceptions from repeated friction points.'
      ],
      matchingConstraints: ['Social meals']
    });
  }

  if (profile.constraints.includes('limited-cooking') || profile.constraints.includes('late-work')) {
    suggestions.push({
      id: 'low-cook-backup',
      title: 'Low-cook backup meal',
      reason: 'Late work and limited prep time need a default that is easier than ordering by habit.',
      steps: [
        `Create a 10 to ${Math.max(profile.mealPrepMinutes, 10)} minute fallback using shelf-stable or frozen staples.`,
        'Keep the fallback boring enough to repeat and satisfying enough to prevent grazing.',
        'Tag it as low-cook so the dashboard can compare it against takeout or skipped meals.'
      ],
      matchingConstraints: ['Limited cooking time', 'Late work nights']
    });
  }

  if (profile.constraints.includes('travel-weeks')) {
    suggestions.push({
      id: 'travel-baseline',
      title: 'Travel baseline checklist',
      reason: 'Travel weeks have different constraints, so the plan should preserve a few controllable anchors.',
      steps: [
        'Log travel meals with the travel context instead of comparing them to home routines.',
        'Pick one portable breakfast or snack pattern that fits your dietary preferences.',
        'Track hydration, caffeine, and sleep notes alongside meals for better interpretation.'
      ],
      matchingConstraints: ['Travel weeks']
    });
  }

  if (profile.goals.includes('digestive-comfort') || hasSymptoms) {
    suggestions.push({
      id: 'comfort-observation-week',
      title: 'One-variable observation week',
      reason: 'Symptom notes are most useful when changes are simple and observable. This is not medical advice.',
      steps: [
        'Pick one non-medical variable to observe for seven days, such as meal timing, spicy foods, or large late meals.',
        'Keep entries descriptive rather than diagnostic: what, when, context, and how you felt.',
        'If symptoms are severe, persistent, or concerning, consult a qualified clinician.'
      ],
      matchingConstraints: ['Digestive comfort']
    });
  }

  if (profile.goals.includes('steady-energy')) {
    suggestions.push({
      id: 'energy-baseline-breakfast',
      title: 'Steady-energy breakfast baseline',
      reason: 'A repeatable morning baseline makes afternoon energy comparisons more meaningful.',
      steps: [
        profile.usualBreakfast.trim()
          ? `Start by testing your usual breakfast pattern: ${profile.usualBreakfast.trim()}.`
          : `Choose a simple ${preferences} breakfast with protein, fiber, and hydration.`,
        'Log caffeine separately from the meal if timing changes day to day.',
        'Compare energy scores before changing multiple parts of the routine.'
      ],
      matchingConstraints: ['Steady energy']
    });
  }

  suggestions.push({
    id: 'seven-day-baseline',
    title: 'Seven-day baseline experiment',
    reason: 'The app needs a week of consistent context before its pattern summaries become useful.',
    steps: [
      'Log at least one meal and one energy score per day for the next week.',
      'Use tags for the constraints that matter most this week.',
      'Review the dashboard after seven days and keep only one experiment for the following week.'
    ],
    matchingConstraints: ['Consistent logging']
  });

  return suggestions.slice(0, 6);
}

export function createSeedProfile(now = new Date()): Profile {
  return {
    name: 'Demo user',
    goals: ['steady-energy', 'digestive-comfort', 'training-support', 'consistent-logging'],
    dietaryPreferences: ['dairy-light'],
    constraints: ['catered-lunches', 'early-training', 'social-meals', 'limited-cooking'],
    usualBreakfast: 'oats with berries or eggs when the morning is not rushed',
    mealPrepMinutes: 20,
    disclaimerAccepted: true,
    createdAt: now.toISOString()
  };
}

export function createSeedEntries(anchor = new Date()): JournalEntry[] {
  const at = (daysAgo: number, hour: number, minute = 0) => {
    const date = new Date(anchor);
    date.setHours(hour, minute, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString();
  };

  const rawEntries: JournalEntry[] = [
    {
      id: 'seed-1',
      timestamp: at(6, 8, 15),
      mealText: 'Oats with berries, chia, and coffee before a focused work block',
      tags: ['breakfast'],
      symptoms: '',
      energy: 4,
      trainingNotes: '',
      context: 'home'
    },
    {
      id: 'seed-2',
      timestamp: at(5, 12, 40),
      mealText: 'Catered burrito bowl with chicken, rice, beans, salsa, and chips',
      tags: ['lunch'],
      symptoms: 'felt heavy by late afternoon',
      energy: 2,
      trainingNotes: '',
      context: 'catered-work'
    },
    {
      id: 'seed-3',
      timestamp: at(4, 7, 10),
      mealText: 'Banana and espresso before strength training, tofu rice bowl afterward',
      tags: ['breakfast'],
      symptoms: '',
      energy: 4,
      trainingNotes: '45 minute strength session, felt good after lunch',
      context: 'training'
    },
    {
      id: 'seed-4',
      timestamp: at(3, 20, 30),
      mealText: 'Restaurant dinner with spicy curry, vegetables, rice, and a beer',
      tags: ['dinner'],
      symptoms: 'mild stomach discomfort before bed',
      energy: 3,
      trainingNotes: '',
      context: 'social'
    },
    {
      id: 'seed-5',
      timestamp: at(2, 12, 15),
      mealText: 'Catered salad with salmon, quinoa, greens, and cookie',
      tags: ['lunch'],
      symptoms: '',
      energy: 4,
      trainingNotes: '',
      context: 'catered-work'
    },
    {
      id: 'seed-6',
      timestamp: at(1, 21, 15),
      mealText: 'Late work dinner: frozen vegetable dumplings, edamame, and tea',
      tags: ['low-cook', 'dinner'],
      symptoms: '',
      energy: 3,
      trainingNotes: '',
      context: 'home'
    },
    {
      id: 'seed-7',
      timestamp: at(0, 13, 0),
      mealText: 'Catered Mediterranean plate with lentils, roasted vegetables, rice, and sparkling water',
      tags: ['lunch'],
      symptoms: '',
      energy: 5,
      trainingNotes: '',
      context: 'catered-work'
    }
  ];

  return rawEntries.map((entry) => ({
    ...entry,
    tags: inferTags(entry.mealText, entry.context, entry.tags)
  }));
}

function buildInsights(
  profile: Profile,
  entries: JournalEntry[],
  metrics: JournalAnalysis['metrics'],
  topTags: TagCount[],
  loggingDays: number
): Insight[] {
  const insights: Insight[] = [];
  const lowEnergy = entries.filter((entry) => entry.energy <= 2);
  const cateredEntries = entries.filter((entry) => entry.context === 'catered-work' || entry.tags.includes('catered'));
  const trainingEntries = entries.filter((entry) => entry.context === 'training' || entry.tags.includes('training'));
  const balancedEntries = entries.filter(
    (entry) => entry.tags.includes('protein-rich') && entry.tags.includes('fiber-rich')
  );

  if (entries.length === 0) {
    return [
      {
        id: 'empty-journal',
        title: 'Start with a baseline',
        detail: 'Log a few meals with context and energy before expecting personalized patterns.',
        evidence: 'No journal entries yet.',
        tone: 'neutral'
      }
    ];
  }

  if (loggingDays >= 5) {
    insights.push({
      id: 'logging-consistency',
      title: 'Strong logging coverage',
      detail: 'You have enough recent entries for basic weekly comparisons.',
      evidence: `${loggingDays} of the last 7 days include at least one log.`,
      tone: 'positive'
    });
  } else if (profile.goals.includes('consistent-logging')) {
    insights.push({
      id: 'logging-gap',
      title: 'Logging consistency is the next unlock',
      detail: 'One entry per day is enough to make trend summaries more useful.',
      evidence: `${loggingDays} of the last 7 days include a log.`,
      tone: 'watch'
    });
  }

  if (metrics.averageEnergy >= 4 && entries.length >= 3) {
    insights.push({
      id: 'energy-positive',
      title: 'Energy is trending well',
      detail: 'Recent meals are associated with mostly high energy scores.',
      evidence: `Average recent energy is ${metrics.averageEnergy} out of 5.`,
      tone: 'positive'
    });
  } else if (lowEnergy.length > 0) {
    const lowTags = mostCommonTags(lowEnergy, 3).map((item) => item.tag).join(', ') || 'mixed contexts';
    insights.push({
      id: 'low-energy-context',
      title: 'Low-energy entries have context worth testing',
      detail: 'Use the next week to change one variable at a time rather than overhauling everything.',
      evidence: `${lowEnergy.length} recent low-energy log(s), commonly tagged ${lowTags}.`,
      tone: 'watch'
    });
  }

  if (profile.constraints.includes('catered-lunches') && cateredEntries.length > 0) {
    const cateredAverage = roundOne(average(cateredEntries.map((entry) => entry.energy)));
    insights.push({
      id: 'catered-lunch-pattern',
      title: 'Catered lunches are measurable now',
      detail: 'Keep tagging catered meals so the app can compare plate templates instead of treating lunch as random.',
      evidence: `${cateredEntries.length} catered meal(s), average energy ${cateredAverage || 0} out of 5.`,
      tone: cateredAverage >= 4 ? 'positive' : 'neutral'
    });
  }

  if (trainingEntries.length > 0) {
    const supportedTraining = trainingEntries.filter((entry) => entry.tags.includes('protein-rich')).length;
    insights.push({
      id: 'training-support-pattern',
      title: 'Training meals have a visible support pattern',
      detail: 'Log pre- and post-training meals separately if you want sharper comparisons.',
      evidence: `${supportedTraining} of ${trainingEntries.length} training-context meal(s) include a protein-rich tag.`,
      tone: supportedTraining === trainingEntries.length ? 'positive' : 'neutral'
    });
  }

  const symptomTrigger = symptomTriggerInsight(entries);
  if (symptomTrigger) {
    insights.push(symptomTrigger);
  }

  if (balancedEntries.length >= Math.max(2, Math.ceil(entries.length / 3))) {
    insights.push({
      id: 'balanced-anchor',
      title: 'Protein-plus-fiber anchors are showing up',
      detail: 'These entries can become your comparison baseline for busier days.',
      evidence: `${balancedEntries.length} recent meal(s) include both protein-rich and fiber-rich tags.`,
      tone: 'positive'
    });
  }

  if (topTags.length > 0 && insights.length < 3) {
    insights.push({
      id: 'top-tag-baseline',
      title: 'Top tags define your current baseline',
      detail: 'Use tags consistently for a week before deciding whether a pattern is meaningful.',
      evidence: `Most common tags: ${topTags.map((item) => `${item.tag} (${item.count})`).join(', ')}.`,
      tone: 'neutral'
    });
  }

  return insights.slice(0, 5);
}

function buildDailyLogs(entries: JournalEntry[], anchor: number): DailyLog[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(anchor - (6 - index) * DAY_MS);
    const key = date.toISOString().slice(0, 10);
    const dayEntries = entries.filter((entry) => dayKey(entry.timestamp) === key);

    return {
      key,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      count: dayEntries.length,
      averageEnergy: roundOne(average(dayEntries.map((entry) => entry.energy)))
    };
  });
}

function buildTopTags(entries: JournalEntry[]): TagCount[] {
  return mostCommonTags(entries, 8);
}

function buildGoalProgress(
  profile: Profile,
  entries: JournalEntry[],
  metrics: JournalAnalysis['metrics']
): GoalProgress[] {
  return profile.goals.map((goal) => {
    if (goal === 'consistent-logging') {
      const value = Math.min(100, Math.round((metrics.loggingDays / metrics.daysObserved) * 100));
      return {
        goal,
        label: goalLabels[goal],
        value,
        detail: `${metrics.loggingDays} of ${metrics.daysObserved} recent days logged.`
      };
    }

    if (goal === 'steady-energy') {
      const value = metrics.averageEnergy > 0 ? Math.round((metrics.averageEnergy / 5) * 100) : 0;
      return {
        goal,
        label: goalLabels[goal],
        value,
        detail: metrics.averageEnergy > 0 ? `Average energy is ${metrics.averageEnergy} out of 5.` : 'Needs entries.'
      };
    }

    if (goal === 'digestive-comfort') {
      const symptomFree = entries.length - metrics.symptomEntries;
      const value = entries.length > 0 ? Math.round((symptomFree / entries.length) * 100) : 0;
      return {
        goal,
        label: goalLabels[goal],
        value,
        detail:
          entries.length > 0
            ? `${symptomFree} of ${entries.length} recent entries have no symptom note.`
            : 'Needs symptom/context logs.'
      };
    }

    if (goal === 'training-support') {
      const trainingEntries = entries.filter((entry) => entry.context === 'training' || entry.tags.includes('training'));
      const supported = trainingEntries.filter((entry) => entry.tags.includes('protein-rich')).length;
      const value = trainingEntries.length > 0 ? Math.round((supported / trainingEntries.length) * 100) : 0;
      return {
        goal,
        label: goalLabels[goal],
        value,
        detail:
          trainingEntries.length > 0
            ? `${supported} of ${trainingEntries.length} training entries include protein-rich context.`
            : 'Add training notes to establish a baseline.'
      };
    }

    const balancedEntries = entries.filter(
      (entry) => entry.tags.includes('protein-rich') && entry.tags.includes('fiber-rich')
    );
    const value = entries.length > 0 ? Math.round((balancedEntries.length / entries.length) * 100) : 0;
    return {
      goal,
      label: goalLabels[goal],
      value,
      detail:
        entries.length > 0
          ? `${balancedEntries.length} of ${entries.length} recent meals include protein and fiber tags.`
          : 'Needs meal logs.'
    };
  });
}

function symptomTriggerInsight(entries: JournalEntry[]): Insight | null {
  const symptomEntries = entries.filter((entry) => entry.symptoms.trim().length > 0);
  const triggerTags = ['spicy', 'fried', 'dairy', 'alcohol', 'high-sugar'];
  const counts = triggerTags
    .map((tag) => ({
      tag,
      count: symptomEntries.filter((entry) => entry.tags.includes(tag)).length
    }))
    .sort((a, b) => b.count - a.count);

  const strongest = counts[0];
  if (!strongest || strongest.count === 0) return null;

  return {
    id: 'symptom-context',
    title: 'Symptom notes have a repeated context',
    detail:
      'This does not diagnose a food issue. It highlights a context you may want to observe more carefully or discuss with a clinician if symptoms continue.',
    evidence: `${strongest.count} symptom note(s) also include the ${strongest.tag} tag.`,
    tone: 'watch'
  };
}

function mostCommonTags(entries: JournalEntry[], limit: number): TagCount[] {
  const counts = new Map<string, number>();
  entries.forEach((entry) => {
    entry.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
  });

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

function preferencePhrase(profile: Profile): string {
  if (profile.dietaryPreferences.length === 0) return 'preference-compatible';
  return profile.dietaryPreferences.map((preference) => dietaryPreferenceLabels[preference].toLowerCase()).join(', ');
}

function average(values: number[]): number {
  const valid = values.filter((value) => Number.isFinite(value));
  if (valid.length === 0) return 0;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

function dayKey(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}
