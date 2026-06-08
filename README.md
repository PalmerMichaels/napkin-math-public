# Everyday Fuel Journal

An original clean-room public implementation of a personalized food and lifestyle journal. The app helps users log meals, context, goals, and constraints, then generates transparent rule-based insights and practical plan suggestions.

This is a wellness demo only. It is not medical software and does not provide diagnosis, treatment, or medical advice. If symptoms are persistent, severe, or concerning, consult a qualified clinician.

## Features

- Onboarding for goals, dietary preferences, schedule constraints, and disclaimers.
- Natural-language meal journal with timestamps, tags, energy, symptoms, training notes, and context.
- Editable entry history with local browser persistence.
- Deterministic insight engine with transparent evidence and no paid API requirement.
- Personalized plan suggestions that account for catered lunches, training, social meals, travel, late work, budget, and cooking constraints.
- Dashboard for trends, goal progress, top tags, and generated insights.
- Synthetic demo data and empty states.
- Unit tests for the rule engine.

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Validate

```bash
npm test
npm run build
```

## Data

The app stores demo/user-entered data in browser `localStorage`. Use the in-app clear button to remove local demo data.
