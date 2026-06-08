# Public Implementation Plan

## Clean-Room Scope

This repository implements an original public wellness demo inspired only by public descriptions and observable product categories. It must not copy proprietary source code, private data, trademarks, logos, brand assets, marketing copy, or visual design. All demo data is synthetic and user data stays in the browser by default.

The product is a personalized AI-style food journal analog that helps a user log meals, lifestyle context, goals, and constraints, then receive deterministic pattern summaries and plan suggestions. It is not medical software and does not provide diagnosis, treatment, or medical advice.

## Product Goals

- Let users complete onboarding for wellness goals, dietary preferences, schedule realities, and disclaimers.
- Support natural-language meal logging with tags, timestamps, symptoms, energy, training notes, and editable history.
- Generate transparent rule-based insights without requiring paid AI APIs.
- Produce practical plan suggestions that account for real-life constraints such as catered lunches, training, social meals, travel, limited cooking time, and late work.
- Include synthetic seed data, clear empty states, and local-first persistence.
- Keep the app runnable locally with basic tests and build validation.

## Stack

- Vite + React + TypeScript for a fast local web app.
- Plain CSS for an original responsive interface.
- Browser `localStorage` for demo persistence.
- Vitest for deterministic insight-engine tests.

## Milestones

1. Bootstrap local TypeScript web app structure, scripts, and documentation.
2. Build onboarding with goals, dietary preferences, constraints, and wellness/demo disclaimers.
3. Build journal CRUD with natural-language entries, inferred tags, timestamps, energy, symptoms, training notes, and editable history.
4. Implement deterministic insight and suggestion engine over user-provided entries.
5. Build dashboard for trends, goal progress, generated insights, seed data, and empty states.
6. Add tests for tag inference, analysis, suggestions, and seed data validity.
7. Validate with `npm test` and `npm run build`.
8. If GitHub authentication permits, create public task issues and add them to Project #3.

## Candidate Project Tasks

- Onboarding and wellness disclaimer flow.
- Food journal CRUD and local persistence.
- Deterministic insight engine and personalized suggestions.
- Dashboard, trend visualization, synthetic demo data, and validation tests.

## Non-Goals

- No clinical diagnosis, treatment recommendations, or medical claims.
- No proprietary model integrations or paid API requirements.
- No use of private company data or inaccessible systems.
- No copied branding, logos, copy, layouts, or assets from the referenced company.
