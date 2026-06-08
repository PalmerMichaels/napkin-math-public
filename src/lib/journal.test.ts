import { describe, expect, it } from 'vitest';
import {
  analyzeJournal,
  createSeedEntries,
  createSeedProfile,
  generateSuggestions,
  inferTags,
  type JournalEntry
} from './journal';

describe('journal rules', () => {
  it('infers context and meal tags from natural language', () => {
    const tags = inferTags('Salmon salad with berries and espresso', 'catered-work', ['lunch']);

    expect(tags).toContain('protein-rich');
    expect(tags).toContain('fiber-rich');
    expect(tags).toContain('caffeine');
    expect(tags).toContain('catered');
    expect(tags).toContain('lunch');
  });

  it('surfaces catered lunch and symptom context insights', () => {
    const profile = createSeedProfile(new Date('2026-06-08T12:00:00Z'));
    const entries: JournalEntry[] = [
      {
        id: 'a',
        timestamp: '2026-06-08T12:30:00.000Z',
        mealText: 'Catered spicy curry with rice and chips',
        tags: inferTags('Catered spicy curry with rice and chips', 'catered-work', ['lunch']),
        symptoms: 'felt uncomfortable later',
        energy: 2,
        trainingNotes: '',
        context: 'catered-work'
      },
      {
        id: 'b',
        timestamp: '2026-06-07T12:30:00.000Z',
        mealText: 'Catered salmon salad with quinoa',
        tags: inferTags('Catered salmon salad with quinoa', 'catered-work', ['lunch']),
        symptoms: '',
        energy: 4,
        trainingNotes: '',
        context: 'catered-work'
      }
    ];

    const analysis = analyzeJournal(profile, entries);

    expect(analysis.insights.some((insight) => insight.id === 'catered-lunch-pattern')).toBe(true);
    expect(analysis.insights.some((insight) => insight.id === 'symptom-context')).toBe(true);
  });

  it('generates suggestions that account for constraints', () => {
    const profile = createSeedProfile(new Date('2026-06-08T12:00:00Z'));
    const entries = createSeedEntries(new Date('2026-06-08T12:00:00Z'));
    const analysis = analyzeJournal(profile, entries);

    const suggestions = generateSuggestions(profile, entries, analysis);

    expect(suggestions.some((suggestion) => suggestion.id === 'catered-lunch-template')).toBe(true);
    expect(suggestions.some((suggestion) => suggestion.id === 'training-day-rhythm')).toBe(true);
    expect(suggestions.length).toBeGreaterThan(2);
  });

  it('keeps seed data synthetic and analyzable', () => {
    const profile = createSeedProfile(new Date('2026-06-08T12:00:00Z'));
    const entries = createSeedEntries(new Date('2026-06-08T12:00:00Z'));
    const analysis = analyzeJournal(profile, entries);

    expect(profile.disclaimerAccepted).toBe(true);
    expect(entries).toHaveLength(7);
    expect(analysis.metrics.totalEntries).toBe(7);
    expect(analysis.topTags.length).toBeGreaterThan(0);
  });
});
