import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  analyzeJournal,
  constraintLabels,
  contextLabels,
  createSeedEntries,
  createSeedProfile,
  dietaryPreferenceLabels,
  generateSuggestions,
  goalLabels,
  inferTags,
  splitTags,
  uid,
  type Constraint,
  type DietaryPreference,
  type Goal,
  type JournalAnalysis,
  type JournalEntry,
  type MealContext,
  type Profile,
  type Suggestion
} from './lib/journal';

const PROFILE_KEY = 'everyday-fuel-journal-profile-v1';
const ENTRIES_KEY = 'everyday-fuel-journal-entries-v1';

const goalOptions = Object.entries(goalLabels).map(([value, label]) => ({ value: value as Goal, label }));
const preferenceOptions = Object.entries(dietaryPreferenceLabels).map(([value, label]) => ({
  value: value as DietaryPreference,
  label
}));
const constraintOptions = Object.entries(constraintLabels).map(([value, label]) => ({
  value: value as Constraint,
  label
}));
const contextOptions = Object.entries(contextLabels).map(([value, label]) => ({ value: value as MealContext, label }));

interface EntryFormState {
  timestamp: string;
  mealText: string;
  tags: string;
  symptoms: string;
  energy: number;
  trainingNotes: string;
  context: MealContext;
}

export default function App() {
  const [profile, setProfile] = useLocalState<Profile | null>(PROFILE_KEY, null);
  const [entries, setEntries] = useLocalState<JournalEntry[]>(ENTRIES_KEY, []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingEntry = entries.find((entry) => entry.id === editingId) ?? null;
  const analysis = useMemo(() => (profile ? analyzeJournal(profile, entries) : null), [profile, entries]);
  const suggestions = useMemo(
    () => (profile && analysis ? generateSuggestions(profile, entries, analysis) : []),
    [profile, entries, analysis]
  );

  const saveEntry = (entry: JournalEntry) => {
    setEntries((current) => {
      if (current.some((item) => item.id === entry.id)) {
        return current.map((item) => (item.id === entry.id ? entry : item));
      }
      return [entry, ...current];
    });
    setEditingId(null);
  };

  const deleteEntry = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const loadDemo = () => {
    setProfile(createSeedProfile());
    setEntries(createSeedEntries());
    setEditingId(null);
  };

  const clearLocalData = () => {
    setProfile(null);
    setEntries([]);
    setEditingId(null);
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Clean-room public wellness demo</p>
          <h1>Everyday Fuel Journal</h1>
          <p>
            Log meals, life context, and energy in plain language. The app turns your own entries into transparent
            rule-based insights and practical next-week experiments.
          </p>
          <div className="hero-actions">
            <a className="button primary" href="#journal">
              Log a meal
            </a>
            <button className="button secondary" type="button" onClick={loadDemo}>
              Load demo data
            </button>
            <button className="button ghost" type="button" onClick={clearLocalData}>
              Clear local data
            </button>
          </div>
        </div>
        <WellnessNotice compact />
      </header>

      {!profile ? (
        <main className="main-grid onboarding-grid">
          <section className="panel emphasis-panel">
            <p className="eyebrow">Start here</p>
            <h2>Build a profile for useful constraints</h2>
            <p>
              Suggestions work best when the app knows what real life looks like: catered lunches, early training,
              social dinners, travel, budget, cooking time, and preference boundaries.
            </p>
            <div className="empty-state">
              <strong>No profile yet.</strong>
              <span>Complete onboarding or load synthetic demo data to explore the dashboard.</span>
            </div>
          </section>
          <OnboardingForm onSave={setProfile} />
        </main>
      ) : (
        <main className="main-stack">
          <Dashboard profile={profile} analysis={analysis!} entries={entries} />

          <section className="workspace-grid" id="journal">
            <JournalForm entry={editingEntry} onSave={saveEntry} onCancel={() => setEditingId(null)} />
            <EntryHistory entries={entries} onEdit={setEditingId} onDelete={deleteEntry} />
          </section>

          <PlanBoard suggestions={suggestions} />

          <section className="panel" id="profile">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Profile</p>
                <h2>Adjust onboarding</h2>
              </div>
              <span className="pill">Saved locally</span>
            </div>
            <OnboardingForm profile={profile} onSave={setProfile} compact />
          </section>
        </main>
      )}
    </div>
  );
}

function Dashboard({ profile, analysis, entries }: { profile: Profile; analysis: JournalAnalysis; entries: JournalEntry[] }) {
  const maxCount = Math.max(1, ...analysis.dailyLogs.map((day) => day.count));

  return (
    <section className="panel dashboard" id="dashboard">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h2>{profile.name ? `${profile.name}'s patterns` : 'Your patterns'}</h2>
        </div>
        <span className="pill">{analysis.metrics.totalEntries} entries</span>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state roomy">
          <strong>No meals logged yet.</strong>
          <span>Start with one natural-language entry or load demo data to see synthetic trends.</span>
        </div>
      ) : (
        <>
          <div className="metric-grid">
            <MetricCard label="Average energy" value={analysis.metrics.averageEnergy || 'N/A'} suffix="/5" />
            <MetricCard label="High-energy entries" value={analysis.metrics.highEnergyRate} suffix="%" />
            <MetricCard label="Days logged" value={`${analysis.metrics.loggingDays}/${analysis.metrics.daysObserved}`} />
            <MetricCard label="Symptom notes" value={analysis.metrics.symptomEntries} />
          </div>

          <div className="dashboard-grid">
            <div className="trend-card">
              <h3>Recent logging rhythm</h3>
              <div className="bars" aria-label="Seven-day journal activity">
                {analysis.dailyLogs.map((day) => (
                  <div className="bar-column" key={day.key}>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ height: `${Math.max(8, (day.count / maxCount) * 100)}%` }}
                        title={`${day.count} entries, average energy ${day.averageEnergy || 'N/A'}`}
                      />
                    </div>
                    <span>{day.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="trend-card">
              <h3>Goal progress</h3>
              <div className="progress-list">
                {analysis.goalProgress.map((goal) => (
                  <div className="progress-row" key={goal.goal}>
                    <div>
                      <strong>{goal.label}</strong>
                      <span>{goal.detail}</span>
                    </div>
                    <div className="progress-track" aria-label={`${goal.label} ${goal.value}%`}>
                      <div className="progress-fill" style={{ width: `${goal.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dashboard-grid insights-grid">
            <div className="trend-card">
              <h3>Generated insights</h3>
              <div className="insight-list">
                {analysis.insights.map((insight) => (
                  <article className={`insight-card ${insight.tone}`} key={insight.id}>
                    <span className="insight-tone">{insight.tone}</span>
                    <h4>{insight.title}</h4>
                    <p>{insight.detail}</p>
                    <small>{insight.evidence}</small>
                  </article>
                ))}
              </div>
            </div>

            <div className="trend-card">
              <h3>Top tags</h3>
              {analysis.topTags.length === 0 ? (
                <p className="muted">Tags appear after you log meals.</p>
              ) : (
                <div className="tag-cloud">
                  {analysis.topTags.map((item) => (
                    <span className="tag" key={item.tag}>
                      {item.tag} <strong>{item.count}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function JournalForm({
  entry,
  onSave,
  onCancel
}: {
  entry: JournalEntry | null;
  onSave: (entry: JournalEntry) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<EntryFormState>(() => entryToForm(entry));

  useEffect(() => {
    setForm(entryToForm(entry));
  }, [entry]);

  const update = <Key extends keyof EntryFormState>(key: Key, value: EntryFormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const mealText = form.mealText.trim();
    if (!mealText) return;

    const tags = inferTags(mealText, form.context, splitTags(form.tags));
    onSave({
      id: entry?.id ?? uid(),
      timestamp: fromDatetimeLocal(form.timestamp),
      mealText,
      tags,
      symptoms: form.symptoms.trim(),
      energy: form.energy,
      trainingNotes: form.trainingNotes.trim(),
      context: form.context
    });
    setForm(entryToForm(null));
  };

  return (
    <section className="panel form-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Journal</p>
          <h2>{entry ? 'Edit meal entry' : 'Log a meal'}</h2>
        </div>
        {entry ? <span className="pill">Editing</span> : <span className="pill">Natural language</span>}
      </div>

      <form className="stacked-form" onSubmit={submit}>
        <label>
          Meal or lifestyle note
          <textarea
            required
            rows={5}
            value={form.mealText}
            onChange={(event) => update('mealText', event.target.value)}
            placeholder="Example: Catered lunch with salmon, rice, greens, cookie, and coffee. Energy dipped at 3pm."
          />
        </label>

        <div className="form-row">
          <label>
            Time
            <input
              type="datetime-local"
              value={form.timestamp}
              onChange={(event) => update('timestamp', event.target.value)}
            />
          </label>
          <label>
            Context
            <select value={form.context} onChange={(event) => update('context', event.target.value as MealContext)}>
              {contextOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            Energy after meal
            <select value={form.energy} onChange={(event) => update('energy', Number(event.target.value))}>
              <option value={1}>1 - very low</option>
              <option value={2}>2 - low</option>
              <option value={3}>3 - steady</option>
              <option value={4}>4 - good</option>
              <option value={5}>5 - high</option>
            </select>
          </label>
          <label>
            Tags
            <input
              value={form.tags}
              onChange={(event) => update('tags', event.target.value)}
              placeholder="lunch, low-cook, late"
            />
          </label>
        </div>

        <label>
          Symptoms or body notes
          <textarea
            rows={3}
            value={form.symptoms}
            onChange={(event) => update('symptoms', event.target.value)}
            placeholder="Optional. Keep this descriptive, not diagnostic."
          />
        </label>

        <label>
          Training or lifestyle notes
          <textarea
            rows={3}
            value={form.trainingNotes}
            onChange={(event) => update('trainingNotes', event.target.value)}
            placeholder="Optional. Training, sleep, stress, travel, or schedule context."
          />
        </label>

        <div className="form-actions">
          <button className="button primary" type="submit">
            {entry ? 'Save changes' : 'Add entry'}
          </button>
          {entry ? (
            <button className="button ghost" type="button" onClick={onCancel}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function EntryHistory({
  entries,
  onEdit,
  onDelete
}: {
  entries: JournalEntry[];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const sorted = [...entries].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return (
    <section className="panel history-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">History</p>
          <h2>Editable entries</h2>
        </div>
        <span className="pill">{entries.length} saved</span>
      </div>

      {sorted.length === 0 ? (
        <div className="empty-state">
          <strong>No entries yet.</strong>
          <span>Your logged meals will appear here with edit controls.</span>
        </div>
      ) : (
        <div className="entry-list">
          {sorted.map((entry) => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-meta">
                <span>{formatDate(entry.timestamp)}</span>
                <span>{contextLabels[entry.context]}</span>
                <span>Energy {entry.energy}/5</span>
              </div>
              <p>{entry.mealText}</p>
              {entry.symptoms ? <small>Body notes: {entry.symptoms}</small> : null}
              {entry.trainingNotes ? <small>Training/context: {entry.trainingNotes}</small> : null}
              <div className="tag-cloud compact-tags">
                {entry.tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <div className="entry-actions">
                <button className="text-button" type="button" onClick={() => onEdit(entry.id)}>
                  Edit
                </button>
                <button className="text-button danger" type="button" onClick={() => onDelete(entry.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function PlanBoard({ suggestions }: { suggestions: Suggestion[] }) {
  return (
    <section className="panel" id="plan">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Plan</p>
          <h2>Personalized next experiments</h2>
        </div>
        <span className="pill">Rule-based</span>
      </div>

      <div className="suggestion-grid">
        {suggestions.map((suggestion) => (
          <article className="suggestion-card" key={suggestion.id}>
            <div className="tag-cloud compact-tags">
              {suggestion.matchingConstraints.map((constraint) => (
                <span className="tag soft" key={constraint}>
                  {constraint}
                </span>
              ))}
            </div>
            <h3>{suggestion.title}</h3>
            <p>{suggestion.reason}</p>
            <ol>
              {suggestion.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  );
}

function OnboardingForm({
  profile,
  onSave,
  compact = false
}: {
  profile?: Profile;
  onSave: (profile: Profile) => void;
  compact?: boolean;
}) {
  const [name, setName] = useState(profile?.name ?? '');
  const [goals, setGoals] = useState<Goal[]>(profile?.goals ?? ['steady-energy']);
  const [dietaryPreferences, setDietaryPreferences] = useState<DietaryPreference[]>(profile?.dietaryPreferences ?? []);
  const [constraints, setConstraints] = useState<Constraint[]>(profile?.constraints ?? ['catered-lunches']);
  const [usualBreakfast, setUsualBreakfast] = useState(profile?.usualBreakfast ?? '');
  const [mealPrepMinutes, setMealPrepMinutes] = useState(profile?.mealPrepMinutes ?? 20);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(profile?.disclaimerAccepted ?? false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setGoals(profile.goals);
    setDietaryPreferences(profile.dietaryPreferences);
    setConstraints(profile.constraints);
    setUsualBreakfast(profile.usualBreakfast);
    setMealPrepMinutes(profile.mealPrepMinutes);
    setDisclaimerAccepted(profile.disclaimerAccepted);
  }, [profile]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!disclaimerAccepted || goals.length === 0) return;

    onSave({
      name: name.trim(),
      goals,
      dietaryPreferences,
      constraints,
      usualBreakfast: usualBreakfast.trim(),
      mealPrepMinutes,
      disclaimerAccepted,
      createdAt: profile?.createdAt ?? new Date().toISOString()
    });
  };

  return (
    <section className={compact ? 'onboarding-compact' : 'panel form-panel'}>
      {!compact ? (
        <div className="section-heading">
          <div>
            <p className="eyebrow">Onboarding</p>
            <h2>Your goals and constraints</h2>
          </div>
        </div>
      ) : null}

      <form className="stacked-form" onSubmit={submit}>
        <label>
          Name or nickname
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Optional" />
        </label>

        <fieldset>
          <legend>Goals</legend>
          <ToggleGrid options={goalOptions} selected={goals} onChange={setGoals} />
        </fieldset>

        <fieldset>
          <legend>Dietary preferences</legend>
          <ToggleGrid options={preferenceOptions} selected={dietaryPreferences} onChange={setDietaryPreferences} />
        </fieldset>

        <fieldset>
          <legend>Schedule and lifestyle constraints</legend>
          <ToggleGrid options={constraintOptions} selected={constraints} onChange={setConstraints} />
        </fieldset>

        <div className="form-row">
          <label>
            Usual breakfast pattern
            <input
              value={usualBreakfast}
              onChange={(event) => setUsualBreakfast(event.target.value)}
              placeholder="Optional baseline, not a prescription"
            />
          </label>
          <label>
            Realistic meal prep minutes
            <input
              type="number"
              min={0}
              max={180}
              value={mealPrepMinutes}
              onChange={(event) => setMealPrepMinutes(Number(event.target.value))}
            />
          </label>
        </div>

        <WellnessNotice />

        <label className="checkbox-row disclaimer-check">
          <input
            type="checkbox"
            checked={disclaimerAccepted}
            onChange={(event) => setDisclaimerAccepted(event.target.checked)}
          />
          <span>I understand this is a wellness demo and not medical advice.</span>
        </label>

        <button className="button primary" type="submit" disabled={!disclaimerAccepted || goals.length === 0}>
          {profile ? 'Save profile' : 'Create profile'}
        </button>
      </form>
    </section>
  );
}

function WellnessNotice({ compact = false }: { compact?: boolean }) {
  return (
    <aside className={compact ? 'notice-card compact-notice' : 'notice-card'}>
      <strong>Wellness demo disclaimer</strong>
      <span>
        This app summarizes user-provided food and lifestyle notes for reflection. It does not diagnose, treat,
        prevent, or cure medical conditions and is not a substitute for professional care.
      </span>
    </aside>
  );
}

function ToggleGrid<T extends string>({
  options,
  selected,
  onChange
}: {
  options: Array<{ value: T; label: string }>;
  selected: T[];
  onChange: (value: T[]) => void;
}) {
  const toggle = (value: T) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  return (
    <div className="toggle-grid">
      {options.map((option) => (
        <label className={selected.includes(option.value) ? 'toggle-pill selected' : 'toggle-pill'} key={option.value}>
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            onChange={() => toggle(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function MetricCard({ label, value, suffix = '' }: { label: string; value: string | number; suffix?: string }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>
        {value}
        {suffix}
      </strong>
    </article>
  );
}

function useLocalState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? (JSON.parse(stored) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue] as const;
}

function entryToForm(entry: JournalEntry | null): EntryFormState {
  return {
    timestamp: toDatetimeLocal(entry?.timestamp),
    mealText: entry?.mealText ?? '',
    tags: entry?.tags.join(', ') ?? '',
    symptoms: entry?.symptoms ?? '',
    energy: entry?.energy ?? 3,
    trainingNotes: entry?.trainingNotes ?? '',
    context: entry?.context ?? 'home'
  };
}

function toDatetimeLocal(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function fromDatetimeLocal(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(iso));
}
