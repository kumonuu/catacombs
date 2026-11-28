import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStatusEffect,
  updateStatusEffects,
  ActiveStatusEffect,
  StaggerState,
  calculateStaggerThreshold,
  applyStaggerDamage,
  updateStagger,
} from './rules.ts';

describe('Status Effects and Stagger Mechanics', () => {
  it('applies poison and deals damage over time ticks', () => {
    let effects: ActiveStatusEffect[] = [];
    effects = applyStatusEffect(effects, 'poison', 3.0, 'Venomous Scorpion');
    assert.equal(effects.length, 1);
    assert.equal(effects[0].type, 'poison');

    // Simulate 0.6 seconds passing
    const res = updateStatusEffects(effects, 0.6);
    assert.equal(res.damageToDeal, 4, 'Poison should deal 4 damage on tick');
    assert.ok(res.effectTriggers.includes('poison'));
    assert.ok(res.remainingEffects.length === 1);
  });

  it('paralysis slows player speed by 60% and disables dashing', () => {
    let effects: ActiveStatusEffect[] = [];
    effects = applyStatusEffect(effects, 'paralysis', 2.5, 'Glowworm');

    const res = updateStatusEffects(effects, 0.1);
    assert.equal(res.speedMultiplier, 0.4, 'Speed should be reduced by 60% (multiplier 0.4)');
    assert.equal(res.canDash, false, 'Dash should be disabled during paralysis');
    assert.equal(res.canAct, true, 'Player can still bite or spit during paralysis');
  });

  it('sleep immobilizes player and prevents actions', () => {
    let effects: ActiveStatusEffect[] = [];
    effects = applyStatusEffect(effects, 'sleep', 2.0, 'Sorrowful Soul');

    const res = updateStatusEffects(effects, 0.1);
    assert.equal(res.canAct, false, 'Player cannot attack or spit while asleep');
    assert.equal(res.canDash, false, 'Player cannot dash while asleep');
    assert.equal(res.speedMultiplier, 0.0, 'Player cannot move while asleep');
  });

  it('burn applies rapid tick damage', () => {
    let effects: ActiveStatusEffect[] = [];
    effects = applyStatusEffect(effects, 'burn', 2.0, 'Bone Lich');

    const res = updateStatusEffects(effects, 0.55);
    assert.equal(res.damageToDeal, 6, 'Burn should deal 6 damage per tick');
    assert.ok(res.effectTriggers.includes('burn'));
  });

  it('enemy stagger accumulates and triggers staggered state upon reaching threshold', () => {
    const threshold = calculateStaggerThreshold('skel_juggernaut', 1);
    assert.ok(threshold >= 65, 'Juggernaut has high stagger threshold');

    let state: StaggerState = {
      currentStagger: 0,
      maxStagger: threshold,
      isStaggered: false,
      staggerTimer: 0,
    };

    // Deal minor stagger
    const hit1 = applyStaggerDamage(state, 30);
    assert.equal(hit1.justStaggered, false);
    assert.equal(hit1.updatedState.isStaggered, false);
    assert.equal(hit1.updatedState.currentStagger, 30);

    // Deal heavy hit exceeding threshold
    const hit2 = applyStaggerDamage(hit1.updatedState, 45);
    assert.equal(hit2.justStaggered, true, 'Heavy blow should stagger the enemy');
    assert.equal(hit2.updatedState.isStaggered, true);
    assert.equal(hit2.updatedState.staggerTimer, 2.0);

    // Update stagger: timer counts down
    const recovered = updateStagger(hit2.updatedState, 2.1);
    assert.equal(recovered.isStaggered, false, 'Enemy should recover after stagger timer expires');
    assert.equal(recovered.currentStagger, 0, 'Stagger meter resets on recovery');
  });
});
