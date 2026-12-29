# BE-2 · Delegation and reload regression plan

**Scope.** Review branch beacon/batch-1, based on 94814cab58380f58e8b38f8da18a33f04f2441a4. Run `node tests/beacon-reload.test.mjs` from the repository root. Node 24.22.3, offline, synthetic campaign from tests/attackFixture.mjs, seed 678. No private save or production edits.

## State flow at the base revision

- [state.js](../game/js/state.js#L284) keeps serialized district order in migration 4. packState (309) omits transient effects, serializes JSON and normally compresses it. unpackState (317) reads compressed or plain JSON. Restore through [makeG](../game/js/sim.js#L92) so migration, wars and fronts are initialized before comparisons.
- [setOperationLevel](../game/js/assault.js#L291) clears a matching manual priority when handing a tactical attack back to operational control. The current march continues. [operationHolds](../game/js/operationControl.js#L11) looks up the active record by destination, owner and army ID. Tactical authority or a held review suppresses new automatic assignments in [maneuver](../game/js/territory.js#L345).
- [controlEvent](../game/js/operationControl.js#L17) detects supply below 35% after contact and loss checks. [checkAssaults](../game/js/assault.js#L209) invokes reviewControl (319). A pending hold becomes effective at its deadline. [localSupplyConnection](../game/js/supply.js#L93) derives gate and depot access. The separate dailySupply update (110) recalculates army supply. The new test sets supply explicitly and does not simulate an economy day.
- [initFronts](../game/js/territory.js#L248) calls refreshSites (200) and reconcile (274) for existing fronts. District identity and current control matter. Losing the required gate invalidates the hold. [tickFronts](../game/js/territory.js#L435) evaluates presence, fighting and control before requesting transfer at holdHours (15). City timers count uninterrupted hours. Legacy weighted fronts have different rules.

## Reproduction and observed results

| Checkpoint | Verification | Result |
|---|---|---|
| Authorized movement | Preserve strategic path, progress, owner and tactical authority through pack, unpack and makeG. | Passed |
| Active city march | Stage an uncontested city with a real assault record. Preserve the district order, manual priority and 25% march progress on reload. Delegate and verify only priority clears. | Passed |
| Supply review | At 34% supply compare the original and restored worlds immediately before and at the six-hour deadline. Recheck the held state after another reload. | Passed |
| Capture | Stage one remaining hour with a stationary holder. Compare the transfer callback on the next local tick in both worlds. The spy records the request without changing ownership. | Passed |
| Lost gate | Branch from the restored save. Return the gate to its defender while the attacker stands in the city. External connection falls from 1 to 0.25, the timer resets and no transfer occurs. Reload again. | Passed |

No reload failure reproduced in these cases. The timer setup and partial march are controlled inputs. The fixture advances the alert clock independently of the local resolver. A 0.25 connection is a supply multiplier, not an immediate change to army stock. The city timer uses stationary readiness with a floor of 0.35. A low-supply alert alone does not establish that capture must stop.

## Remaining checks before B4 sign-off

1. Run uninterrupted and restored copies from just before an economy day through a real supply change. Compare daily stock, orders, review deadlines, fuel, ammunition and actual transfer events.
2. Exercise tactical handoff during a contested crossing with another front delegated. Verify one alert and no duplicate support assignments across reconnect. Include a capital, a legacy front and an expired operation.
3. Compare identical orders and knowledge through the proposed quick and direct command interfaces. Check both directions of switching and the phone UI. The current authority-level test alone cannot certify these features.

If a mismatch appears, record the base commit, seed, first divergent tick, army ID, district keys, before and after values and the smallest reproducer. Keep live publication and browser checks separate from these Node results.
