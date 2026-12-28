# Simulation and visual grammar

## Time, state and feedback

For the first puzzles use a synchronous discrete model. Read the previous state, compute all next values, then commit them together. A delayed edge stores one bit for one step. A disconnected input holds its last stored bit. Detect and explain feedback paths with no delay before running them.

| Experiment | Rule | Initial state and four updates |
| --- | --- | --- |
| One delayed inverter | q' = NOT q | 0 → 1 → 0 → 1 → 0 |
| Crossed pair | a' = NOT b, b' = NOT a | 01 → 01 → 01 → 01 → 01 |
| Other stable state | same | 10 → 10 → 10 → 10 → 10 |
| Equal initial values | same | 00 → 11 → 00 → 11 → 00 |

The equal-state cycle is a prediction of this update schedule. Physical hardware can behave differently. Write a pair atomically when demonstrating a stored bit. A future local event scheduler needs its own reference traces and a documented tie rule.

## Exact filters

Use input order 00, 01, 10, 11 with A horizontal and B vertical. A gate stores one output per input. The first character corresponds to 00. Fill active corners and show an outline for the current case. Include readable labels independent of color.

| A B | P = OR | Q = NAND | Y = AND(P,Q) |
| --- | --- | --- | --- |
| 00 | 0 | 1 | 0 |
| 01 | 1 | 1 | 1 |
| 10 | 1 | 1 | 1 |
| 11 | 1 | 0 | 0 |

Draw XOR as the band between A + B = 0.5 and A + B = 1.5. Only the four corners are defined by Boolean logic. The band is an illustration.

Distinguish the final gate's **local rule** 0001 in P,Q coordinates from its **effective mask** 0110 in A,B coordinates. For each original row i, look up the last gate at index 2P[i] + Q[i]. A visual intersection works when the last gate is AND and both masks use the same domain.

For three inputs, offer two aligned squares for C = 0 and C = 1. For a full adder the sum mask is 01101001 and carry mask is 00010111 in ascending ABC order. For larger blocks show a selected slice and its fixed inputs. Preserve internal wires when collapsing blocks. A memory block must expose current state, next state and delay.

## Trace and playback

Record the rule version, wiring, initial state, seed where applicable and inputs indexed by tick. Renderers consume the resulting trace. Keep simulation ticks, musical pulses and audio samples separate. Changing playback speed must preserve tick-indexed results. A rising edge is a change from 0 to 1. The initial value alone triggers no sound.
