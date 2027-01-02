---
keywords: "loro, yjs, automerge, benchmark, memory, crdt"
description: "CRDT performance benchmarks comparing Loro against Yjs and Automerge across real-world editing traces, document load time, memory usage, and merge speed."
---

# JS/WASM Benchmarks

> The primary role of these benchmarks should be to serve as indicators of the absence of performance pitfalls rather than as measures of which project is superior. This is because different projects consistently make different trade-offs. It is inaccurate to claim that Project A is superior to Project B simply because A performs better in certain benchmarks, while Project B may excel in other areas by a significant margin.

The benchmark is based on the [crdt-benchmarks](https://github.com/zxch3n/crdt-benchmarks) repo (with dependencies upgraded to the versions listed in the table below, and `ywasm`'s factory adapted to `0.28.2`'s `on('updateV2', ...)` and `beginTransaction()` APIs).

### Benchmark Environment

- **Hardware**: Apple M5 Pro (18-core CPU, arm64), 64 GB RAM
- **OS**: macOS 27.0.1
- **Runtime**: Node.js (v24.22.1 / v20.20.2, executed with `--expose-gc`, sequential runs per library to avoid CPU contention)
- **Date**: 2026-12-26
- **Units & highlighting**: All timings are in milliseconds (`ms`) and sizes are in `bytes`; lower is better, with the best result in each row highlighted in **bold**.

### Notes

- `@automerge/automerge` v3 (`3.6.0`) bundles its WebAssembly core directly (replacing the legacy standalone `@automerge/automerge-wasm` package).
- Automerge can perform the `B4` benchmark significantly faster if all changes are applied within a single `change` transaction. However, our benchmarks test individual edits that generate individual update events as this more closely simulates actual user behavior.
- Note that `parseTime` is higher with `automerge` and `loro` when the initial document is not empty (e.g. when syncing content from a remote server).
- Loro and Automerge store a complete DAG of editing history for each keystroke, while Yjs/Ywasm require additional storage for a Version Vector + Delete Set for each version saved, which incurs extra overhead beyond the document size reported.
- `ywasm` skips `B4x100`, `C1.1`, and `C1.2` due to excessive runtime; `automerge` skips `B4x100`.

<details>
<summary>Benchmark setup</summary>

#### B1: No conflicts

Simulate two clients. One client modifies a text object and sends update
messages to the other client. We measure the time to perform the task (`time`),
the amount of data exchanged (`avgUpdateSize`), the size of the encoded document
after the task is performed (`docSize`), and the time to parse, load, and verify
the encoded document (`parseTime`, which includes GC and equality checks in the
benchmark harness).

#### B2: Two users syncing edits

Simulate two clients. Both start with a synced text object containing 100
characters. Each client modifies the text object in a transaction and syncs
updates to the other client. We measure the total run time (`time`), the size of
the update messages (`updateSize`), the size of the encoded document after the
task is performed (`docSize`), and the parse/load/verify time (`parseTime`).
Note: in the upstream `crdt-benchmarks` harness (`b2.js`), client 1's updates
are delivered to client 2 before client 2 runs its transaction, so this measures
sequential sync rather than offline-branch divergence.

#### B3: Many conflicts

Simulate `20 × floor(√N)` (1,540 for `N = 6000`) concurrent clients writing
independently, then merging all updates into a single receiver. We measure the
time for the receiver to apply all updates and verify the result (`time`), the
total size of the update messages (`updateSize`), the size of the encoded
document (`docSize`), and the parse/load/verify time (`parseTime`).

#### B4: Real-world editing dataset

Replay a real-world editing dataset. This dataset contains the
character-by-character editing trace of a large-ish text document, the LaTeX
source of this paper: https://arxiv.org/abs/1608.03960

Source: https://github.com/automerge/automerge-perf/tree/master/edit-by-index

- 182,315 single-character insertion operations
- 77,463 single-character deletion operations
- 259,778 operations totally
- 104,852 characters in the final document

We simulate one client replaying all changes (discarding emitted updates via a
no-op handler). We measure the time to replay the changes (`time`), the time to
encode the document (`encodeTime`), the size of the encoded document (`docSize`),
and the time to parse, load, and verify the encoded document (`parseTime`).

##### [B4 x 100] Real-world editing dataset 100 times

Replay the [B4] dataset one hundred times. The final document has a size of over
10 million characters. As comparison, the book "Game of Thrones: A Song of Ice
and Fire" is only 1.6 million characters long (including whitespace).

- 18,231,500 single-character insertion operations
- 7,746,300 single-character deletion operations
- 25,977,800 operations totally
- 10,485,200 characters in the final document

#### C1: High-volume editing & Map sync benchmarks

High-volume stress tests from `js-lib/c1.js` measuring apply/merge time (`time`),
update payload (`updateSize`), document encoding/decoding (`encodeTime`,
`docSize`, `parseTime`), and version representation size (`versionSize`):

- **C1.1**: Two clients each perform 100,000 rounds of 2 text operations (400,000 edits total), syncing after each client's transaction (same harness sync order as B2).
- **C1.2**: 30,000 clients each write to the same map key; `time` measures a single receiver applying all 30,000 updates.

</details>

| N = 6000                                                                 |              yjs |           ywasm |             loro |        automerge |
| :----------------------------------------------------------------------- | ---------------: | --------------: | ---------------: | ---------------: |
| Version                                                                  |          13.6.33 |          0.28.2 |           1.21.3 |            3.6.0 |
| Bundle size                                                              |   **78,174 bytes** |    1,047,270 bytes |    2,601,369 bytes |    4,802,808 bytes |
| Bundle size (gzipped)                                                    |   **23,108 bytes** |      352,295 bytes |    1,055,227 bytes |    1,465,936 bytes |
| [B1.1] Append N characters (time)                                        |              80 ms |              71 ms |          **63 ms** |           5,205 ms |
| [B1.1] Append N characters (avgUpdateSize)                               |       **27 bytes** |           30 bytes |           88 bytes |          125 bytes |
| [B1.1] Append N characters (encodeTime)                                  |           **0 ms** |               1 ms |               2 ms |               1 ms |
| [B1.1] Append N characters (docSize)                                     |        6,031 bytes |        6,034 bytes |       12,354 bytes |    **3,840 bytes** |
| [B1.1] Append N characters (parseTime)                                   |              20 ms |          **17 ms** |              21 ms |              29 ms |
| [B1.2] Insert string of length N (time)                                  |           **0 ms** |           **0 ms** |               1 ms |               8 ms |
| [B1.2] Insert string of length N (avgUpdateSize)                         |    **6,031 bytes** |        6,034 bytes |        6,089 bytes |        6,209 bytes |
| [B1.2] Insert string of length N (encodeTime)                            |           **0 ms** |           **0 ms** |           **0 ms** |           **0 ms** |
| [B1.2] Insert string of length N (docSize)                               |        6,031 bytes |        6,034 bytes |       12,313 bytes |    **3,823 bytes** |
| [B1.2] Insert string of length N (parseTime)                             |              21 ms |              19 ms |              21 ms |          **16 ms** |
| [B1.3] Prepend N characters (time)                                       |              68 ms |          **20 ms** |              40 ms |           5,201 ms |
| [B1.3] Prepend N characters (avgUpdateSize)                              |       **27 bytes** |           30 bytes |           87 bytes |          120 bytes |
| [B1.3] Prepend N characters (encodeTime)                                 |               1 ms |           **0 ms** |               1 ms |           **0 ms** |
| [B1.3] Prepend N characters (docSize)                                    |        6,041 bytes |        6,044 bytes |       15,414 bytes |    **3,839 bytes** |
| [B1.3] Prepend N characters (parseTime)                                  |              27 ms |          **17 ms** |              19 ms |              28 ms |
| [B1.4] Insert N characters at random positions (time)                    |              74 ms |              61 ms |          **40 ms** |           5,950 ms |
| [B1.4] Insert N characters at random positions (avgUpdateSize)           |       **29 bytes** |           32 bytes |           88 bytes |          125 bytes |
| [B1.4] Insert N characters at random positions (encodeTime)              |               2 ms |           **0 ms** |               1 ms |               1 ms |
| [B1.4] Insert N characters at random positions (docSize)                 |       29,571 bytes |       29,574 bytes |       39,040 bytes |   **24,465 bytes** |
| [B1.4] Insert N characters at random positions (parseTime)               |              28 ms |              20 ms |          **18 ms** |              24 ms |
| [B1.5] Insert N words at random positions (time)                         |              86 ms |              99 ms |          **42 ms** |          31,997 ms |
| [B1.5] Insert N words at random positions (avgUpdateSize)                |       **36 bytes** |           39 bytes |           95 bytes |          135 bytes |
| [B1.5] Insert N words at random positions (encodeTime)                   |               4 ms |           **0 ms** |               2 ms |               2 ms |
| [B1.5] Insert N words at random positions (docSize)                      |   **87,868 bytes** |       87,871 bytes |      135,713 bytes |       94,318 bytes |
| [B1.5] Insert N words at random positions (parseTime)                    |              37 ms |              21 ms |          **15 ms** |              37 ms |
| [B1.6] Insert string, then delete it (time)                              |               1 ms |           **0 ms** |               1 ms |              48 ms |
| [B1.6] Insert string, then delete it (avgUpdateSize)                     |    **6,053 bytes** |        6,059 bytes |        6,189 bytes |        6,351 bytes |
| [B1.6] Insert string, then delete it (encodeTime)                        |           **0 ms** |           **0 ms** |           **0 ms** |           **0 ms** |
| [B1.6] Insert string, then delete it (docSize)                           |        6,040 bytes |        6,046 bytes |        6,383 bytes |    **3,849 bytes** |
| [B1.6] Insert string, then delete it (parseTime)                         |              21 ms |          **16 ms** |              18 ms |              18 ms |
| [B1.7] Insert/Delete strings at random positions (time)                  |              89 ms |              62 ms |          **56 ms** |          19,876 ms |
| [B1.7] Insert/Delete strings at random positions (avgUpdateSize)         |       **31 bytes** |           34 bytes |          100 bytes |          139 bytes |
| [B1.7] Insert/Delete strings at random positions (encodeTime)            |               2 ms |           **0 ms** |               3 ms |               2 ms |
| [B1.7] Insert/Delete strings at random positions (docSize)               |   **41,917 bytes** |       41,923 bytes |       81,679 bytes |       58,379 bytes |
| [B1.7] Insert/Delete strings at random positions (parseTime)             |              30 ms |              19 ms |          **15 ms** |              35 ms |
| [B1.8] Append N numbers (time)                                           |              81 ms |          **25 ms** |              46 ms |           4,489 ms |
| [B1.8] Append N numbers (avgUpdateSize)                                  |       **32 bytes** |           35 bytes |           94 bytes |          129 bytes |
| [B1.8] Append N numbers (encodeTime)                                     |               1 ms |           **0 ms** |               1 ms |               1 ms |
| [B1.8] Append N numbers (docSize)                                        |       35,641 bytes |       35,644 bytes |       71,556 bytes |   **26,982 bytes** |
| [B1.8] Append N numbers (parseTime)                                      |              20 ms |              21 ms |          **16 ms** |              35 ms |
| [B1.9] Insert Array of N numbers (time)                                  |           **2 ms** |           **2 ms** |               7 ms |              14 ms |
| [B1.9] Insert Array of N numbers (avgUpdateSize)                         |       35,652 bytes |       35,656 bytes |       35,715 bytes |   **31,212 bytes** |
| [B1.9] Insert Array of N numbers (encodeTime)                            |           **0 ms** |           **0 ms** |               1 ms |           **0 ms** |
| [B1.9] Insert Array of N numbers (docSize)                               |       35,652 bytes |       35,656 bytes |       71,578 bytes |   **26,976 bytes** |
| [B1.9] Insert Array of N numbers (parseTime)                             |              19 ms |              18 ms |          **16 ms** |              19 ms |
| [B1.10] Prepend N numbers (time)                                         |              66 ms |          **23 ms** |              41 ms |           4,435 ms |
| [B1.10] Prepend N numbers (avgUpdateSize)                                |       **32 bytes** |           34 bytes |           93 bytes |          124 bytes |
| [B1.10] Prepend N numbers (encodeTime)                                   |               2 ms |           **1 ms** |               2 ms |           **1 ms** |
| [B1.10] Prepend N numbers (docSize)                                      |       35,669 bytes |       35,671 bytes |       76,761 bytes |   **26,995 bytes** |
| [B1.10] Prepend N numbers (parseTime)                                    |              27 ms |              20 ms |          **17 ms** |              32 ms |
| [B1.11] Insert N numbers at random positions (time)                      |              76 ms |              57 ms |          **42 ms** |           4,879 ms |
| [B1.11] Insert N numbers at random positions (avgUpdateSize)             |       **34 bytes** |           37 bytes |           94 bytes |          129 bytes |
| [B1.11] Insert N numbers at random positions (encodeTime)                |               3 ms |           **1 ms** |               2 ms |           **1 ms** |
| [B1.11] Insert N numbers at random positions (docSize)                   |       59,132 bytes |       59,135 bytes |      100,630 bytes |   **47,592 bytes** |
| [B1.11] Insert N numbers at random positions (parseTime)                 |              30 ms |              23 ms |          **18 ms** |              38 ms |
| [B2.1] Sequentially sync string of length N at index 0 (time)            |           **0 ms** |           **0 ms** |           **0 ms** |              19 ms |
| [B2.1] Sequentially sync string of length N at index 0 (updateSize)      |    **6,094 bytes** |        6,100 bytes |        6,188 bytes |        9,513 bytes |
| [B2.1] Sequentially sync string of length N at index 0 (encodeTime)      |           **0 ms** |           **0 ms** |           **0 ms** |           **0 ms** |
| [B2.1] Sequentially sync string of length N at index 0 (docSize)         |       12,152 bytes |       12,161 bytes |       24,747 bytes |    **7,575 bytes** |
| [B2.1] Sequentially sync string of length N at index 0 (parseTime)       |              21 ms |          **18 ms** |          **18 ms** |          **18 ms** |
| [B2.2] Sequentially sync N characters at random positions (time)         |              25 ms |              77 ms |          **15 ms** |             197 ms |
| [B2.2] Sequentially sync N characters at random positions (updateSize)   |       33,420 bytes |       35,278 bytes |   **23,779 bytes** |       27,475 bytes |
| [B2.2] Sequentially sync N characters at random positions (encodeTime)   |               1 ms |           **0 ms** |               2 ms |               1 ms |
| [B2.2] Sequentially sync N characters at random positions (docSize)      |       66,808 bytes |       70,531 bytes |       79,937 bytes |   **50,111 bytes** |
| [B2.2] Sequentially sync N characters at random positions (parseTime)    |              38 ms |              32 ms |          **16 ms** |              20 ms |
| [B2.3] Sequentially sync N words at random positions (time)              |              34 ms |             147 ms |          **18 ms** |             341 ms |
| [B2.3] Sequentially sync N words at random positions (updateSize)        |       89,143 bytes |       89,933 bytes |   **62,642 bytes** |      122,505 bytes |
| [B2.3] Sequentially sync N words at random positions (encodeTime)        |               3 ms |           **1 ms** |               4 ms |               5 ms |
| [B2.3] Sequentially sync N words at random positions (docSize)           |  **178,423 bytes** |      180,001 bytes |      268,897 bytes |      181,769 bytes |
| [B2.3] Sequentially sync N words at random positions (parseTime)         |              37 ms |              41 ms |          **17 ms** |              43 ms |
| [B2.4] Sequentially sync insert & delete (time)                          |              68 ms |             510 ms |          **42 ms** |             981 ms |
| [B2.4] Sequentially sync insert & delete (updateSize)                    |      140,984 bytes |      141,622 bytes |  **123,725 bytes** |      298,911 bytes |
| [B2.4] Sequentially sync insert & delete (encodeTime)                    |               3 ms |           **2 ms** |               5 ms |               9 ms |
| [B2.4] Sequentially sync insert & delete (docSize)                       |  **282,112 bytes** |      283,383 bytes |      392,206 bytes |      289,426 bytes |
| [B2.4] Sequentially sync insert & delete (parseTime)                     |              65 ms |              58 ms |          **18 ms** |              65 ms |
| [B3.1] 20√N clients concurrently set number in Map (time)                |              30 ms |              35 ms |          **13 ms** |           1,943 ms |
| [B3.1] 20√N clients concurrently set number in Map (updateSize)          |   **49,159 bytes** |       53,785 bytes |      132,376 bytes |      295,616 bytes |
| [B3.1] 20√N clients concurrently set number in Map (encodeTime)          |           **1 ms** |           **1 ms** |               5 ms |           **1 ms** |
| [B3.1] 20√N clients concurrently set number in Map (docSize)             |   **36,761 bytes** |       45,994 bytes |       78,845 bytes |       86,184 bytes |
| [B3.1] 20√N clients concurrently set number in Map (parseTime)           |              38 ms |              44 ms |              37 ms |          **22 ms** |
| [B3.2] 20√N clients concurrently set Object in Map (time)                |              37 ms |              40 ms |          **14 ms** |           2,572 ms |
| [B3.2] 20√N clients concurrently set Object in Map (updateSize)          |   **85,082 bytes** |       89,708 bytes |      171,370 bytes |      387,380 bytes |
| [B3.2] 20√N clients concurrently set Object in Map (encodeTime)          |           **1 ms** |           **1 ms** |               6 ms |               3 ms |
| [B3.2] 20√N clients concurrently set Object in Map (docSize)             |   **72,680 bytes** |       81,926 bytes |       84,819 bytes |      109,674 bytes |
| [B3.2] 20√N clients concurrently set Object in Map (parseTime)           |              37 ms |          **35 ms** |              38 ms |              42 ms |
| [B3.3] 20√N clients concurrently set String in Map (time)                |              59 ms |          **32 ms** |              49 ms |           3,038 ms |
| [B3.3] 20√N clients concurrently set String in Map (updateSize)          | **7,826,230 bytes** |    7,830,853 bytes |    7,912,520 bytes |    8,075,760 bytes |
| [B3.3] 20√N clients concurrently set String in Map (encodeTime)          |              20 ms |           **2 ms** |              43 ms |              34 ms |
| [B3.3] 20√N clients concurrently set String in Map (docSize)             |    7,813,820 bytes |    7,823,081 bytes |      241,606 bytes |  **124,522 bytes** |
| [B3.3] 20√N clients concurrently set String in Map (parseTime)           |              55 ms |          **33 ms** |              54 ms |              41 ms |
| [B3.4] 20√N clients concurrently insert text in Array (time)             |              26 ms |          **25 ms** |              34 ms |           2,660 ms |
| [B3.4] 20√N clients concurrently insert text in Array (updateSize)       |   **52,744 bytes** |       57,358 bytes |      137,490 bytes |      324,690 bytes |
| [B3.4] 20√N clients concurrently insert text in Array (encodeTime)       |               1 ms |           **0 ms** |               7 ms |               1 ms |
| [B3.4] 20√N clients concurrently insert text in Array (docSize)          |   **26,589 bytes** |       31,203 bytes |      100,997 bytes |       96,290 bytes |
| [B3.4] 20√N clients concurrently insert text in Array (parseTime)        |              32 ms |          **24 ms** |              41 ms |              28 ms |
| [B3.5] 20√N clients concurrently insert text (time)                      |              25 ms |          **23 ms** |              28 ms |           3,335 ms |
| [B3.5] 20√N clients concurrently insert text (updateSize)                |   **48,119 bytes** |       52,754 bytes |      132,870 bytes |      310,340 bytes |
| [B3.5] 20√N clients concurrently insert text (encodeTime)                |               1 ms |           **0 ms** |               6 ms |               2 ms |
| [B3.5] 20√N clients concurrently insert text (docSize)                   |   **24,314 bytes** |       28,947 bytes |      103,184 bytes |       90,685 bytes |
| [B3.5] 20√N clients concurrently insert text (parseTime)                 |              25 ms |          **22 ms** |              33 ms |              40 ms |
| [B4] Apply real-world editing dataset (time)                             |           1,438 ms |           5,695 ms |         **539 ms** |          10,252 ms |
| [B4] Apply real-world editing dataset (encodeTime)                       |           **3 ms** |               6 ms |               4 ms |              11 ms |
| [B4] Apply real-world editing dataset (docSize)                          |      226,981 bytes |      226,987 bytes |      230,204 bytes |  **129,222 bytes** |
| [B4] Apply real-world editing dataset (parseTime)                        |              13 ms |              10 ms |           **2 ms** |             861 ms |
| [B4x100] Apply real-world editing dataset 100 times (time)               |         161,932 ms |            skipped |      **47,434 ms** |            skipped |
| [B4x100] Apply real-world editing dataset 100 times (encodeTime)         |             326 ms |            skipped |         **239 ms** |            skipped |
| [B4x100] Apply real-world editing dataset 100 times (docSize)            |   22,694,543 bytes |            skipped | **20,987,619 bytes** |            skipped |
| [B4x100] Apply real-world editing dataset 100 times (parseTime)          |             881 ms |            skipped |          **20 ms** |            skipped |
| [C1.1] Sequential text editing (400K edits) (time)                       |          18,815 ms |            skipped |         **823 ms** |          29,392 ms |
| [C1.1] Sequential text editing (400K edits) (updateSize)                 |    4,908,122 bytes |            skipped | **4,269,521 bytes** |   10,328,757 bytes |
| [C1.1] Sequential text editing (400K edits) (encodeTime)                 |          **87 ms** |            skipped |              96 ms |             172 ms |
| [C1.1] Sequential text editing (400K edits) (docSize)                    | **4,908,194 bytes** |            skipped |    6,743,622 bytes |    5,338,433 bytes |
| [C1.1] Sequential text editing (400K edits) (parseTime)                  |           1,110 ms |            skipped |          **69 ms** |             923 ms |
| [C1.1] Sequential text editing (400K edits) (versionSize)                |      222,681 bytes |            skipped |       **28 bytes** |           64 bytes |
| [C1.2] Concurrent Map writes (30K clients) (time)                        |          18,393 ms |            skipped |         **395 ms** |       2,669,167 ms |
| [C1.2] Concurrent Map writes (30K clients) (updateSize)                  |  **980,794 bytes** |            skipped |    2,601,744 bytes |    5,781,744 bytes |
| [C1.2] Concurrent Map writes (30K clients) (encodeTime)                  |             113 ms |            skipped |             103 ms |          **39 ms** |
| [C1.2] Concurrent Map writes (30K clients) (docSize)                     |  **738,926 bytes** |            skipped |    1,539,312 bytes |    1,740,210 bytes |
| [C1.2] Concurrent Map writes (30K clients) (parseTime)                   |           3,294 ms |            skipped |         **135 ms** |           2,976 ms |
| [C1.2] Concurrent Map writes (30K clients) (versionSize)                 |      416,220 bytes |            skipped |  **314,771 bytes** |    1,949,999 bytes |
