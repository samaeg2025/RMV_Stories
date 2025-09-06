import { describe, it, expect, beforeEach } from 'vitest';
import { MatchEngine } from './matchEngine';
import { Character } from '../../types';

describe('MatchEngine', () => {
  let characterA: Character;
  let characterB: Character;

  beforeEach(() => {
    characterA = { id: '1', name: 'Wrestler A' };
    characterB = { id: '2', name: 'Wrestler B' };
  });

  describe('passiveRegen', () => {
    it('should not regenerate HP if health is 0', () => {
      const engine = new MatchEngine(characterA, characterB);
      let snapshot = engine.snapshot();
      snapshot.wrestlers[0].hp = 0;
      snapshot.wrestlers[0].isKO = true;

      // Manually setting state for this test since passiveRegen is private
      (engine as any).state = snapshot;

      engine.tick(1000);
      snapshot = engine.snapshot();

      expect(snapshot.wrestlers[0].hp).toBe(0);
    });

    it('should regenerate HP when below 25% max HP and not 0', () => {
      const engine = new MatchEngine(characterA, characterB);
      let snapshot = engine.snapshot();
      snapshot.wrestlers[0].hp = 10; // Below 25% of 100

      (engine as any).state = snapshot;

      engine.tick(1000);
      snapshot = engine.snapshot();

      expect(snapshot.wrestlers[0].hp).toBeGreaterThan(10);
    });

    it('should not regenerate HP when above 25% max HP', () => {
      const engine = new MatchEngine(characterA, characterB);
      let snapshot = engine.snapshot();
      snapshot.wrestlers[0].hp = 30; // Above 25% of 100

      (engine as any).state = snapshot;

      engine.tick(1000);
      snapshot = engine.snapshot();

      expect(snapshot.wrestlers[0].hp).toBe(30);
    });
  });
});
