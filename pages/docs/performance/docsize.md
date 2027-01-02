---
keywords: "loro, yjs, automerge, diamond-type, benchmark, document size, crdt"
description: "Benchmark comparison of encoded Loro CRDT document sizes versus Yjs and Automerge across real-world text editing traces, snapshots, and update payloads."
---

# Document Size

In this benchmark, we use the Automerge paper dataset.

Source: https://github.com/automerge/automerge-perf/tree/master/edit-by-index

The dataset consists of:

- 182,315 single-character insertion operations
- 77,463 single-character deletion operations
- A total of 259,778 operations
- 104,852 characters in the final document

### Benchmark Environment

- **Hardware & OS**: Apple M5 Pro (arm64, 64 GB RAM), macOS 27.0.1
- **Toolchain**: `rustc 1.100.1` (`--release`), based on [crdt-bench-native](https://github.com/zxch3n/crdt-bench-native) with crates upgraded to the versions below and `ExportMode::Snapshot` / `ExportMode::all_updates()` / `ExportMode::shallow_snapshot()` measured with optional Deflate compression
- **Date**: 2026-12-26
- **Crate versions**: `loro v1.21.3`, `diamond-types v1.0.0`, `yrs v0.28.2`, `automerge v0.13.0`
- **Units & highlighting**: Sizes are in bytes; smallest size in each row is highlighted in **bold**.

The first line of settings in the table below indicates configurations without
`gc` and `compress` (note that Loro's snapshot format includes built-in LZ4 block compression; the `compress` row applies additional Deflate compression).

| Settings             | loro-snapshot | loro-update | diamond-types | yrs        | automerge |
| -------------------- | ------------: | ----------: | ------------: | ---------: | --------: |
| Default (no options) |        249069 |      255197 |        281042 | **226973** |    292742 |
| gc                   |             x |           x |        203564 | **159921** |         x |
| compress             |        190927 |      114345 |        150723 |  **89188** |    129098 |
| gc & compress        |             x |           x |        106242 |  **69180** |         x |

> The `x` in the table above signifies that the corresponding setting is not supported.

Loro also supports a shallow snapshot encoding format with gc capabilities by truncating the history. For details, see [the doc](/docs/tutorial/encoding).
If truncated from the latest version, the result will be:

| Settings | loro-shallow-snapshot |
| -------- | --------------------- |
| Default  | 63120                 |
| compress | 53900                 |
