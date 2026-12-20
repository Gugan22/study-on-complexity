# Programming Complexities: On-Screen Content

Only what appears on the slides: titles, text, tables and code. No speaker script and no animation notes (those live in the build prompt). CORE slides always show. DEEP slides are bonus pages.

Modules 0 to 3 come from the blunt-voice deck. Modules 4 to 10 are new drafts in the same voice and have not been reviewed yet, so check their numbers before presenting.

## Module 0: Opening

### 0.1 · Title · CORE

PROGRAMMING COMPLEXITIES

why code gets slow, and how to stop it

`$ _`

### 0.2 · The promise · CORE

- Every idea today comes with a number.
- `n = 1,000,000` and `O(n²)` = 1,000,000,000,000 steps.

### 0.3 · The map · CORE

1. Why performance matters
2. Big O, where it bites
3. Beyond Big O: hardware and memory
4. I/O is the real n
5. Concurrency and tail latency
6. Measure, don't guess
7. Modern practices
8. When not to optimize
9. Hands-on challenge

## Module 1: Why performance matters

### 1.1 · Slow code costs real things · CORE

Slow code costs you three things:

- Users. They wait, then they leave.
- Money. You rent more servers.
- Uptime. Traffic spikes and the site falls over.

### 1.2 · Small waste times scale · CORE

- 5 ms wasted per request
- × 10,000,000 requests a day
- = 50,000 seconds, about 13.9 hours of server time. Every day.

### 1.3 · Averages hide pain · CORE

- 1,000 requests: 980 take 50 ms, 20 take 2,000 ms
- Average: 89 ms. Looks great.
- p99: 2,000 ms. 1 request in 50 waits 2 seconds.

### 1.4 · Demo: same code, bigger input · CORE

| n | Version A: compare every pair | Version B: remember what we saw |
| --- | --- | --- |
| 1,000 | about 500,000 steps (0.5 ms) | 1,000 steps |
| 100,000 | about 5,000,000,000 steps (5 s) | 100,000 steps |
| 1,000,000 | about 500,000,000,000 steps (8 minutes) | 1,000,000 steps |

Times assume 1 nanosecond per step.

```java
// Version A: compare every pair
static boolean hasDuplicateA(int[] a) {
    for (int i = 0; i < a.length; i++)
        for (int j = i + 1; j < a.length; j++)
            if (a[i] == a[j]) return true;
    return false;
}

// Version B: remember what we have seen
static boolean hasDuplicateB(int[] a) {
    Set<Integer> seen = new HashSet<>();
    for (int x : a)
        if (!seen.add(x)) return true;
    return false;
}
```

### 1.5 · Takeaway · CORE

- Slow code isn't magic.
- It's maths you can do before you run it.
- Next: how.

## Module 2: Big O, where it bites

### 2.1 · Title: Big O · CORE

BIG O: where it bites

predict slowness before you run the code

### 2.2 · Ask the right question · CORE

- Wrong question: 'Is this code fast?'
- Right question: 'What happens when the data gets bigger?'

### 2.3 · Step 0: find n · CORE

- n = how many things the code works on
- a list of 500 orders: n = 500
- a string of 20 characters: n = 20
- a table of 2 million rows: n = 2,000,000

### 2.4 · Count steps, not seconds · CORE

- A step = one simple action: add, compare, read, assign
- `for (int x : list) total += x;`
- 5 items = 5 steps

### 2.5 · The doubling question · CORE

Double n. What happens to the work?

| The work... | Its name |
| --- | --- |
| stays the same | O(1) |
| goes up by one step | O(log n) |
| doubles | O(n) |
| a little more than doubles | O(n log n) |
| becomes 4 times bigger | O(n²) |
| gets squared | O(2ⁿ) |

### 2.6 · Cleanup rule 1: drop constants · CORE

- 3n is n
- 100n is n
- n + 10 is n
- Double the data, double the work. Same shape, same name.

### 2.7 · Cleanup rule 2: drop the small term · CORE

- n² + n is n²
- When n = 1,000: n² = 1,000,000 and n = 1,000
- The small term is 0.1% of the total.

### 2.8 · Cleanup rule 3: plan for the worst case · CORE

- Find a name in a list of n names
- Lucky: it's first (1 step)
- Unlucky: it's last, or missing (n steps)
- Big O says: n

### 2.9 · The ladder, from cheap to scary · CORE

| Name | Big O | If n doubles | Steps when n = 1,000,000 |
| --- | --- | --- | --- |
| Constant | O(1) | no change | 1 |
| Logarithmic | O(log n) | one more step | about 20 |
| Linear | O(n) | 2× | 1,000,000 |
| Linearithmic | O(n log n) | a little over 2× | about 20,000,000 |
| Quadratic | O(n²) | 4× | 1,000,000,000,000 |
| Exponential | O(2ⁿ) | the work is squared | n = 50 needs about 10¹⁵ |

### 2.10 · O(1): constant · CORE

- O(1): the work doesn't depend on n
- `scores[2]` and `map.get(key)`
- Coat check: 10 coats or 10,000, you hand over ticket 57 and walk straight to hook 57

### 2.11 · O(log n): halving · CORE

- O(log n): every step throws away half of what's left
- Guess a number from 1 to 1,000,000: about 20 guesses
- 1,000,000,000 numbers: about 30 guesses
- The data must be sorted

```java
int binarySearch(int[] a, int target) {      // a must be sorted
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;   // throw away the left half
        else hi = mid - 1;                   // throw away the right half
    }
    return -1;
}
```

### 2.12 · O(n): linear · CORE

- O(n): touch every item once
- Double the data, double the work.
- You can't find the biggest value without looking at all of them.

```java
int max(int[] a) {
    int best = a[0];
    for (int x : a) if (x > best) best = x;
    return best;
}
```

### 2.13 · O(n log n): sorting · CORE

- O(n log n): the price of putting things in order
- 8 items: 3 levels × 8 items = 24 steps
- 1,000,000 items: 20 levels × 1,000,000 = about 20,000,000 steps
- `Arrays.sort`, `Collections.sort`, `list.sort`

### 2.14 · O(n²): quadratic · CORE

- O(n²): every item meets every other item
- 10 people: 45 handshakes
- 100 people: 4,950 handshakes
- 1,000 people: 499,500 handshakes
- 10 times the data means 100 times the work

```java
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++)
        compare(a[i], a[j]);     // n(n-1)/2 comparisons
```

### 2.15 · O(2ⁿ): exponential · CORE

- O(2ⁿ): every extra item doubles the work
- Naive Fibonacci calls:
- n = 20: 21,891
- n = 30: 2,692,537
- n = 40: 331,160,281
- Add 10 to n and the work grows over 100 times.

```java
int fib(int n) {
    if (n <= 1) return n;
    return fib(n - 1) + fib(n - 2);   // two calls every time
}
```

### 2.16 · The 5-step recipe · CORE

1. Say what n is.
2. Every loop: how many times does it run?
3. Every line inside: what does it really cost?
4. Inside means MULTIPLY. After means ADD.
5. Drop constants and small terms. Keep the worst case.

### 2.17 · Rule 1: one simple step is O(1) · CORE

- A simple step: `x = a + b`, `arr[i]`, `map.get(key)`, `list.size()`
- Three simple steps in a row? Still O(1).
- A fixed number of steps never grows with n.

```java
int total = a + b;      // 1 step
int c = total * 2;      // 1 step
int d = c - 1;          // 1 step   → 3 steps = O(1), drop the 3
```

### 2.18 · Rule 2: a loop is (how many times) × (cost of one round) · CORE

- loop cost = how many times × cost of one round
- `for (int x : a) sum += x;`
- n times × O(1) = O(n)

### 2.19 · Rule 3: a loop inside a loop means MULTIPLY · CORE

- For EACH outer item, the inner loop runs all the way. So multiply.
- n outer × n inner = n × n = O(n²)
- n outer × m inner = O(n × m)
- n outer × 10 inner = n × 10 = O(n)

```java
for (int i = 0; i < n; i++)          // n times
    for (int j = 0; j < n; j++)      // n times for each i
        work();                      // n × n = O(n²)

for (int i = 0; i < n; i++)
    for (int j = 0; j < 10; j++)     // always 10, however big n is
        work();                      // n × 10 = O(n)
```

### 2.20 · Rule 4: one after another means ADD · CORE

- One block finishes. Then the next one starts.
- Add the costs. Keep the biggest.
- n + n² is O(n²)

```java
for (int x : a) sum += x;                  // n
for (int i = 0; i < n; i++)
    for (int j = 0; j < n; j++) work();    // n²
// total: n + n²  →  O(n²)
```

### 2.21 · ADD or MULTIPLY? · CORE

- AFTER = ADD
- INSIDE = MULTIPLY

| Code | Answer |
| --- | --- |
| a loop over n, then another loop over n | n + n = 2n, so O(n) |
| a loop over n with a loop over n inside | n × n, so O(n²) |
| a loop over n, then a loop over m | n + m |
| a loop over n with a loop over m inside | n × m |

### 2.22 · Rule 5: watch how the counter moves · CORE

| The counter... | Example | Runs about | Big O |
| --- | --- | --- | --- |
| goes up by 1 | `i++` | n times | O(n) |
| goes up by a fixed amount | `i += 5` | n/5 times | O(n) |
| doubles or triples | `i *= 2` | log n times | O(log n) |
| halves | `i /= 2` | log n times | O(log n) |

```java
for (int i = 1; i < n; i *= 2) work();   // i = 1, 2, 4, 8, ...  → log n times
```

### 2.23 · Tricky loops · DEEP

| Loop | How many steps | Big O |
| --- | --- | --- |
| `for (i = 1; i * i <= n; i++)` | stops at the square root of n | O(√n) |
| `for i < n: for j < i` | 0 + 1 + 2 + ... + (n−1) ≈ n²/2 | O(n²) |
| `for (i = 1; i < n; i *= 2): for j < i` | 1 + 2 + 4 + ... + n/2, which is less than n | O(n) |
| `for i = 1..n: for (j = i; j <= n; j += i)` | n/1 + n/2 + n/3 + ... ≈ n log n | O(n log n) |

### 2.24 · Rule 6: a call inside a loop costs its own price · CORE

- A method call can be a loop in disguise.
- If `blocked` is a List: `contains` costs O(m), so n × m
- If `blocked` is a HashSet: `contains` costs O(1), so n

```java
for (Order o : orders) {                      // n times
    if (blocked.contains(o.userId())) flag(o);   // what does contains cost?
}
```

### 2.25 · What common calls really cost · CORE

| Call | Cost |
| --- | --- |
| `array[i]`, `ArrayList.get(i)` | O(1) |
| `LinkedList.get(i)` | O(n) |
| `list.contains(x)`, `list.indexOf(x)` | O(n) |
| `HashSet.contains`, `HashMap.get` and `put` | O(1) on average |
| `TreeMap.get`, `put` | O(log n) |
| `ArrayList.add(x)` at the end | O(1) amortized |
| `ArrayList.add(0, x)`, `remove(0)` | O(n) |
| `ArrayDeque` add and remove at either end | O(1) |
| `Arrays.sort`, `Collections.sort` | O(n log n) |
| `String +`, `substring`, `clone`, `new ArrayList<>(other)` | O(length) |
| TypeScript `arr.includes`, `indexOf` | O(n) |
| TypeScript `Set.has`, `Map.get` | O(1) on average |
| TypeScript spread `[...a]`, `{...o}`, `slice` | O(size) |

### 2.26 · Rule 7: if/else and early exit · CORE

- if / else: count the more expensive branch
- break or return early: doesn't change the worst case

```java
if (isRare) {
    sortEverything(items);     // O(n log n)
} else {
    return items.get(0);       // O(1)
}
// worst case: O(n log n)

for (int i = 0; i < n; i++)
    for (int j = 0; j < n; j++)
        if (a[i] == b[j]) break;   // only helps when a match exists
// worst case: no matches, so n × n = O(n²)
```

### 2.27 · Rule 8: two inputs, two letters · CORE

- Two different collections get two different letters: n and m
- loop over n with a loop over m inside: n × m
- loop over n, then a loop over m: n + m
- Write n² only when both loops walk the same collection

### 2.28 · Rule 9: recursion, step 1: draw the tree · CORE

- Recursion = a function that calls itself
- Draw every call as a box. You get a tree.
- Time = total number of calls × work inside each call
- Space = how deep the tree goes (those calls are all waiting at the same time)
- f(3): 1 + 2 + 4 + 8 = 15 calls, depth 3

```java
long f(int n) {
    if (n == 0) return 1;
    return f(n - 1) + f(n - 1);   // 2 calls, each on n - 1
}
```

### 2.29 · Recursion, step 2: the four shapes · CORE

(work inside each call is O(1))

| Shape | Example | Calls | Time | Space (depth) |
| --- | --- | --- | --- | --- |
| 1 call on n − 1 | add up 1 to n | n | O(n) | O(n) |
| 1 call on n / 2 | binary search | log n | O(log n) | O(log n) |
| 2 calls on n − 1 | naive Fibonacci | about 2ⁿ | O(2ⁿ) | O(n) |
| 2 calls on n / 2 | split in halves | about 2n | O(n) | O(log n) |

### 2.30 · Recursion with work in each call · DEEP

| Shape | Work per call | Total | Example |
| --- | --- | --- | --- |
| 2 calls on n / 2 | O(n) | n per level × log n levels = O(n log n) | merge sort |
| 1 call on n / 2 | O(n) | n + n/2 + n/4 + ... < 2n = O(n) | halve, then scan |
| 1 call on n − 1 | O(n) | n + (n−1) + ... + 1 ≈ n²/2 = O(n²) | scan, then recurse |

### 2.31 · Space rules · CORE

- Space = extra memory alive at the same time
- a few variables: O(1)
- a new list or set that grows with n: O(n)
- recursion: the depth of the call tree
- changing the input in place: O(1) extra

| Has-duplicate version | Time | Space |
| --- | --- | --- |
| nested loops | O(n²) | O(1) |
| HashSet | O(n) | O(n) |

### 2.32 · Worked example 1: run the recipe on dedupe · CORE

1. n = the size of `in`
2. The loop runs n times.
3. Inside: `out.contains(x)` scans `out`, up to n items when all are different. `out.add(x)` is O(1).
4. A call inside a loop: multiply. n × n.
5. Answer: O(n²)

```java
List<Integer> dedupe(List<Integer> in) {         // n items
    List<Integer> out = new ArrayList<>();
    for (int x : in) {
        if (!out.contains(x)) out.add(x);
    }
    return out;
}

// Fix: O(n) time, O(n) space, keeps the order
List<Integer> dedupeFast(List<Integer> in) {
    return new ArrayList<>(new LinkedHashSet<>(in));
}
```

### 2.33 · Worked example 2: String += in a loop · CORE

1. n = number of parts, L = characters per part
2. The loop runs n times.
3. `+=` builds a new String and copies the old one. Round i copies about i × L characters.
4. Add them: L × (1 + 2 + ... + n) ≈ L × n² / 2
5. Answer: O(n² × L)

- n = 10,000 and L = 10: about 500,000,000 character copies
- With a StringBuilder: O(n × L), about 100,000 characters

```java
String result = "";
for (String p : parts)             // n parts, each about L characters
    result += p + ",";              // copies everything so far

// Fix
StringBuilder sb = new StringBuilder();
for (String p : parts) sb.append(p).append(',');   // O(n × L)
String fixed = sb.toString();
```

### 2.34 · Worked example 3: a code-review capstone · DEEP

Three problems in one method (n orders, m customers, k items per order):

| Problem | Cost |
| --- | --- |
| searching customers for every order | O(n × m) |
| `summary +=` for every item | O(n × k²) |
| `result.add(0, ...)` | O(n²) |

Total: O(n × m + n × k² + n²). After the fixes: O(m + n × k).

```java
// before
List<OrderDto> toDtos(List<Order> orders, List<Customer> customers) {
    List<OrderDto> result = new ArrayList<>();
    for (Order o : orders) {
        Customer c = null;
        for (Customer cu : customers) {
            if (cu.id().equals(o.customerId())) { c = cu; break; }
        }
        String summary = "";
        for (Item it : o.items()) summary += it.name() + ';';
        result.add(0, new OrderDto(o.id(), c, summary));
    }
    return result;
}

// after: O(m + n × k)
List<OrderDto> toDtos(List<Order> orders, List<Customer> customers) {
    Map<String, Customer> byId = new HashMap<>();
    for (Customer cu : customers) byId.putIfAbsent(cu.id(), cu);       // O(m)

    List<OrderDto> result = new ArrayList<>(orders.size());
    for (Order o : orders) {                                           // n
        Customer c = byId.get(o.customerId());                         // O(1) average
        StringBuilder summary = new StringBuilder();
        for (Item it : o.items()) summary.append(it.name()).append(';'); // k
        result.add(new OrderDto(o.id(), c, summary.toString()));
    }
    Collections.reverse(result);      // O(n), only if the old order matters
    return result;
}
```

### 2.35 · Looks like one loop, is really two · CORE

The usual suspects. Every one of them is Rule 6, a call inside a loop:

- `list.contains(x)` inside a loop
- `list.remove(0)` or `list.add(0, x)` inside a loop
- `linkedList.get(i)` inside a loop
- `str += x` inside a loop
- `{ ...acc }` or `[...acc]` inside `reduce`
- nested loops that match two lists by id

### 2.36 · Suspect 1: contains inside a loop · CORE

- 100,000 orders × 100,000 blocked users = 10,000,000,000 comparisons
- about 10 seconds at 1 nanosecond per step
- With a HashSet: 100,000 + 100,000 = 200,000 steps

```java
// before: O(n × m)
List<String> blocked = loadBlockedUsers();
for (Order o : orders)
    if (blocked.contains(o.userId())) flag(o);

// after: O(n + m)
Set<String> blockedSet = new HashSet<>(blocked);
for (Order o : orders)
    if (blockedSet.contains(o.userId())) flag(o);
```

### 2.37 · Suspect 2: shifting and walking · CORE

- `ArrayList.remove(0)` and `add(0, x)` shift every other item: O(n) each
- emptying a list of 100,000 this way: about 5,000,000,000 item moves
- `LinkedList.get(i)` walks node by node: O(n) each
- Fix: `ArrayDeque` for queues, a for-each loop for walking

```java
// before: O(n²)
while (!list.isEmpty()) process(list.remove(0));      // ArrayList

// after: O(n)
Deque<Task> queue = new ArrayDeque<>(list);
while (!queue.isEmpty()) process(queue.pollFirst());

// before: O(n²) on a LinkedList
for (int i = 0; i < linked.size(); i++) total += linked.get(i);

// after: O(n)
for (int x : linked) total += x;
```

### 2.38 · Suspect 3: reduce with spread (TypeScript) · CORE

- `{ ...acc }` copies the whole object in every round
- n = 10,000: about 50,000,000 property copies
- Fix: build a Map once, or change one object in place

```ts
// before: O(n²)
const byId = users.reduce(
  (acc, u) => ({ ...acc, [u.id]: u }),
  {} as Record<string, User>
);

// after: O(n)
const byId2 = new Map(users.map(u => [u.id, u] as const));
```

### 2.39 · More suspects · DEEP

- Hand-rolled join (nested loops matching two lists by id): O(n × m). Fix: build a Map from one side, then O(n + m).
- `a.removeAll(b)` when b is a List: O(n × m). Fix: `a.removeAll(new HashSet<>(b))`, then O(n + m).
- `s.substring(i)` inside a loop copies the rest of the string each time: O(n²). Fix: use index arithmetic or `s.startsWith(prefix, i)`.
- Sorting inside a loop: O(n × n log n). Fix: sort once, outside.

### 2.40 · The four fix patterns · CORE

1. Precompute a Map or Set. Pay O(m) once, save O(m) on every lookup.
2. Sort once, then binary search or two pointers. Pay O(n log n) once, then each lookup is O(log n).
3. Remember answers (memoize). Never solve the same question twice.
4. Pick the right collection. The right structure already has the fast operation.

### 2.41 · Pick the right collection · CORE

| I need to... | Use | Cost |
| --- | --- | --- |
| check if something is in a group | `HashSet` | O(1) |
| find a value by its key | `HashMap` | O(1) |
| keep sorted order, or find the next bigger item | `TreeMap`, `TreeSet` | O(log n) |
| a queue or a stack | `ArrayDeque` | O(1) |
| read an item by position | `ArrayList` | O(1) |
| remove duplicates and keep order | `LinkedHashSet` | O(1) each |

TypeScript: use `Set` and `Map` for lookups, arrays for order.

### 2.42 · Demo: List vs HashSet with JMH · CORE

- Sizes: 1,000, 10,000 and 100,000
- Predict first: the List time grows about 10× each step. The HashSet time stays flat.

```java
// imports: org.openjdk.jmh.annotations.*, java.util.*, java.util.concurrent.TimeUnit
@State(Scope.Benchmark)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.NANOSECONDS)
public class ContainsBench {
    @Param({"1000", "10000", "100000"})
    int size;

    List<Integer> list = new ArrayList<>();
    Set<Integer> set = new HashSet<>();

    @Setup
    public void setup() {
        for (int i = 0; i < size; i++) { list.add(i); set.add(i); }
    }

    @Benchmark
    public boolean listContains() { return list.contains(size - 1); }   // worst case: last item

    @Benchmark
    public boolean setContains() { return set.contains(size - 1); }
}
```

### 2.43 · Demo: reduce with spread (TypeScript) · CORE

- Sizes: 1,000, 5,000 and 10,000
- Predict first: 5× the data should cost roughly 25× the time, and 10× the data roughly 100×
- Then run the Map version: it grows about 5× and 10×

```ts
type User = { id: string };

function timeSpread(n: number): number {
  const users: User[] = Array.from({ length: n }, (_, i) => ({ id: String(i) }));
  const t0 = performance.now();
  users.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<string, User>);
  return performance.now() - t0;
}

for (const n of [1000, 5000, 10000]) console.log(n, timeSpread(n).toFixed(1), 'ms');
```

### 2.44 · The doubling test · DEEP

Run the code at n, 2n, 4n and 8n. Watch how the time grows each step.

| Time grows by | Likely Big O |
| --- | --- |
| about 1× | O(1) |
| barely more | O(log n) |
| about 2× | O(n) |
| a bit over 2× | O(n log n) |
| about 4× | O(n²) |
| about 8× | O(n³) |

### 2.45 · Takeaway · CORE

- In every code review ask: what is n, and where does it come from?
- For every line inside a loop ask: what does this line really cost?
- THEN = ADD. INSIDE = MULTIPLY.
- Counter adds: n. Counter doubles or halves: log n.
- Calls hide loops.

## Module 3: Beyond Big O, hardware and memory

### 3.1 · Title · CORE

BEYOND BIG O

same Big O, very different speed

### 3.2 · Not all steps cost the same · CORE

- Big O counts steps.
- It doesn’t say how long each step takes.
- Same Big O does not mean same speed.
- A step with its data close by is cheap. A step that has to fetch data from far away is expensive.

### 3.3 · Memory has distances · CORE

| Where the data is | Typical access time | Typical size |
| --- | --- | --- |
| L1 cache | about 1 ns | tens of KB |
| L2 cache | about 3 to 5 ns | hundreds of KB to a few MB |
| L3 cache | about 10 to 20 ns | tens of MB |
| Main memory (RAM) | about 60 to 100 ns | GBs |

If L1 took 1 second, RAM would take over a minute.

### 3.4 · Cache lines: neighbours are nearly free · CORE

- The CPU never fetches one number. It fetches a 64-byte block, called a cache line.
- 64 bytes = 16 ints in a row
- Next to what you just used = already in the cache = nearly free

### 3.5 · Demo: row by row vs column by column · CORE

- Both versions are O(N²) and do the same 16,000,000 additions.
- Predict first: which is faster, and by how much?
- Expect the column version to be several times slower. The exact factor depends on the machine.

```java
int N = 4096;
int[][] grid = new int[N][N];          // 16 million ints, about 64 MB
long sum = 0;

// A: row by row
for (int r = 0; r < N; r++)
    for (int c = 0; c < N; c++)
        sum += grid[r][c];

// B: column by column
for (int c = 0; c < N; c++)
    for (int r = 0; r < N; r++)
        sum += grid[r][c];
```

### 3.6 · Arrays vs linked lists · CORE

- ArrayList: items side by side in one block
- LinkedList: every node points to the next one, which can be anywhere in memory
- Both are O(n) to walk, but the array is almost always faster
- Default choice: `ArrayList` for lists and `ArrayDeque` for queues

### 3.7 · int\[\] vs List\<Integer> · CORE

| Structure | Bytes per value | 10 million values |
| --- | --- | --- |
| `int[]` | 4 | about 40 MB |
| `ArrayList<Integer>` | about 20 | about 200 MB |
| `LinkedList<Integer>` | about 40 | about 400 MB |

Typical 64-bit HotSpot JVM with compressed references. Integers from -128 to 127 are shared, so they cost less.

### 3.8 · Boxing traps · CORE

- Boxing = wrapping an int in an Integer object. Autoboxing does it silently.
- Cost: more memory, an extra hop, and more objects for the garbage collector
- Care about it in hot loops and big collections. Don’t contort small code.

```java
Long total = 0L;                          // boxed
for (int i = 0; i < n; i++) total += i;   // unbox, add, box a new Long each round

long total2 = 0L;                         // primitive: no objects at all

long a = Stream.iterate(0, i -> i + 1).limit(n)
               .map(i -> i * 2).filter(i -> i % 3 == 0).count();   // Integer objects

long b = IntStream.range(0, n)
               .map(i -> i * 2).filter(i -> i % 3 == 0).count();   // no objects
```

### 3.9 · Garbage and the GC · CORE

- Java cleans up unused objects automatically. The cleaner is the garbage collector (GC).
- Creating one object is cheap. Creating millions per second is not.
- Costs: memory traffic, more GC runs, pauses
- Usual sources: `String +=` in loops, boxing, temporary lists and streams in hot code, new objects in tight loops

### 3.10 · Measure the garbage · CORE

- JMH flag: `-prof gc`
- Column to read: `gc.alloc.rate.norm` = bytes allocated per operation
- Goal: make that number smaller

```
java -jar benchmarks.jar -prof gc
```

### 3.11 · Amortized vs worst case · CORE

- Amortized = the average over a long run of operations
- `ArrayList.add` is O(1) amortized
- Most adds are cheap. When the array is full, Java makes one about 1.5× bigger and copies everything. That single add is O(n).
- 1,000,000 adds: about 29 resizes and about 2.4 million element copies

### 3.12 · HashMap resizing and pre-sizing · CORE

- A HashMap starts with 16 slots and doubles when it’s 75% full
- 1,000,000 entries: about 17 resizes, and every resize moves every entry
- If you know the size, say so up front
- Trap: `new HashMap<>(1000)` makes 1,024 slots, which still resizes at the 769th entry

```java
List<Order> orders = new ArrayList<>(expectedCount);           // no resizes
Map<String, Order> byId = HashMap.newHashMap(expectedCount);   // Java 19 and later
```

### 3.13 · Demo: the resize spike in max latency · CORE

- Run twice: with `new ArrayList<>()` and with `new ArrayList<>(n)`
- Predict first: the median barely changes, but the max shrinks by orders of magnitude
- To rule out GC, add `-Xlog:gc` and check that the spikes line up with the resizes

```java
import java.util.*;

public class ResizeSpike {
    public static void main(String[] args) {
        int n = 5_000_000;
        List<Object> list = new ArrayList<>();       // second run: new ArrayList<>(n)
        Object item = new Object();                  // reuse one object, so we measure only the list
        long[] times = new long[n];

        for (int i = 0; i < n; i++) {
            long t0 = System.nanoTime();
            list.add(item);
            times[i] = System.nanoTime() - t0;
        }

        Arrays.sort(times);
        System.out.printf("median=%d ns  p99=%d ns  max=%d ns%n",
                times[n / 2], times[(int) (n * 0.99)], times[n - 1]);
    }
}
```

### 3.14 · Space: heap, stack and trade-offs · DEEP

- Heap: where objects live. Limited by `-Xmx`. Too much gives `OutOfMemoryError`.
- Stack: where recursion lives. Too deep gives `StackOverflowError`. Simple methods often fail somewhere around 10,000 to 20,000 frames, depending on settings.
- Caches, maps and memoization buy time with memory.
- More memory isn’t always faster: bigger data spreads over more cache lines and gives the GC more to scan.

### 3.15 · TypeScript and V8: keep shapes stable · CORE

- V8 (Node and Chrome) gives objects with the same fields in the same order one shared shape. Shared shapes make property access fast.
- Create objects with the same fields, in the same order, in the constructor
- Avoid `delete`. Set the field to `undefined`, or use a Map.
- Keep arrays full and of one type. Avoid holes such as `new Array(1000)`.

```ts
class Point { constructor(public x: number, public y: number) {} }   // stable shape

const a = { x: 1, y: 2 };
const b = { y: 2, x: 1 };   // same fields, different order: different shape
delete a.x;                 // often pushes the object into slow dictionary mode
```

### 3.16 · Takeaway: five questions · CORE

1. Is the data side by side, or does the code chase pointers?
2. How many objects does each operation create?
3. Is anything boxed that could be a primitive?
4. Does anything grow by copying? Can I pre-size it?
5. Do I care about the average, or the worst moment?

Then measure. That’s module 6.

## Module 4: I/O is the real n

### 4.1 · Title · CORE

I/O IS THE REAL n

your loops are cheap. the trips are not.

### 4.2 · A trip costs more than your loops · CORE

| What | About how long | In simple steps (1 ns each) |
| --- | --- | --- |
| a function call in your own process | 1 to 10 ns | 1 to 10 |
| a read from RAM | 60 to 100 ns | about 100 |
| a read from a fast SSD | about 100 µs | about 100,000 |
| a network round trip inside one data center | about 0.5 ms | about 500,000 |
| a database query | 1 to 10 ms | 1,000,000 to 10,000,000 |
| a call to another region | 50 to 150 ms | 50,000,000 to 150,000,000 |

Rough numbers. They change with hardware and load.

One database query costs about a million simple steps.

### 4.3 · The new rule · CORE

Count round trips before you count loop iterations.

- A loop of 1,000,000 simple steps: about 1 ms
- One database query: about 1 to 10 ms
- 1,000 queries at 2 ms each: 2 seconds

### 4.4 · N+1: the classic · CORE

- 1 query: load 100 posts
- then 100 queries: load the author of each post
- = 101 round trips
- at 2 ms per query: 202 ms
- batched (posts, then all authors at once): 2 queries, about 4 ms

```java
List<Post> posts = postRepo.findAll();            // 1 query
for (Post p : posts) {
    String name = p.getAuthor().getName();        // lazy load: 1 query per post
}
```

### 4.5 · Spot it · CORE

- In the logs: the same query again and again, only the id changes
- In a trace: a comb of identical short spans under one request
- In the numbers: queries per request grow with the size of the result

```
select * from post
select * from author where id = 1
select * from author where id = 2
select * from author where id = 3
... 97 more
```

### 4.6 · Four ways to fix N+1 · CORE

1. Join: fetch posts and authors in one query
2. Batch: ask for all the authors at once (`where id in (...)`)
3. DataLoader: collect ids during the request, send one batch
4. Cache: when the same ids repeat

Pay the trip once, not n times.

### 4.7 · Java and JPA fixes · CORE

```java
// 1. JOIN FETCH: one query with a join
@Query("select p from Post p join fetch p.author")
List<Post> findAllWithAuthor();

// 2. @EntityGraph: same idea, no query text
@EntityGraph(attributePaths = {"author"})
List<Post> findAll();

// 3. @BatchSize: lazy Author proxies load in groups of 50
@Entity
@BatchSize(size = 50)
class Author { /* ... */ }
```

### 4.8 · GraphQL batching in Java · DEEP

- A GraphQL field on a list runs once per item, so it is N+1 by default
- Spring for GraphQL: `@BatchMapping` receives the whole list at once
- Plain graphql-java: the `java-dataloader` library

```java
@BatchMapping
public Map<Post, Author> author(List<Post> posts) {
    // one query: where id in (...)
    return authorService.findAuthorsFor(posts);
}
```

### 4.9 · DataLoader in TypeScript · CORE

- All `load(id)` calls in the same tick are collected into one batch
- The batch function must return results in the same order as the ids

```ts
import DataLoader from 'dataloader';

const authorLoader = new DataLoader<string, Author>(async (ids) => {
  const rows = await db.author.findMany({ where: { id: { in: [...ids] } } });
  const byId = new Map(rows.map(a => [a.id, a]));
  return ids.map(id => byId.get(id)!);      // same order as ids
});

// looks like one call per post, runs as one query
const resolvers = {
  Post: { author: (post: Post) => authorLoader.load(post.authorId) },
};
```

(`db` is your ORM or query layer.)

### 4.10 · Demo: 100 posts, 1 query (TypeScript) · CORE

- Without DataLoader: 101 queries
- With DataLoader: 2 queries
- Watch the query counter after each version.

### 4.11 · Demo: N+1 vs batched fetch (Java) · CORE

- Turn on SQL logging, then count the statements
- Version A (lazy loop): 101 statements
- Version B (`JOIN FETCH`): 1 statement

```
# application.properties
logging.level.org.hibernate.SQL=DEBUG
```

### 4.12 · Over-fetching · CORE

- Select only the fields you need: `select id, name`, not `select *`
- Smaller payloads mean fewer bytes to read, send and parse
- Compress big responses (gzip or brotli)
- GraphQL: limit query depth and complexity, so one query can’t ask for the whole database

### 4.13 · Pagination: offset vs keyset · CORE

- `OFFSET 1000000` has to walk past 1,000,000 rows first
- Keyset pagination jumps straight to where you stopped, using an index
- Trade-off: you can’t jump straight to page 500

```sql
-- offset: slower with every page
SELECT id, title FROM post ORDER BY id LIMIT 50 OFFSET 1000000;

-- keyset: same cost on every page
SELECT id, title FROM post WHERE id > :last_seen_id ORDER BY id LIMIT 50;
```

### 4.14 · Missing indexes · CORE

- No index: the database reads every row (a full scan), O(n)
- With an index: it walks a tree, O(log n), often just 3 to 4 page reads even for 10,000,000 rows
- An index costs space and slows writes a little
- Index the columns you filter and join on

### 4.15 · Reading EXPLAIN · CORE

- Put `EXPLAIN ANALYZE` in front of the query
- Look for: `Seq Scan` on a big table, estimates far from the real row counts, sorts that spill to disk
- Goal: `Index Scan`

Illustrative output (PostgreSQL):

```
EXPLAIN ANALYZE SELECT * FROM post WHERE author_id = 42;

Seq Scan on post  (cost=0.00..18334.00 rows=52 width=64) (actual time=0.020..95.400 rows=50 loops=1)
  Filter: (author_id = 42)
  Rows Removed by Filter: 999950
Execution Time: 95.6 ms

CREATE INDEX idx_post_author ON post (author_id);

Index Scan using idx_post_author on post  (actual time=0.030..0.090 rows=50 loops=1)
Execution Time: 0.12 ms
```

### 4.16 · Caching: the hit rate decides · CORE

- Caching trades memory and freshness for speed
- Average cost = hit rate × cache cost + miss rate × database cost
- 95% hits (1 ms) and 5% misses (50 ms): 0.95 × 1 + 0.05 × 50 = 3.45 ms
- 50% hits: 0.5 × 1 + 0.5 × 50 = 25.5 ms
- Hit rate is the number to watch.

### 4.17 · Cache problems · DEEP

- Invalidation: knowing when the cached copy is wrong. The hard part.
- Stampede: a popular key expires and 1,000 requests hit the database at once
- Fixes: one request refills while the others wait, random jitter on expiry times, refresh before expiry
- Cache only what is expensive and read often

### 4.18 · Warehouse cost: bytes scanned · CORE

- Cloud warehouses charge for bytes scanned, not rows returned
- Columnar storage reads only the columns you name, so `SELECT *` reads all of them
- Partition pruning: filter on the partition column (like date) and skip whole chunks

```sql
-- reads every column, every partition
SELECT * FROM events;

-- reads 2 columns, 1 day
SELECT user_id, event_type
FROM events
WHERE event_date = '2026-12-01';
```

### 4.19 · Messaging: batch and push back · DEEP

- One message per call: one round trip each. 100 messages per batch: 100× fewer round trips.
- Producers batch before sending. Consumers poll and process in batches.
- Backpressure: if consumers are slower than producers, the queue grows forever. Slow the producer down, or shed load.
- Watch queue depth and consumer lag.

### 4.20 · Takeaway · CORE

- Count round trips before loop iterations.
- Ask: how many trips does one request make?
- Ask: does that number grow with n?

## Module 5: Concurrency and tail latency

### 5.1 · Title · CORE

CONCURRENCY AND TAIL LATENCY

more threads is not more speed

### 5.2 · Four words people mix up · CORE

- Concurrency: handling many things at once (one juggler, many balls)
- Parallelism: doing many things at once (many hands)
- Throughput: how many requests per second
- Latency: how long one request takes

### 5.3 · Amdahl’s law · CORE

- speedup = 1 / ((1 − p) + p / s)
- p = the share of runtime you speed up. s = how many times faster you make it.
- Make a part that is 3% of the runtime instant: the whole program is at most 1.03× faster
- 95% of the work runs in parallel on 8 cores: 1 / (0.05 + 0.95 / 8) ≈ 5.9×
- On infinite cores: 1 / 0.05 = 20×. The slow 5% caps you.

### 5.4 · Why more threads can be slower · CORE

- Contention: threads fight over the same lock or the same pool
- Context switches: the CPU spends time swapping threads instead of working
- Shared bottleneck: 200 threads sharing a database pool of 10 connections means 190 are waiting

### 5.5 · Pool sizing rules · CORE

- CPU-bound work (maths, parsing): about one thread per core
- I/O-bound work (waiting on network or disk): many more than cores, or async, or virtual threads
- Little’s law: requests in flight = throughput × latency. 200 requests/s × 0.1 s = 20 in flight
- The smallest pool in the chain sets your limit. Often that’s the database connection pool.

### 5.6 · Java: the parallel stream trap · CORE

- `parallelStream()` uses one shared pool for the whole JVM (the common ForkJoinPool)
- Block inside it (HTTP call, database) and you starve every other parallel stream
- Use parallel streams for CPU-bound work on big data. Use a dedicated executor or virtual threads for I/O.

```java
// dangerous: blocking calls inside the shared pool
orders.parallelStream()
      .map(o -> httpClient.fetchPrice(o.sku()))     // blocks a shared worker
      .toList();
```

### 5.7 · Java: virtual threads (Java 21+) · CORE

- A virtual thread is cheap: you can run hundreds of thousands
- When one blocks on I/O, the JVM parks it and runs another
- Fixes: threads sitting idle while they wait
- Doesn’t fix: CPU-bound work, a small database pool, a slow downstream service

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    List<Future<Price>> futures = skus.stream()
        .map(sku -> executor.submit(() -> httpClient.fetchPrice(sku)))
        .toList();
    // each call blocks its own cheap virtual thread
}
```

### 5.8 · Node: don’t block the event loop · CORE

- Node runs your JavaScript on one thread
- A long CPU loop blocks every other request
- Fix: move CPU work to a worker thread (use a worker pool in real code)

```ts
// blocks everything for as long as it runs
app.get('/hash', (req, res) => {
  res.send(slowHash(req.query.data));      // CPU-heavy
});

// a worker thread keeps the event loop free
import { Worker } from 'node:worker_threads';
app.get('/hash', (req, res) => {
  const w = new Worker('./hash-worker.js', { workerData: req.query.data });
  w.on('message', result => res.send(result));
});
```

### 5.9 · Node: await in a loop · CORE

- Sequential: 100 calls × 50 ms = 5,000 ms
- `Promise.all` on all 100: about 50 ms, but all 100 hit the service at once
- Capped at 10 at a time: 10 waves × 50 ms = about 500 ms

```ts
// sequential: 5,000 ms
for (const id of ids) results.push(await fetchUser(id));

// all at once: about 50 ms, but a stampede
const all = await Promise.all(ids.map(fetchUser));

// capped at 10 (p-limit)
import pLimit from 'p-limit';
const limit = pLimit(10);
const capped = await Promise.all(ids.map(id => limit(() => fetchUser(id))));
```

### 5.10 · Demo: sequential vs concurrent · CORE

- A fake API call that takes 50 ms
- Run three versions: sequential, `Promise.all`, `Promise.all` capped at 10
- Predict the three times, then run

```ts
const fetchUser = (id: number) => new Promise(r => setTimeout(() => r(id), 50));

async function time(label: string, fn: () => Promise<unknown>) {
  const t0 = performance.now();
  await fn();
  console.log(label, Math.round(performance.now() - t0), 'ms');
}
```

### 5.11 · Tail latency: the fan-out math · CORE

- One call is slow 1% of the time (its p99)
- A request that makes 100 calls: chance that at least one is slow = 1 − 0.99¹⁰⁰ ≈ 63%
- 10 calls: 1 − 0.99¹⁰ ≈ 9.6%
- Your p99 becomes the typical case.

### 5.12 · Taming the tail · CORE

- Timeouts: don’t wait forever
- Hedged requests: if a call is slower than usual, send a second copy and take the first answer
- Load shedding: when overloaded, reject early instead of getting slow for everyone
- Retries need a budget and random delay (backoff with jitter), or they pile on

### 5.13 · Demo: fan-out simulation (TypeScript) · CORE

- Predict: `fanOut(10, 0.01)` is about 0.096 and `fanOut(100, 0.01)` is about 0.63

```ts
function fanOut(calls: number, pSlow: number, trials = 100_000): number {
  let slow = 0;
  for (let t = 0; t < trials; t++) {
    for (let c = 0; c < calls; c++) {
      if (Math.random() < pSlow) { slow++; break; }
    }
  }
  return slow / trials;
}

console.log(fanOut(100, 0.01));   // about 0.63
```

### 5.14 · Takeaway · CORE

- More threads is not more speed. Find the real bottleneck.
- Match the pool to the work: CPU, or waiting.
- Don’t block the event loop. Don’t block the shared pool.
- Watch the tail, not the average.

## Module 6: Measure, don’t guess

### 6.1 · Title · CORE

MEASURE, DON’T GUESS

the slow part is rarely where you think

### 6.2 · The loop · CORE

1. Measure.
2. Find the hotspot.
3. Change one thing.
4. Measure again.

The number didn’t move? Undo the change.

### 6.3 · Three kinds of profile · CORE

| Profile | It answers | Use it when |
| --- | --- | --- |
| CPU | where is the CPU time going? | the app is busy and slow |
| Allocation | what creates all these objects? | GC pauses, lots of memory churn |
| Wall-clock | where does the time pass, including waiting? | the app is slow but the CPU is idle |

### 6.4 · Reading a flame graph · CORE

- Each box is a function. Width = share of the time.
- Bottom = the caller. Top = what it called.
- Wide boxes at the top are the hotspot.
- A narrow tower is deep but cheap. A wide plateau is hot.

```
|------------------- main() -------------------|
|------- handleRequest() -------||-- other ---|
|------ toDtos() ------|
|---- contains() ----|            <- wide at the top = the hotspot
```

### 6.5 · Java tools: JFR and async-profiler · CORE

```
# JFR: built into the JDK, low overhead
java -XX:StartFlightRecording=duration=60s,filename=app.jfr -jar app.jar
# open app.jfr in JDK Mission Control

# async-profiler: a flame graph for a running process
asprof -d 30 -f flame.html <pid>

# other profile types: -e alloc (allocation), -e wall (wall-clock)
```

### 6.6 · Node tools: --cpu-prof and DevTools · CORE

```
# writes a .cpuprofile file
node --cpu-prof app.js
# open the file in Chrome DevTools

# or attach DevTools to a live process
node --inspect app.js
```

### 6.7 · Benchmarks done wrong · CORE

- No warmup: the JIT hasn’t optimized the code yet
- Dead-code elimination: the result is never used, so the compiler deletes the work
- Constant folding: the inputs are known at compile time, so the answer is computed before the run
- Tiny samples: noise wins
- One run: you measured luck

### 6.8 · The ‘0 ns/op’ mistake · CORE

```java
long t0 = System.nanoTime();
for (int i = 0; i < 1_000_000; i++) {
    Math.sqrt(i);                              // result unused
}
System.out.println(System.nanoTime() - t0);   // suspiciously small: the loop may have been deleted
```

A number that looks too good usually means the work was removed.

### 6.9 · Done right: JMH · CORE

- `@Warmup`: let the JIT settle first
- `@Fork`: run in fresh JVMs, so one lucky run can’t fool you
- `Blackhole`: consume the result, so it can’t be deleted
- `@Param`: try several sizes

```java
// imports: org.openjdk.jmh.annotations.*, org.openjdk.jmh.infra.Blackhole, java.util.concurrent.TimeUnit
@State(Scope.Thread)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.NANOSECONDS)
@Warmup(iterations = 5, time = 1)
@Measurement(iterations = 10, time = 1)
@Fork(2)
public class SqrtBench {
    @Param({"1000", "1000000"})
    int n;

    @Benchmark
    public void sqrtLoop(Blackhole bh) {
        for (int i = 0; i < n; i++) bh.consume(Math.sqrt(i));
    }
}
```

### 6.10 · Done right: tinybench (TypeScript) · CORE

```ts
import { Bench } from 'tinybench';

const bench = new Bench({ time: 1000 });

bench
  .add('spread', () => buildWithSpread(users))
  .add('map', () => buildWithMap(users));

await bench.run();
console.table(bench.table());
```

### 6.11 · Percentiles, not averages · CORE

- Report p50, p95, p99 and max, not just the mean
- Variance: run it several times. The spread tells you how much to trust a number.
- Compare distributions, not single numbers
- If two results overlap within the noise, you can’t tell them apart

| Version | Mean | Range over 10 runs | Verdict |
| --- | --- | --- | --- |
| A | 10.2 ms | 9.8 to 10.7 | baseline |
| B | 10.0 ms | 9.5 to 10.6 | same as A: the ranges overlap |
| C | 6.1 ms | 5.9 to 6.4 | really faster |

### 6.12 · A benchmark is not production · CORE

- Use realistic data: real sizes, real shapes, real skew
- Warm caches in the test and cold caches in production can disagree
- Test on hardware like production: cores, memory, network
- Contention only shows up under load

### 6.13 · Confirm it in production · CORE

- Canary: send a small share of traffic (say 1 to 5%) to the new version first
- Compare before and after dashboards: p50, p99, error rate, CPU, cost
- Look at traces for the changed path
- Keep a rollback ready

### 6.14 · Demo: profile, fix, re-measure · CORE

1. Hit the slow endpoint. Record p50 and p99.
2. Profile it (JFR or async-profiler).
3. Read the flame graph. Find the widest box at the top.
4. Change one thing.
5. Measure again and compare.

### 6.15 · Takeaway · CORE

- Don’t guess.
- Measure.
- Change one thing.
- Measure again.

## Module 7: Modern practices

### 7.1 · Title · CORE

MODERN PRACTICES

make slowness visible before your users find it

### 7.2 · Continuous profiling · CORE

- Profile production all the time, not only when something breaks
- Tools: Pyroscope, Parca, or JFR (built into the JVM)
- Overhead is low, so you can leave it on
- Compare flame graphs from before and after a release

### 7.3 · Traces find the N+1 · CORE

- OpenTelemetry traces show every step of one request
- A comb of identical database spans = N+1
- One very wide span = the slow step
- Put the trace id in your logs

### 7.4 · Performance checks in CI · CORE

- Run load tests (k6, Gatling) against a latency budget
- Fail the build when the budget is broken

```js
// k6: fail the run if p95 is 300 ms or slower
export const options = {
  thresholds: { http_req_duration: ['p(95)<300'] },
};
```

### 7.5 · Percentile SLOs and error budgets · CORE

- SLO: 99% of requests finish in under 300 ms, measured over 30 days
- Error budget: the 1% you are allowed to miss
- 99.9% availability over 30 days = 43.2 minutes of allowed downtime
- Budget gone? Stop shipping features and fix reliability.

### 7.6 · Cost per request · CORE

- Track cost next to latency
- Cost per request = monthly bill ÷ monthly requests
- Example: $12,000 a month for 600,000,000 requests = $0.00002 per request ($20 per million)
- A change that is 10% faster but costs 3× as much is not a win.

### 7.7 · The complexity-aware review checklist · CORE

- What is n, and where does it come from?
- Is there a call inside a loop that searches, copies or sorts?
- How many round trips does one request make?
- Is anything boxed or copied in a hot path?
- Can this collection be pre-sized?
- Is there a number (benchmark or trace) behind the claim?

### 7.8 · Takeaway · CORE

- Profile it. Trace it. Test it. Budget it.
- If you can’t see it, you can’t fix it.

## Module 8: When not to optimize

### 8.1 · Title · CORE

WHEN NOT TO OPTIMIZE

the fastest code to write is the code you don’t speed up

### 8.2 · Knuth’s rule, in context · CORE

- Forget small efficiencies, about 97% of the time.
- Don’t pass up the critical 3%.
- (Donald Knuth, 1974, paraphrased)

### 8.3 · The rule · CORE

- Optimize only measured hot paths
- that affect users or cost
- and set the target first, for example: p99 under 300 ms

### 8.4 · Order of attack · CORE

1. Algorithm (n² to n log n)
2. I/O (fewer round trips)
3. Allocation (fewer objects)
4. Micro-tweaks (last, and rarely)

Rough size of the win: an algorithm fix can be 100× or more, an I/O fix is often 10×, allocation fixes are often 1.1 to 2×, micro-tweaks are a few percent.

### 8.5 · Readability costs too · CORE

- Faster code is often harder to read
- Write down why: the number and the date

```java
// pre-sized: resizes were about 40% of p99 here (measured 2026-12-01, see PERF-123)
List<Order> orders = new ArrayList<>(expectedCount);
```

### 8.6 · Keep the simple version as a test oracle · CORE

- Keep the simple, obviously correct version
- Check the fast version against it with property-based tests

```ts
import fc from 'fast-check';

fc.assert(
  fc.property(fc.array(fc.integer()), (xs) =>
    JSON.stringify(fastDedupe(xs)) === JSON.stringify(simpleDedupe(xs))
  )
);
```

```java
@Property
boolean fastMatchesSimple(@ForAll List<Integer> xs) {
    return fastDedupe(xs).equals(simpleDedupe(xs));
}
```

### 8.7 · Takeaway · CORE

- Measure first.
- Set a target.
- Fix the biggest thing.
- Stop when you hit the target.

## Module 9: Hands-on challenge

### 9.1 · Title · CORE

HANDS-ON CHALLENGE

find it. fix it. prove it.

### 9.2 · The setup · CORE

- Work in pairs. 15 minutes.
- Repo branch: \[link goes here\]
- 4 deliberately slow snippets, in Java and TypeScript

### 9.3 · The routine, for every snippet · CORE

1. Predict: what is n? What is the Big O?
2. Measure: write down the baseline.
3. Hypothesize: where is the time going? Profile if you’re not sure.
4. Fix one thing.
5. Measure again. Write down before and after.

### 9.4 · The snippets · CORE

| Snippet | Language | Planted problems |
| --- | --- | --- |
| A | Java | `contains` in a loop, a missing pre-size |
| B | Java | a boxed stream |
| C | TypeScript | an N+1 resolver, `reduce` with spread |
| D | TypeScript | `await` in a loop |

### 9.5 · Score card · CORE

| Snippet | Before | After | Speedup | Worth it? |
| --- | --- | --- | --- | --- |
| A |  |  |  |  |
| B |  |  |  |  |
| C |  |  |  |  |
| D |  |  |  |  |

### 9.6 · Debrief · CORE

- What was the biggest win?
- Which fix wasn’t worth doing?
- Which prediction was wrong, and why?
- What surprised you?
