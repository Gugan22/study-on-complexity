export interface QuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface QuizSet {
  id: "set-alpha" | "set-beta" | "set-gamma";
  label: string;
  subtitle: string;
  questions: QuizQuestion[];
}

export const QUIZ_SETS: [QuizSet, QuizSet, QuizSet] = [
  // =========================================================================
  // SET I (20 Tricky Interview & Exam MCQs)
  // =========================================================================
  {
    id: "set-alpha",
    label: "SET I // ASYMPTOTIC & SYSTEMS GAUNTLET",
    subtitle: "20 interview & exam traps across Big O, JVM/V8 memory, SQL I/O, concurrency, and profiling",
    questions: [
      {
        id: "a1",
        topic: "TAIL LATENCY VS MEAN",
        prompt:
          "Out of 1,000 API requests, 980 finish in exactly 50 ms and 20 stragglers take 2,000 ms. What are the mean (average) latency and the p99 latency?",
        options: [
          "Mean: 89 ms · p99: 2,000 ms",
          "Mean: 245 ms · p99: 1,950 ms",
          "Mean: 50 ms · p99: 89 ms",
          "Mean: 89 ms · p99: 50 ms",
        ],
        correctIndex: 0,
        explanation:
          "Total time = (980 × 50) + (20 × 2,000) = 49,000 + 40,000 = 89,000 ms, so the mean is 89 ms. Sorted from fastest to slowest, ranks 981..1,000 are all 2,000 ms—so the 99th percentile (rank 990) is 2,000 ms. Averages hide tail pain.",
      },
      {
        id: "a2",
        topic: "GEOMETRIC NESTED LOOP",
        prompt:
          "What is the tight time complexity of this nested loop, assuming work() is O(1)?",
        code: `for (int i = 1; i < n; i *= 2) {
    for (int j = 0; j < i; j++) {
        work();
    }
}`,
        options: [
          "O(n²)",
          "O(n log n)",
          "O(n)",
          "O(log² n)",
        ],
        correctIndex: 2,
        explanation:
          "Although there is a loop inside a loop, i doubles each round: 1, 2, 4, 8, ..., up to < n. The total number of work() calls is the geometric sum 1 + 2 + 4 + ... + 2^k = 2^(k+1) − 1 < 2n, which is O(n), not O(n log n).",
      },
      {
        id: "a3",
        topic: "RECURSION CALL-STACK SPACE",
        prompt:
          "Naive recursive Fibonacci takes O(2ⁿ) time. What is its auxiliary space (call-stack) complexity?",
        code: `int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);
}`,
        options: [
          "O(2ⁿ), because roughly 2ⁿ stack frames exist at once",
          "O(n), because only one root-to-leaf path of depth n is active at any moment",
          "O(log n), because the call tree branches in two",
          "O(1), because the JVM tail-call optimizes binary recursion",
        ],
        correctIndex: 1,
        explanation:
          "fib(n - 1) runs all the way to its base case and unwinds its stack frames before fib(n - 2) starts. At most n + 1 frames are alive simultaneously, so auxiliary space equals tree depth: O(n).",
      },
      {
        id: "a4",
        topic: "TWO-INPUT COMPLEXITY",
        prompt:
          "You have n orders in a List and m blocked user IDs in a List. You precompute a HashSet from the blocked List first, then check blockedSet.contains(order.userId()) for each order. What is the average time complexity?",
        options: [
          "O(n)",
          "O(n × m)",
          "O(n log m)",
          "O(n + m)",
        ],
        correctIndex: 3,
        explanation:
          "Two independent collections need two variables: building the HashSet visits all m blocked IDs in O(m) average time, and scanning orders does n × O(1) = O(n) lookups. Because one happens AFTER the other, you add them: O(n + m). Writing O(n) would be wrong whenever m >> n.",
      },
      {
        id: "a5",
        topic: "HARMONIC SIEVE LOOP",
        prompt:
          "What is the tight asymptotic time complexity of this loop (the Sieve / divisor-enumeration pattern)?",
        code: `for (int i = 1; i <= n; i++) {
    for (int j = i; j <= n; j += i) {
        work();
    }
}`,
        options: [
          "O(n²)",
          "O(n √n)",
          "O(n log n)",
          "O(n)",
        ],
        correctIndex: 2,
        explanation:
          "For a given i, the inner loop steps by +i, so it runs ⌊n / i⌋ times. Summing across i = 1..n gives n/1 + n/2 + n/3 + ... + n/n = n × H_n ≈ n ln n, which is Θ(n log n).",
      },
      {
        id: "a6",
        topic: "EARLY EXIT WORST CASE",
        prompt:
          "Does the break statement improve the worst-case Big O of checking every element of array a (length n) against array b (length n)?",
        code: `for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
        if (a[i] == b[j]) break;
    }
}`,
        options: [
          "Yes — average and worst case both drop to O(n)",
          "No — when a and b share no elements, break never triggers, so worst case remains O(n²)",
          "Yes — worst case becomes O(n log n)",
          "Yes — early exit halves the inner loop to O(n) worst case",
        ],
        correctIndex: 1,
        explanation:
          "Big O plans for the worst case unless stated otherwise. When no element of a appears in b, every inner scan walks all n elements of b without breaking, performing n × n = O(n²) comparisons.",
      },
      {
        id: "a7",
        topic: "IMMUTABLE STRING CONCATENATION",
        prompt:
          "In Java, concatenating n strings (each of length L) inside a loop via result += part + \",\" copies roughly how many characters in total?",
        options: [
          "Θ(n × L)",
          "Θ(n × L²)",
          "Θ(n log n × L)",
          "Θ(n² × L)",
        ],
        correctIndex: 3,
        explanation:
          "Java Strings are immutable. Iteration i allocates a brand-new buffer and copies all ~i × L existing characters plus the new part. Summing L × (1 + 2 + ... + n) = L × n(n + 1)/2 gives Θ(n² × L). StringBuilder reduces this to O(n × L).",
      },
      {
        id: "a8",
        topic: "TYPESCRIPT REDUCE + SPREAD",
        prompt:
          "Why does indexing 10,000 unique users with users.reduce((acc, u) => ({ ...acc, [u.id]: u }), {}) degrade sharply as n grows?",
        options: [
          "{ ...acc } shallow-copies every previously added key on each iteration, doing ~n²/2 (~50M) property copies",
          "Array.prototype.reduce uses recursion under the hood in V8",
          "Computed property keys [u.id] force O(n) string hashing per key",
          "JavaScript objects store keys in a balanced BST with O(n log n) rebalancing",
        ],
        correctIndex: 0,
        explanation:
          "Spreading { ...acc } creates a brand-new object and copies i existing properties on round i: 0 + 1 + 2 + ... + 9,999 ≈ 50,000,000 property copies (O(n²)). Mutating one Map or object in place runs in O(n).",
      },
      {
        id: "a9",
        topic: "CPU CACHE LINES & LOCALITY",
        prompt:
          "Walking a 4096 × 4096 int[][] matrix (64 MB) column-by-column does the exact same 16,777,216 additions as walking row-by-row, yet runs several times slower. Why?",
        options: [
          "Column indexing requires an extra multiplication in Java bytecode",
          "Each column step jumps ~16 KB in memory, wasting 15 of the 16 ints fetched in each 64-byte cache line",
          "The JVM garbage-collects unused rows between column iterations",
          "Branch prediction fails on the outer column loop counter",
        ],
        correctIndex: 1,
        explanation:
          "A 64-byte CPU cache line fetches 16 contiguous 4-byte ints at once. Row-major order reads all 16 neighbours nearly for free from L1 cache; column-major jumps to a different row array every step, causing constant cache misses.",
      },
      {
        id: "a10",
        topic: "HASHMAP PRE-SIZING TRAP",
        prompt:
          "You know you will insert exactly 100 unique keys into a standard Java HashMap (default load factor 0.75) and write new HashMap<>(100). How many internal table resizes occur?",
        options: [
          "0 resizes — passing 100 reserves room for 100 keys",
          "2 resizes — at 50 and 100 keys",
          "3 resizes — at 16, 32, and 64 keys",
          "1 resize — capacity rounds to 128, whose 75% threshold is 96, so entry #97 triggers a resize to 256",
        ],
        correctIndex: 3,
        explanation:
          "new HashMap<>(100) picks the next power of two: capacity = 128. Because resize triggers at capacity × 0.75 = 96, inserting the 97th key still rehashes the map to 256! Use HashMap.newHashMap(100) (Java 19+) or (int) Math.ceil(100 / 0.75) + 1.",
      },
      {
        id: "a11",
        topic: "AUTOBOXING IN HOT LOOPS",
        prompt:
          "What is the hidden runtime penalty in this Java loop when n = 20,000,000?",
        code: `Long total = 0L;
for (int i = 0; i < n; i++) {
    total += i;
}`,
        options: [
          "int i widens to long via a slow JNI call",
          "Long += is synchronized on the wrapper object monitor",
          "total is a boxed Long, so every iteration unboxes it and allocates a new heap Long object (outside -128..127), churning GC",
          "The loop throws ArithmeticException when exceeding Integer.MAX_VALUE",
        ],
        correctIndex: 2,
        explanation:
          "Declaring Long (wrapper) instead of primitive long makes total += i compile to Long.valueOf(total.longValue() + i), creating ~20 million short-lived heap objects and heavy memory/GC traffic.",
      },
      {
        id: "a12",
        topic: "DATALOADER BATCH CONTRACT",
        prompt:
          "In TypeScript DataLoader, your batch function runs SELECT * FROM author WHERE id IN (...) and returns the raw database rows array directly. Why is this a severe bug?",
        options: [
          "DataLoader requires results to have the exact same length and exact same positional order as the input ids array",
          "SQL WHERE id IN (...) automatically deduplicates posts in the caller",
          "DataLoader only accepts a Map<string, Author>, never an Array",
          "Prisma / SQL drivers return rows sorted in reverse chronological order",
        ],
        correctIndex: 0,
        explanation:
          "SQL IN (...) returns matching rows in arbitrary storage/index order and omits missing IDs. DataLoader pairs result[i] with ids[i] by index—returning raw rows mismatches authors to the wrong posts or crashes on length mismatch. Always map: ids.map(id => byId.get(id)).",
      },
      {
        id: "a13",
        topic: "OFFSET VS KEYSET PAGINATION",
        prompt:
          "Why does SELECT id, title FROM post ORDER BY id LIMIT 50 OFFSET 1000000 get slower on deeper pages even with a primary-key index on id, whereas keyset pagination (WHERE id > :last_id) stays fast?",
        options: [
          "OFFSET disables all B-tree indexes and forces a heap sort",
          "Keyset pagination caches all 1,000,000 rows in client RAM",
          "OFFSET still must walk past and discard 1,000,000 ordered entries first, whereas WHERE id > :last_id seeks directly via the B-tree in O(log N)",
          "LIMIT 50 transfers all 1,000,050 rows over the network before slicing",
        ],
        correctIndex: 2,
        explanation:
          "With OFFSET 1000000, the database still scans through 1,000,000 index/table entries to count past them. Keyset pagination jumps straight to :last_id in O(log N) and reads 50 rows—trading away random jumps to arbitrary page numbers.",
      },
      {
        id: "a14",
        topic: "CACHE HIT-RATE EQUATION",
        prompt:
          "A cache hit takes 1 ms and a database miss takes 50 ms. If your cache hit rate drops from 95% to 50%, what happens to average lookup latency?",
        options: [
          "It roughly doubles, from 3.45 ms to ~7.0 ms",
          "It jumps over 7×, from 3.45 ms to 25.5 ms",
          "It rises by 45%, from 1.0 ms to 1.45 ms",
          "It jumps from 5.0 ms to 50.0 ms",
        ],
        correctIndex: 1,
        explanation:
          "Average cost = (hitRate × 1 ms) + (missRate × 50 ms). At 95% hits: 0.95(1) + 0.05(50) = 3.45 ms. At 50% hits: 0.50(1) + 0.50(50) = 25.5 ms—more than 7.3× slower even though half of requests still hit cache!",
      },
      {
        id: "a15",
        topic: "AMDAHL'S LAW CEILING",
        prompt:
          "95% of a batch program's runtime can run in parallel, while 5% is strictly sequential. What is the maximum speedup on 8 cores, and the theoretical ceiling on infinite cores?",
        options: [
          "8 cores: ~7.6× · Infinite cores: 95×",
          "8 cores: ~8.0× · Infinite cores: Unlimited",
          "8 cores: ~15.2× · Infinite cores: 20×",
          "8 cores: ~5.9× · Infinite cores: 20×",
        ],
        correctIndex: 3,
        explanation:
          "By Amdahl's Law, speedup = 1 / ((1 − p) + p / s). On 8 cores: 1 / (0.05 + 0.95 / 8) = 1 / 0.16875 ≈ 5.93×. As cores → ∞, p / s → 0, capping speedup at 1 / 0.05 = 20×. The serial 5% rules the ceiling.",
      },
      {
        id: "a16",
        topic: "JAVA PARALLELSTREAM TRAP",
        prompt:
          "Why is making blocking HTTP or database calls inside orders.parallelStream().map(...) an anti-pattern in a backend JVM service?",
        options: [
          "parallelStream() uses the JVM-wide shared ForkJoinPool.commonPool(), so blocking workers starves unrelated parallel tasks across the whole process",
          "parallelStream() serializes elements over loopback TCP sockets",
          "Java streams silently drop exceptions and return null elements on I/O timeout",
          "parallelStream() spawns one new OS thread per list item without bound",
        ],
        correctIndex: 0,
        explanation:
          "parallelStream() runs on ForkJoinPool.commonPool() (sized to ~CPU cores − 1). Blocking those few threads on network or DB waits stalls every other parallelStream() or default CompletableFuture in the JVM. Use virtual threads or a dedicated I/O executor.",
      },
      {
        id: "a17",
        topic: "FAN-OUT TAIL AMPLIFICATION",
        prompt:
          "Each downstream microservice call has an independent 1% chance (its p99) of taking >500 ms. One user request fans out to 100 downstream calls in parallel and waits for all of them. Roughly what share of user requests will be slow (>500 ms)?",
        options: [
          "1% — parallel execution keeps tail probability at 1%",
          "10% — tail latency scales with √100",
          "~63% — 1 − 0.99¹⁰⁰ ≈ 0.634",
          "100% — 100 × 1% = 100%",
        ],
        correctIndex: 2,
        explanation:
          "The request is only fast if ALL 100 calls avoid their 1% tail: 0.99¹⁰⁰ ≈ 0.366 (36.6%). Therefore, 1 − 0.99¹⁰⁰ ≈ 63.4% of top-level requests hit at least one slow downstream call. At high fan-out, downstream p99 becomes your median user experience.",
      },
      {
        id: "a18",
        topic: "CHOOSING THE RIGHT PROFILER",
        prompt:
          "A production service has a 2,200 ms response time, yet container CPU usage sits at 4% and a standard CPU flame graph looks nearly empty. Which tool/mode directly exposes where the 2,200 ms is going?",
        options: [
          "A higher-frequency on-CPU sampling interval (e.g., 10,000 Hz)",
          "Wall-clock profiling (e.g., async-profiler -e wall) or distributed tracing, because threads are parked off-CPU waiting on I/O or locks",
          "An allocation profile (-e alloc) to measure L1 cache misses",
          "Enabling aggressive JIT inlining flags",
        ],
        correctIndex: 1,
        explanation:
          "CPU profilers only sample threads actively running on a core. Threads sleeping on a lock, starved DB connection pool, or slow HTTP call consume ~0% CPU—wall-clock profiling and OpenTelemetry traces capture off-CPU waiting time.",
      },
      {
        id: "a19",
        topic: "THE 0 NS/OP BENCHMARK BUG",
        prompt:
          "A developer times a 1,000,000-iteration loop calling Math.sqrt(i) using System.nanoTime(), ignores the return value, and sees ~0 ns per iteration. What happened?",
        options: [
          "Hardware FPU pipelining computes 1,000,000 square roots in a single clock cycle",
          "System.nanoTime() only ticks once every 16 milliseconds on modern CPUs",
          "Math.sqrt memoizes all 64-bit doubles in a JDK lookup table",
          "JIT Dead-Code Elimination proved the result was unused and removed the calculation; JMH prevents this via Blackhole.consume()",
        ],
        correctIndex: 3,
        explanation:
          "Because Math.sqrt(i) has no side effects and its output is discarded, HotSpot's JIT compiler eliminates the dead computation completely. In JMH, consuming or returning results via Blackhole forces the work to survive optimization.",
      },
      {
        id: "a20",
        topic: "SLO ERROR BUDGET MATH",
        prompt:
          "Your service commits to a 99.9% monthly availability SLO over a 30-day window. How much total downtime is allowed in your monthly error budget?",
        options: [
          "43.2 minutes",
          "4.32 hours",
          "7.2 minutes",
          "72.0 minutes",
        ],
        correctIndex: 0,
        explanation:
          "A 30-day month has 30 × 24 × 60 = 43,200 minutes. A 99.9% SLO leaves a 0.1% (0.001) error budget: 43,200 × 0.001 = 43.2 minutes of permitted unavailability across the entire month.",
      },
    ],
  },

  // =========================================================================
  // SET II (20 Tricky Interview & Exam MCQs)
  // =========================================================================
  {
    id: "set-beta",
    label: "SET II // RUNTIME, MEMORY & I/O DEEP DIVE",
    subtitle: "20 interview & exam traps on recurrences, collection internals, V8 shapes, indexes, and tail concurrency",
    questions: [
      {
        id: "b1",
        topic: "SCALE MULTIPLIER",
        prompt:
          "An avoidable JSON-cloning helper adds just 5 ms of CPU work to a hot endpoint called 10,000,000 times per day. How much total CPU time does that 5 ms waste every day?",
        options: [
          "About 50 minutes",
          "About 1.4 hours",
          "About 13.9 hours",
          "About 139 hours",
        ],
        correctIndex: 2,
        explanation:
          "10,000,000 requests × 0.005 seconds = 50,000 CPU-seconds per day. Dividing by 3,600 seconds/hour gives 13.89 hours (~13.9 hours) of continuous CPU burn every single day.",
      },
      {
        id: "b2",
        topic: "HALVE-AND-SCAN RECURRENCE",
        prompt:
          "A recursive function scans all k items of its current slice in O(k) time, then makes ONE recursive call on half the slice: T(n) = T(n / 2) + O(n). What are its time and stack-space complexities?",
        options: [
          "O(n log n) time · O(log n) space",
          "O(n) time · O(log n) space",
          "O(n) time · O(n) space",
          "O(log n) time · O(log n) space",
        ],
        correctIndex: 1,
        explanation:
          "Unlike Merge Sort (which makes TWO calls of size n/2, doing n work at every level for O(n log n)), this makes only ONE call: n + n/2 + n/4 + ... < 2n, so total time is O(n) while recursion depth is O(log n).",
      },
      {
        id: "b3",
        topic: "BINARY HALVING TREE",
        prompt:
          "What are the time and auxiliary stack-space complexities of this recursive function?",
        code: `long splitCount(long n) {
    if (n <= 1) return 1;
    return splitCount(n / 2) + splitCount(n / 2);
}`,
        options: [
          "O(log n) time · O(log n) space",
          "O(n log n) time · O(n) space",
          "O(2ⁿ) time · O(n) space",
          "O(n) time · O(log n) space",
        ],
        correctIndex: 3,
        explanation:
          "The recursion tree has depth log₂(n), and the number of calls doubles at each level: 1 + 2 + 4 + ... + n ≈ 2n total calls, each doing O(1) work → O(n) time. Only one branch of depth log₂(n) sits on the stack at once → O(log n) space.",
      },
      {
        id: "b4",
        topic: "LINKEDLIST INDEXED LOOP",
        prompt:
          "list is a java.util.LinkedList<Integer> containing n elements. What is the time complexity of summing it via for (int i = 0; i < list.size(); i++) sum += list.get(i)?",
        options: [
          "O(n²), because LinkedList.get(i) walks node pointers from an end on every iteration",
          "O(n), because LinkedList caches the last accessed index",
          "O(n log n), because LinkedList uses skip-list pointers",
          "O(n), because list.size() and get(i) are both O(1) in java.util",
        ],
        correctIndex: 0,
        explanation:
          "LinkedList.get(i) must traverse min(i, n − 1 − i) node links each call (averaging n/4 pointer hops), turning a single-looking loop into Θ(n²). Using enhanced for (int x : list) walks an Iterator in O(n).",
      },
      {
        id: "b5",
        topic: "ARRAYLIST.REMOVEALL FOOTGUN",
        prompt:
          "In Java, a is an ArrayList of n items and b is an ArrayList of m items. What does a.removeAll(b) cost in the worst case, and how does wrapping b in new HashSet<>(b) change it?",
        options: [
          "Both run in O(n + m) because JDK converts b internally",
          "O(n² + m²) → O(n log m)",
          "O(n × m) → O(n + m) average",
          "O(n log n) → O(n)",
        ],
        correctIndex: 2,
        explanation:
          "ArrayList.removeAll(Collection c) calls c.contains(element) for each of the n elements in a. When b is an ArrayList, each contains() is O(m) → O(n × m). Passing new HashSet<>(b) pays O(m) once and makes each membership check O(1) average → O(n + m).",
      },
      {
        id: "b6",
        topic: "SQUARE-ROOT LOOP BOUND",
        prompt:
          "Assuming check(i) is O(1) and no integer overflow, what is the tight time complexity of for (long i = 1; i * i <= n; i++) check(i)?",
        options: [
          "O(log n)",
          "O(√n)",
          "O(n)",
          "O(n / 2)",
        ],
        correctIndex: 1,
        explanation:
          "The loop continues while i² ≤ n, which is equivalent to i ≤ √n. Because i increments by 1 each step, it runs ⌊√n⌋ times: Θ(√n).",
      },
      {
        id: "b7",
        topic: "EMPIRICAL DOUBLING TEST",
        prompt:
          "You time a function at four input sizes: n = 1,000 takes 4.0 ms; n = 2,000 takes 16.1 ms; n = 4,000 takes 64.3 ms; n = 8,000 takes 257 ms. Which asymptotic growth matches these measurements?",
        options: [
          "O(n log n)",
          "O(2ⁿ)",
          "O(n³)",
          "O(n²)",
        ],
        correctIndex: 3,
        explanation:
          "Every time n doubles (2×), runtime multiplies by ~4× (4 → 16 → 64 → 257 ms). Since (2n)² = 4n², a 4× jump per doubling is the textbook signature of quadratic O(n²) behavior.",
      },
      {
        id: "b8",
        topic: "ORDER-PRESERVING DEDUPE",
        prompt:
          "You need to remove duplicates from a List<String> of n items in O(n) average time while strictly preserving the original first-seen order. Which Java collection achieves both?",
        options: [
          "LinkedHashSet",
          "HashSet",
          "TreeSet",
          "PriorityQueue",
        ],
        correctIndex: 0,
        explanation:
          "LinkedHashSet combines a hash table (O(1) average add/contains) with a doubly-linked insertion chain, deduplicating in O(n) average time while keeping exact encounter order. HashSet loses order; TreeSet sorts in O(n log n).",
      },
      {
        id: "b9",
        topic: "JVM COLLECTION MEMORY OVERHEAD",
        prompt:
          "On a typical 64-bit HotSpot JVM (compressed references), 10 million ints in a primitive int[] take ~40 MB. Roughly how much heap memory does LinkedList<Integer> take for 10 million distinct large ints, and why?",
        options: [
          "~48 MB — just one 8-byte pointer added to the array",
          "~80 MB — 8 bytes per boxed 64-bit integer",
          "~400 MB — every element allocates both a boxed Integer object (~16 B) and a doubly-linked Node object (~24 B)",
          "~200 MB — LinkedList stores unboxed primitives inside 20-byte nodes",
        ],
        correctIndex: 2,
        explanation:
          "int[] packs raw 4-byte values contiguously (~40 MB). LinkedList<Integer> allocates two separate heap objects per value—a boxed Integer (~16 B) plus a Node holding object header and prev/next/item references (~24 B)—totaling ~40 bytes/value (~400 MB, 10× bigger) plus poor cache locality.",
      },
      {
        id: "b10",
        topic: "V8 HIDDEN CLASSES (SHAPES)",
        prompt:
          "In V8 (Node.js / Chrome), why do creating objects with inconsistent field order ({ x, y } vs { y, x }) or executing delete obj.x degrade hot property lookups?",
        options: [
          "V8 falls back to recompiling the entire file in interpreter-only mode",
          "Different field orders create distinct hidden classes (shapes), breaking monomorphic inline caches, and delete often forces slow dictionary mode",
          "delete triggers an immediate stop-the-world full heap compaction",
          "JavaScript getters must acquire a mutex when fields are deleted",
        ],
        correctIndex: 1,
        explanation:
          "V8 optimizes property access using shared hidden classes (shapes) and inline caches when objects initialize the same fields in the same order. Varying field order multiplies shapes, and delete commonly deoptimizes the object into a hash-map dictionary.",
      },
      {
        id: "b11",
        topic: "AMORTIZED O(1) VS P99 LATENCY",
        prompt:
          "ArrayList.add(x) is O(1) amortized. Why can growing an un-sized ArrayList inside a request handler still cause noticeable p99 latency spikes?",
        options: [
          "ArrayList switches to a LinkedList once it exceeds 65,536 items",
          "Every add(x) zeroes the entire unused capacity of the array",
          "ArrayList.size() becomes O(n) after the first resize",
          "Amortized O(1) averages rare O(n) array allocations + full-copy events over cheap appends, so the request hitting a large resize pays the entire copy & GC spike",
        ],
        correctIndex: 3,
        explanation:
          "Amortized complexity speaks about the average over a sequence of operations, not the worst single operation. When capacity fills, one append allocates a larger array and copies all n existing references at once—spiking worst-case latency unless pre-sized.",
      },
      {
        id: "b12",
        topic: "ORM LAZY-LOADING N+1",
        prompt:
          "postRepo.findAll() loads 100 Post entities, each pointing to a distinct lazy-loaded Author (with default fetch settings and empty cache). Iterating posts to read post.getAuthor().getName() executes how many SQL queries?",
        options: [
          "101 queries (1 for the 100 posts + 100 single-author queries)",
          "100 queries",
          "2 queries (Hibernate batches all lazy proxies automatically by default)",
          "200 queries",
        ],
        correctIndex: 0,
        explanation:
          "1 query fetches the list of 100 posts; then each post.getAuthor().getName() triggers 1 separate SELECT for that post's author = 1 + 100 = 101 round-trips. Using JOIN FETCH or @EntityGraph collapses this to 1 query (or @BatchSize / IN-batching to a handful).",
      },
      {
        id: "b13",
        topic: "READING POSTGRES EXPLAIN ANALYZE",
        prompt:
          "EXPLAIN ANALYZE on SELECT * FROM post WHERE author_id = 42 shows: Seq Scan on post (actual rows=50 loops=1) and Rows Removed by Filter: 999950. What is happening?",
        options: [
          "An index on author_id returned 50 rows and skipped 999,950 index leaves",
          "999,950 dead MVCC tuples corrupted the primary key",
          "No usable index existed on author_id, so Postgres read all 1,000,000 rows from the table just to keep 50",
          "The query planner ran 999,950 nested-loop subqueries",
        ],
        correctIndex: 2,
        explanation:
          "Seq Scan with 999,950 Rows Removed by Filter means Postgres performed an O(N) full table scan over 1,000,000 rows and discarded 99.995% of them. Adding CREATE INDEX ON post(author_id) turns this into a sub-millisecond Index Scan.",
      },
      {
        id: "b14",
        topic: "CACHE STAMPEDE MITIGATION",
        prompt:
          "A hot cache entry expires under heavy traffic, and 1,000 concurrent requests simultaneously miss the cache and hammer the database with the same expensive query. Which defense directly stops duplicate concurrent recomputation?",
        options: [
          "Switching from Redis GET to Redis MGET",
          "Single-flight / request coalescing (one request recomputes & refills while concurrent callers await its result), paired with TTL jitter or refresh-ahead",
          "Shortening the cache TTL from 5 minutes to 5 seconds",
          "Increasing the HTTP server thread pool from 200 to 2,000 threads",
        ],
        correctIndex: 1,
        explanation:
          "This failure mode is a cache stampede (thundering herd). Request coalescing (single-flight locking) ensures only one worker queries the DB for a missing key while peers share the in-flight promise, while random TTL jitter and early refresh prevent synchronized expiry.",
      },
      {
        id: "b15",
        topic: "LITTLE'S LAW IN PRODUCTION",
        prompt:
          "An API handles a steady throughput of 200 requests/second with an average end-to-end latency of 100 ms (0.1 s). By Little's Law, what is the average number of requests concurrently in flight?",
        options: [
          "2,000 requests in flight",
          "2 requests in flight",
          "200 requests in flight",
          "20 requests in flight",
        ],
        correctIndex: 3,
        explanation:
          "Little's Law states: L (in-flight concurrency) = λ (throughput) × W (latency) = 200 req/s × 0.1 s = 20 requests in flight on average. If latency jumps to 1.0 s at the same throughput, in-flight concurrency jumps 10× to 200!",
      },
      {
        id: "b16",
        topic: "VIRTUAL THREADS BOTTLENECK TRAP",
        prompt:
          "An endpoint replaces 50 OS threads with Java 21+ Virtual Threads and fires 5,000 concurrent tasks that each run a slow SQL query through a 10-connection HikariCP database pool. What does this change actually accomplish?",
        options: [
          "Waiting tasks park cheaply without tying up OS threads, but throughput is still capped by the 10-connection DB pool (4,990 virtual threads wait)",
          "All 5,000 SQL queries now execute simultaneously inside Postgres",
          "CPU-bound query execution inside Postgres runs 100× faster",
          "HikariCP automatically scales its physical DB connections to 5,000",
        ],
        correctIndex: 0,
        explanation:
          "Virtual threads make waiting cheap—eliminating OS-thread exhaustion when blocked on I/O—but they never widen a downstream bottleneck. The smallest pool or slowest resource in the chain (the 10 DB connections) still sets your throughput limit.",
      },
      {
        id: "b17",
        topic: "BOUNDED ASYNC CONCURRENCY",
        prompt:
          "In Node.js, you must call a 50 ms external API for 100 IDs. Sequential await in a for-of loop takes ~5,000 ms; unbounded Promise.all stampedes the API with 100 simultaneous requests. Using pLimit(10) (concurrency cap of 10), roughly how long does the batch take?",
        options: [
          "~50 ms",
          "~150 ms",
          "~500 ms",
          "~2,500 ms",
        ],
        correctIndex: 2,
        explanation:
          "With at most 10 requests in flight at once, 100 calls at ~50 ms each execute in 100 / 10 = 10 waves × 50 ms ≈ 500 ms—10× faster than sequential execution without overwhelming the downstream service.",
      },
      {
        id: "b18",
        topic: "FLAME GRAPH GEOMETRY",
        prompt:
          "On a CPU flame graph, Stack A forms a tall, razor-thin spire 45 frames high, while Stack B has a wide flat top box only 4 frames high occupying 55% of the chart's width. How should you interpret this?",
        options: [
          "Stack A is slower because height measures wall-clock latency",
          "Stack B's wide top plateau is the primary CPU hotspot (55% of on-CPU samples); the x-axis shows sample share, not chronological time",
          "Stack A ran before Stack B because the x-axis runs left-to-right in time",
          "Stack A caused a memory leak because tall stacks allocate more heap",
        ],
        correctIndex: 1,
        explanation:
          "In a flame graph, box width = share of sampled time (merged and sorted alphabetically, NOT by timestamp). Where a box is wide and exposed at the very top edge, the CPU was directly executing inside that function. Narrow towers are deep call chains that cost very little time.",
      },
      {
        id: "b19",
        topic: "BENCHMARK NOISE & OVERLAP",
        prompt:
          "Across 10 benchmark runs, Baseline A averages 10.2 ms (range 9.8–10.7 ms) and Complex Rewrite B averages 10.0 ms (range 9.5–10.6 ms). What should you do?",
        options: [
          "Ship Rewrite B immediately for a 2% production speedup",
          "Keep only the fastest single run (9.5 ms vs 9.8 ms) and claim a 3% win",
          "Chain five similar unverified tweaks together hoping they add up",
          "Treat them as indistinguishable within noise—undo Rewrite B unless cleaner controlled measurements prove a real distribution shift",
        ],
        correctIndex: 3,
        explanation:
          "When two measurement distributions overlap heavily (9.8–10.7 ms vs 9.5–10.6 ms), a 0.2 ms difference in means is well inside run-to-run variance. Never trade away code readability for a 'speedup' you cannot distinguish from noise.",
      },
      {
        id: "b20",
        topic: "COST PER REQUEST ECONOMICS",
        prompt:
          "A service costs $12,000/month to serve 600,000,000 requests (p99 = 45 ms against a 300 ms SLO). A caching layer trims p99 by 10% (to 40.5 ms) while raising the monthly bill to $36,000. What was the baseline cost per million requests, and is the change a win?",
        options: [
          "$20 per million requests ($0.00002/req) — not a win: tripling cost for a 4.5 ms gain well below the 300 ms SLO wastes budget",
          "$200 per million requests — huge win because lower latency always pays for itself",
          "$2 per million requests — neutral tradeoff",
          "$50 per million requests — win because p99 improved by 10%",
        ],
        correctIndex: 0,
        explanation:
          "$12,000 ÷ 600 million = $0.00002 per request, or $20 per million requests. Because p99 (45 ms) already comfortably beats the 300 ms target, paying 3× infrastructure cost ($24,000/mo extra) for an imperceptible 4.5 ms shave is poor engineering economics.",
      },
    ],
  },

  // =========================================================================
  // SET III (20 Tricky Interview & Exam MCQs)
  // =========================================================================
  {
    id: "set-gamma",
    label: "SET III // ARCHITECTURAL & INTERVIEW BOSS SET",
    subtitle: "20 senior-level traps on hidden quadratics, hardware distances, warehouses, event loops, and JMH",
    questions: [
      {
        id: "c1",
        topic: "NANOSECOND STEP ARITHMETIC",
        prompt:
          "Assume 1 simple CPU step takes 1 nanosecond. At n = 1,000,000 items, an O(n) pass takes ~1 ms (10⁶ steps). Roughly how long does an n(n − 1)/2 pairwise comparison loop take on the same 1,000,000 items?",
        options: [
          "~1 second (~1,000× slower)",
          "~500 seconds / >8 minutes (~5 × 10¹¹ steps)",
          "~50 milliseconds",
          "~10 seconds",
        ],
        correctIndex: 1,
        explanation:
          "n(n − 1)/2 at n = 10⁶ is ~5 × 10¹¹ comparisons. At 1 ns (10⁻⁹ s) per step, 5 × 10¹¹ × 10⁻⁹ s = 500 seconds (>8.3 minutes)—500,000× slower than the 1 ms O(n) HashSet pass.",
      },
      {
        id: "c2",
        topic: "ADD VS MULTIPLY RULE",
        prompt:
          "Function A runs a loop over array X (length n), finishes, and then runs a loop over array Y (length m). Function B nests the loop over Y inside the loop over X. What are their time complexities?",
        options: [
          "A: O(n²) · B: O(n² × m)",
          "A: O(max(n, n²)) · B: O(n + m)",
          "A: O(n + m) · B: O(n × m)",
          "A: O(n) · B: O(n²)",
        ],
        correctIndex: 2,
        explanation:
          "Sequential blocks ADD (AFTER = ADD) and distinct inputs keep distinct letters → Function A is O(n + m). Nested blocks MULTIPLY (INSIDE = MULTIPLY) → Function B runs m steps for each of the n outer rounds = O(n × m).",
      },
      {
        id: "c3",
        topic: "TRIANGULAR INNER LOOP",
        prompt:
          "A candidate claims for (int i = 0; i < n; i++) for (int j = 0; j < i; j++) work(); is O(n log n) because j stops at i instead of n. What is the true tight complexity and why?",
        options: [
          "O(n²) — 0 + 1 + 2 + ... + (n − 1) = n(n − 1)/2, which is ½n² − ½n = Θ(n²)",
          "O(n log n) — the average inner trip is log₂(n)",
          "O(n √n) — half of a square matrix scales with √n",
          "O(n) — most early iterations do almost zero work",
        ],
        correctIndex: 0,
        explanation:
          "The triangular sum 0 + 1 + 2 + ... + (n − 1) equals n(n − 1)/2. Dropping the constant factor 1/2 and the lower-order n/2 term yields Θ(n²)—doubling n still quadruples the total steps.",
      },
      {
        id: "c4",
        topic: "QUEUE DRAINING WITH REMOVE(0)",
        prompt:
          "Draining a 100,000-element Java ArrayList from the front via while (!list.isEmpty()) process(list.remove(0)) performs roughly how many internal element shifts, and what is the right replacement?",
        options: [
          "100,000 shifts (O(n)) — ArrayList uses a ring-buffer head offset",
          "~1,600,000 shifts (O(n log n)) — replace with TreeSet",
          "0 shifts — JVM System.arraycopy aliases memory pages without copying",
          "~5,000,000,000 shifts (O(n²)) — replace with ArrayDeque.pollFirst() for O(1) head removal and O(n) total",
        ],
        correctIndex: 3,
        explanation:
          "ArrayList.remove(0) shifts all remaining elements left by 1 slot: 99,999 + 99,998 + ... + 1 ≈ 5 × 10⁹ moves (O(n²)). ArrayDeque is a contiguous circular buffer supporting O(1) add/remove at both ends.",
      },
      {
        id: "c5",
        topic: "CODE-REVIEW CAPSTONE",
        prompt:
          "toDtos() processes n orders (each with k items) and m customers. Currently, for every order it linearly scans customers, concatenates k item strings with +=, and inserts at index 0 via result.add(0, dto) → O(n·m + n·k² + n²). Pre-indexing customers in a HashMap, using StringBuilder, and appending + reversing at the end gives what average time complexity?",
        options: [
          "O(n log m + k)",
          "O(m + n × k)",
          "O(n + m + k)",
          "O(m × k + n log n)",
        ],
        correctIndex: 1,
        explanation:
          "Building the customer HashMap costs O(m) once. Then for each of the n orders: map lookup is O(1) average, StringBuilder appends k items in O(k), and ArrayList.add at the end is O(1) → O(n × k), plus an optional O(n) reverse. Total: O(m + n × k).",
      },
      {
        id: "c6",
        topic: "PRECOMPUTE + BINARY SEARCH",
        prompt:
          "You must answer q range/membership queries against a static array of n numbers. Instead of scanning all n numbers on every query (O(q × n)), you sort the array once and binary-search each query. What is the total time complexity?",
        options: [
          "O(q log n)",
          "O(n + q log n)",
          "O((n + q) log n), i.e. O(n log n + q log n)",
          "O(n × q / log n)",
        ],
        correctIndex: 2,
        explanation:
          "Sorting once costs O(n log n), and AFTER sorting you run q binary searches at O(log n) each = O(q log n). Because the two phases are sequential, you add both terms: O(n log n + q log n). Dropping n log n would be wrong when q is small!",
      },
      {
        id: "c7",
        topic: "SHRINK-BY-ONE + SCAN RECURRENCE",
        prompt:
          "A recursive function does O(k) work scanning a slice of size k, then makes ONE recursive call of size k − 1: T(n) = T(n − 1) + O(n). What are its time and stack-space complexities?",
        options: [
          "O(n²) time · O(n) space",
          "O(n log n) time · O(log n) space",
          "O(2ⁿ) time · O(n) space",
          "O(n) time · O(n) space",
        ],
        correctIndex: 0,
        explanation:
          "Unlike halving (T(n/2) + O(n) = O(n)), subtracting 1 at each step sums n + (n − 1) + (n − 2) + ... + 1 = n(n + 1)/2 = Θ(n²) time, with n nested active stack frames = O(n) space.",
      },
      {
        id: "c8",
        topic: "TIME-SPACE TRADEOFF",
        prompt:
          "Without mutating or sorting the input array of length n, what are the worst-case (Time, Extra Space) complexities of duplicate detection using pairwise nested loops vs using a HashSet?",
        options: [
          "Nested loops: O(n²), O(n) · HashSet: O(n), O(1)",
          "Nested loops: O(n log n), O(1) · HashSet: O(1), O(n)",
          "Nested loops: O(n²), O(1) · HashSet: O(n) average, O(n)",
          "Nested loops: O(n²), O(log n) · HashSet: O(n log n), O(n)",
        ],
        correctIndex: 2,
        explanation:
          "Pairwise nested loops need only two loop indices (O(1) extra memory) at the cost of O(n²) comparisons. HashSet trades O(n) extra memory (storing seen items) to drop expected time to O(n).",
      },
      {
        id: "c9",
        topic: "MEMORY HIERARCHY HUMAN SCALE",
        prompt:
          "An L1 CPU cache hit takes ~1 ns, whereas fetching from main memory (RAM) after a cache miss takes ~60 to 100 ns. If 1 ns were scaled to 1 second, roughly how long does that single RAM read feel to the CPU?",
        options: [
          "About 3 seconds",
          "Over 1 minute (60 to 100 seconds)",
          "About 15 seconds",
          "About 2 hours",
        ],
        correctIndex: 1,
        explanation:
          "At 1 ns → 1 second, L1 is 1 second, L2 (~4 ns) is ~4 seconds, L3 (~15 ns) is ~15 seconds, and main RAM (~60–100 ns) is 1 to 1.6 minutes of waiting for data to arrive!",
      },
      {
        id: "c10",
        topic: "BOXED STREAM VS INTSTREAM",
        prompt:
          "Why does Java's IntStream.range(0, n).map(i -> i * 2).filter(i -> i % 3 == 0).count() outperform Stream.iterate(0, i -> i + 1).limit(n)... on large n?",
        options: [
          "IntStream automatically runs on all CPU cores in parallel",
          "IntStream pre-computes modulo arithmetic at compile time",
          "Stream.iterate skips JIT compilation permanently",
          "IntStream keeps values as raw 32-bit int primitives, avoiding millions of boxed Integer heap allocations and pointer dereferences",
        ],
        correctIndex: 3,
        explanation:
          "Generic Stream<Integer> boxes primitives into heap Integer objects between stages, inflating memory traffic and GC work. Primitive specializations (IntStream, LongStream, DoubleStream) operate on unboxed primitives with zero per-item allocation.",
      },
      {
        id: "c11",
        topic: "DIAGNOSING GC ALLOCATION CHURN",
        prompt:
          "A Java service suffers frequent Young-Gen GC pauses from millions of short-lived temporary objects that die within microseconds. Why will a live-only heap dump miss them, and what profile finds the exact culprit lines?",
        options: [
          "Dead short-lived objects are already reclaimed or excluded from live heap snapshots; an allocation profile (JFR / async-profiler -e alloc) samples object creation sites directly",
          "Heap dumps only record primitive int[] arrays, never objects",
          "Only a thread dump (jstack) can count bytes allocated per second",
          "Young-Gen objects reside in CPU L1 registers outside JVM heap memory",
        ],
        correctIndex: 0,
        explanation:
          "A live heap dump shows what is still retained in memory right now (great for memory leaks), not high-rate ephemeral garbage that is created and collected every 50 ms. Allocation profiling (-e alloc / JFR TLAB events) pinpoints the exact methods churning allocations.",
      },
      {
        id: "c12",
        topic: "COLUMNAR WAREHOUSE BILLING",
        prompt:
          "On a cloud columnar data warehouse (billed by bytes scanned) where a 200-column events table is partitioned by event_date, why can SELECT * FROM events without a partition filter be shockingly expensive?",
        options: [
          "Columnar storage stores rows as JSON text files that require regex parsing",
          "SELECT * reads every column stripe across every date partition instead of reading only the 2–3 needed columns and pruning untouched partitions",
          "Cloud warehouses charge per character in the SQL query string",
          "Partition columns cannot be used inside a WHERE clause",
        ],
        correctIndex: 1,
        explanation:
          "Columnar warehouses skip unread columns and skip pruned date partitions—and charge for total bytes scanned. Naming only needed columns (SELECT user_id, event_type) and filtering on event_date slashes both I/O and bill.",
      },
      {
        id: "c13",
        topic: "GRAPHQL N+1 BY DEFAULT",
        prompt:
          "Why does a GraphQL query listing 50 posts with each post's author { name } naturally trigger 51 database queries unless you use DataLoader or @BatchMapping?",
        options: [
          "GraphQL opens a separate HTTP TCP connection per field",
          "GraphQL specifications forbid SQL JOIN statements in backend servers",
          "A field resolver on a list item executes independently once per item; DataLoader/@BatchMapping batches all IDs from the same tick into one WHERE id IN (...) query",
          "JSON serialization re-runs the root query once per nested object",
        ],
        correctIndex: 2,
        explanation:
          "GraphQL resolves Post.author per parent Post object, unaware of sibling posts. DataLoader (TypeScript/Java) and Spring's @BatchMapping gather all requested author IDs in that execution frame and fetch them in one batched round-trip.",
      },
      {
        id: "c14",
        topic: "QUEUE BACKPRESSURE",
        prompt:
          "Producers publish 4,000 events/sec into an in-memory/broker queue while consumers can process at most 2,500 events/sec. Without backpressure or load shedding, what happens?",
        options: [
          "Throughput stabilizes at 3,250 events/sec with constant latency",
          "TCP automatically drops duplicate database rows cleanly",
          "Consumer threads speed up proportionally as queue depth increases",
          "Queue depth and consumer lag grow without bound until memory exhausts or every message misses its timeout",
        ],
        correctIndex: 3,
        explanation:
          "Whenever arrival rate exceeds service capacity (4,000 > 2,500), 1,500 items accumulate every second without bound. Healthy systems monitor queue depth/lag and apply backpressure (slowing producers), scale consumers, or shed load early.",
      },
      {
        id: "c15",
        topic: "OPTIMIZING A 3% NON-HOTSPOT",
        prompt:
          "Profiling shows function parseHeader() accounts for 3% of total request time. If you rewrite parseHeader() so it runs instantaneously (0 ms), what is the maximum theoretical speedup of the whole request?",
        options: [
          "At most ~1.03× (~3.1% faster)",
          "About 3.0× faster",
          "About 1.30× (30% faster)",
          "Zero speedup unless CPU usage is 100%",
        ],
        correctIndex: 0,
        explanation:
          "By Amdahl's Law with p = 0.03 and s → ∞, max speedup = 1 / (1 − 0.03) = 1 / 0.97 ≈ 1.0309×. Even perfection on a 3% slice moves total latency by barely 3%—always measure and attack the widest hotspot first.",
      },
      {
        id: "c16",
        topic: "NODE.JS EVENT LOOP BLOCKING",
        prompt:
          "In a single-process Node.js server, one request triggers a synchronous 450 ms CPU-intensive hash calculation on the main thread. What happens to lightweight /ping requests arriving during those 450 ms?",
        options: [
          "Node preemptively time-slices JavaScript functions every 10 ms",
          "Every other request on that Node process stalls waiting for the event loop until the 450 ms synchronous function returns",
          "libuv automatically migrates synchronous JavaScript loops onto its C++ thread pool",
          "/ping succeeds immediately because HTTP keep-alive bypasses JavaScript",
        ],
        correctIndex: 1,
        explanation:
          "Node executes JavaScript on a single event-loop thread. While libuv offloads async I/O, synchronous CPU loops monopolize the main thread and freeze all concurrent requests. Move heavy CPU tasks to node:worker_threads via a bounded worker pool.",
      },
      {
        id: "c17",
        topic: "RETRY STORMS & JITTER",
        prompt:
          "When an overloaded downstream service begins timing out, why do immediate uncapped retries make the outage worse, and how must retries be configured?",
        options: [
          "Retries bypass TLS session resumption; disable HTTPS on retries",
          "Retries clear CPU branch predictors; pin retries to core 0",
          "Synchronized retries multiply incoming traffic onto an already failing service; pair retries with a strict retry budget and exponential backoff + random jitter",
          "HTTP retries force full garbage collection on the client",
        ],
        correctIndex: 2,
        explanation:
          "Without a retry budget and randomized backoff (jitter), thousands of clients retry in lockstep waves, multiplying load right as the server struggles to recover—turning a brief blip into a cascading meltdown.",
      },
      {
        id: "c18",
        topic: "JMH @FORK ISOLATION",
        prompt:
          "In a JMH microbenchmark that already includes @Warmup iterations and Blackhole.consume(), why is @Fork(2) (or more) still essential?",
        options: [
          "@Fork splits a single loop across 2 CPU cores in parallel",
          "@Fork disables the HotSpot C2 JIT compiler so bytecode runs deterministically",
          "@Fork clears the OS filesystem disk cache between iterations",
          "A single JVM process can settle into one specific JIT inlining/memory profile; running fresh forked JVMs measures run-to-run JVM variance",
        ],
        correctIndex: 3,
        explanation:
          "HotSpot's profile-guided JIT optimizations and heap layout can vary between JVM launches. Running multiple isolated JVM forks (@Fork) ensures your conclusion isn't an artifact of one lucky compilation profile.",
      },
      {
        id: "c19",
        topic: "OPENTELEMETRY TRACE SIGNATURES",
        prompt:
          "In an OpenTelemetry distributed trace waterfall for one slow HTTP request, you see a 'comb' of 120 tiny, identical 2 ms SELECT spans lined up under one service span. What bug have you just found?",
        options: [
          "An N+1 query loop making 120 serial round-trips instead of batching",
          "A deadlock between two database transactions",
          "A memory leak in the OpenTelemetry exporter",
          "A missing gzip header on the HTTP response",
        ],
        correctIndex: 0,
        explanation:
          "A repeating comb of identical short spans whose count scales with result size is the unmistakable visual fingerprint of an N+1 query loop in distributed tracing.",
      },
      {
        id: "c20",
        topic: "ORDER OF ATTACK & TEST ORACLES",
        prompt:
          "When optimizing a measured hot path toward a target (e.g., p99 < 300 ms), what is the highest-leverage order of attack, and how can you verify a tricky fast rewrite stays bug-free?",
        options: [
          "1. Bitwise micro-tweaks → 2. Object pooling → 3. I/O → 4. Algorithm; test only 3 manual inputs",
          "1. Algorithm → 2. I/O round-trips → 3. Allocations → 4. Micro-tweaks; test the fast version against the simple version with property-based tests",
          "1. Add more threads → 2. Increase RAM → 3. Disable GC → 4. Rewrite in C",
          "1. Allocations → 2. Micro-tweaks → 3. Algorithm → 4. I/O; delete the simple code immediately",
        ],
        correctIndex: 1,
        explanation:
          "Algorithmic improvements (O(n²) → O(n)) yield 100×+ wins; cutting I/O round-trips often yields ~10×; allocation fixes yield ~1.1–2×; micro-tweaks yield mere percents. Keeping the simple, obviously correct function as an oracle in property-based tests catches subtle edge-case bugs across thousands of generated inputs.",
      },
    ],
  },
];
