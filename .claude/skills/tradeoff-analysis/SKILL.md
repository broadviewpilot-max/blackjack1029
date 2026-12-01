---
name: tradeoff-analysis
description: Structured option comparison with explicit criteria and a recommendation. Use when choosing between approaches, such as Deck of Cards API vs local shoe, browser vs Netlify Function, or building vs adopting a library component.
---

# Trade-off analysis

## Procedure
1. **State the decision** in one sentence and the deadline (what depends on it).
2. **List constraints** that eliminate options (Netlify only, play money, free-tier limits, accessibility, licenses).
3. **Pick 4-6 criteria** and weight them High/Med/Low. Typical: reliability, complexity, performance, cost, licensing, testability, learning value, reversibility.
4. **Score options** 1-5 per criterion with a one-line reason each. Mark each reason [confirmed], [assumption], or [unknown].
5. **Sensitivity check:** which unknown, if it turned out badly, flips the answer? Say how to test it cheaply.
6. **Recommend** one option, state the runner-up, and say what would change your mind.

## Output
| Criterion (weight) | Option A | Option B |
|---|---|---|
| ... | score: reason | score: reason |

Then: **Recommendation**, **Why**, **Risks**, **How to reverse**.

## Worked starting point for this project
Deck API (hosted, 6 decks, client-held hands) vs local shoe: the API gives realism and a REST-integration showcase but adds a third-party dependency with no published rate limit or SLA; a local shoe gives reliability and offline play. See `docs/deck-of-cards-api.md`. A hybrid (API primary, local fallback) is the usual middle path; cost is extra code and tests.

## Avoid
False precision, hiding a weak assumption inside a score, and recommending without naming the cost.
