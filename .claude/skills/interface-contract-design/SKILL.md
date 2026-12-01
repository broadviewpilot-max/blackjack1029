---
name: interface-contract-design
description: How to define typed contracts between modules (game engine, API client, UI, state) so agents can build in parallel. Use when splitting work across Game Logic, API Integration, and Frontend agents.
---

# Interface contract design

## Principles
- **Pure core, impure edges.** The game engine is pure (no network, UI, or storage). The API client and storage are adapters. The UI calls the engine and adapters.
- **Small, typed, serializable.** Plain objects and string-literal unions; no classes crossing a boundary.
- **Own the card type.** The engine uses its own `Card` type; the API client maps API responses to it (so API quirks never leak).
- **Errors are values** at boundaries: a `Result` type or a closed error union, never thrown strings.

## Example contracts (TypeScript-style; illustrative, adjust in an ADR)
```ts
type Suit = 'S' | 'H' | 'D' | 'C';
type Rank = 'A'|'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K';
interface Card { code: string; rank: Rank; suit: Suit; image: string; imageSvg?: string }

interface ShoeProvider {                 // implemented by the API client and the local shoe
  draw(count: number): Promise<Result<Card[], ShoeError>>;
  reshuffle(): Promise<Result<void, ShoeError>>;
  remaining(): number;
}
type ShoeError = 'network' | 'timeout' | 'expired-deck' | 'bad-response' | 'exhausted';

interface Engine {                        // pure
  newRound(cfg: RuleConfig, bankroll: number, bet: number): RoundState;
  apply(state: RoundState, action: Action, drawn?: Card[]): RoundState;
  legalActions(state: RoundState): Action[];
}
```

## Deliverables
1. A contract doc in `docs/architecture.md` (or the ADR).
2. A list of **who implements and who consumes** each interface.
3. Fixtures both sides can use: sample API responses and sample states.
4. A versioning note: a changed contract goes back through the Architect.

## Check
Can Game Logic and API Integration build and test their halves without waiting for each other? If not, the boundary is wrong.
