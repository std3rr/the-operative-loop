# The Operative Loop
### From Logic to Consciousness

A browser puzzle game about building a clock, memory and eventually a learning agent from small local operations. The central question is what a player can construct from rules they can inspect.

**Status** · Design and test specifications. The playable application has yet to be implemented in this repository.

## First experiment

Start with a dark point at 0. Connect its inverted output back to itself through a one-step delay. Advance four times. The point should visit `0 → 1 → 0 → 1 → 0`. Use the rising edges to drive a second device. The player has built a clock relative to the simulator's event order.

## Explore the project

- [Agent instructions](AGENTS.md) guide each development session.
- [Roadmap](docs/ROADMAP.md) defines the next playable task and how to verify it.
- [Simulation](docs/SIMULATION.md) defines the logic, visual language and reference traces.
- [Decisions](docs/DECISIONS.md) tracks assumptions and unresolved questions.
- [Media register](assets/README.md) records permission and attribution for each asset.

## Contribute

Pick a small observable behavior. Describe the starting state, action, expected trace and actual trace in the issue or pull request. The first implementation should add local start and test commands here. Until then, check the worked examples by hand using the simulation rules.

The project is public. A code license remains to be chosen. Check individual media terms before reuse.
