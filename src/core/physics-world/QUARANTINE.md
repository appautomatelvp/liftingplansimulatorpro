# QUARANTINE — experimental physics backends

**Status:** Not wired into the live UI step loop (see ADR-003).

Live dynamics: `src/sim/physics/*` (XPBD).

This folder (`PhysicsWorldManager`, Rapier/Cannon backends, FixedStepLoop) is kept for:

- Isolated unit experiments
- Future optional dual-solver feature flag (`runtime.flags.experimentalPhysicsWorld`)

Do **not** instantiate from `bootSimulator` / `attachSimBundle` without an ADR update.

## ADR-004 — Opt-In Unified Physics Mode (Founder Approved 2026-12-01)
`RiggingMultibodyBridge` (backed by `RapierBackend` WASM with CCD & `FixedStepLoop` substeps=6) may be instantiated lazily ONLY when the user explicitly toggles **Unified Physics Mode** or inside isolated Vitest Golden Tests (`test/unified_multibody_physics.test.js`). Default startup remains 100% backward-compatible.
