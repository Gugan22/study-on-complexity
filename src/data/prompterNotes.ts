import type { SlideData } from "../content/types";

export interface SlidePrompterEntry {
  /** Simple spoken opening line to read out loud as the slide appears */
  hook: string;
  /** Simple, everyday spoken sentences to read out loud (ZERO instructions mixed in) */
  script: string[];
  /** Presenter-only instructions shown exclusively in the right-hand side panel */
  instructions?: string[];
}

export const SLIDE_PROMPTER_NOTES: Record<string, SlidePrompterEntry> = {
  // =========================================================================
  // MODULE 0: The map
  // =========================================================================
  "0.3": {
    hook: "Here is the map for our whole session.",
    script: [
      "We will start with why speed matters, then learn a simple way to read Big O from real code.",
      "Next, we will go past Big O into memory, database and network trips, threads and waiting, and how to measure instead of guessing.",
      "We will finish with modern team habits, knowing when not to optimize, and a quick hands-on check.",
    ],
    instructions: [
      "Keep this overview short (~20 seconds), then press Next (→) to start Topic 1.",
    ],
  },

  // =========================================================================
  // MODULE 1: Why performance matters (1.1 .. 1.5)
  // =========================================================================
  "1.1": {
    hook: "Slow code is not a small annoyance. It costs you three real things.",
    script: [
      "First, it costs you users. When a page feels slow, people stop waiting and leave.",
      "Second, it costs you money. Slow code makes you rent more servers to do the same job.",
      "Third, it costs you uptime. Everything looks fine on a quiet day, then traffic jumps and the service falls over.",
    ],
    instructions: [
      "Click through the 3 steps one by one as you say Users, Money, and Uptime.",
      "The 3 gauges on the right glide up with each step.",
    ],
  },
  "1.2": {
    hook: "People often look at five milliseconds and say, 'That is tiny. Who cares?' Scale cares.",
    script: [
      "Take five milliseconds of wasted work on one request, and multiply it by ten million requests a day.",
      "That adds up to fifty thousand seconds—almost fourteen hours of server time burned every single day on work we did not need to do.",
    ],
    instructions: [
      "Reveal steps 1 → 2 → 3 and pause two seconds on '13.9 hours' while the clock fills up.",
    ],
  },
  "1.3": {
    hook: "Now here is why dashboards fool us: averages hide the pain.",
    script: [
      "Say we get one thousand requests. Nine hundred and eighty finish in fifty milliseconds, and twenty slow ones take two full seconds.",
      "The average comes out to eighty-nine milliseconds. On a chart, that looks great.",
      "But our p99 is two thousand milliseconds. One user in every fifty waits two whole seconds—and those are often our biggest customers with the most data.",
    ],
    instructions: [
      "Reveal the 3 bullets and point to the 20 red dots far on the right of the chart.",
    ],
  },
  "1.4": {
    hook: "Look at how much the shape of our code matters when the input grows.",
    script: [
      "Both Java methods answer the same question: does this array have a duplicate? Version A checks every pair. Version B remembers what it already saw in a HashSet.",
      "At one thousand items, both finish in under a millisecond. Every local test passes.",
      "At one hundred thousand items, Version A already takes five seconds. And at one million items, Version A takes about eight minutes—while Version B still finishes in milliseconds.",
    ],
    instructions: [
      "Reveal the 3 table rows one by one (1,000 → 100,000 → 1,000,000).",
      "Remind yourself: local tests use small inputs; production uses big ones.",
    ],
  },
  "1.5": {
    hook: "Here is our first takeaway.",
    script: [
      "Slow code is not bad luck or magic.",
      "It is simple math you can do before you ever run the code. Next, let's see how.",
    ],
    instructions: [
      "Reveal the 3 bullets cleanly, then advance into Big O.",
    ],
  },

  // =========================================================================
  // MODULE 2: Big O, where it bites (2.1 .. 2.45)
  // =========================================================================
  "2.1": {
    hook: "Let's talk about Big O—not as classroom math, but where it actually bites in everyday code.",
    script: [
      "Our goal is simple: read a piece of code and spot slowness before it ever reaches production.",
    ],
  },
  "2.2": {
    hook: "When we review code, we usually ask the wrong question.",
    script: [
      "Asking 'Is this code fast?' does not help, because almost any code is fast on ten items.",
      "The right question is: 'What happens to the work when the data gets much bigger?'",
    ],
    instructions: [
      "Reveal both bullets, then drag the n slider on the right from 1,000 up to 1,000,000+ so they see O(n) stay calm while O(n²) blows up into minutes.",
    ],
  },
  "2.3": {
    hook: "Step zero is always the same: find n.",
    script: [
      "The letter n just means how many things our code works on.",
      "If we loop over five hundred orders, n is five hundred. For a twenty-letter string, n is twenty. For a table of two million rows, n is two million.",
    ],
    instructions: [
      "Step through the 4 bullets; the bars on the right grow as each example appears.",
    ],
  },
  "2.4": {
    hook: "In Big O, we count steps, not seconds.",
    script: [
      "Seconds change from laptop to server. Steps stay the same everywhere.",
      "One step is one simple action—like adding, comparing, or reading a value. Looping through five items takes five steps.",
    ],
    instructions: [
      "Reveal the 3 bullets; the box tracer on the right walks 5 items = 5 steps.",
    ],
  },
  "2.5": {
    hook: "The easiest way to understand Big O is one question: double n, and what happens to the work?",
    script: [
      "If the work stays the same, we call it O(1). If it only goes up by one step, that is O(log n).",
      "If the work doubles, it is O(n). A little more than doubles, O(n log n).",
      "If doubling the data makes the work four times bigger, that is O(n²). And if the work gets squared, that is O(2ⁿ).",
    ],
    instructions: [
      "Step through all 6 table rows; each bar on the right highlights as its row appears.",
    ],
  },
  "2.6": {
    hook: "To keep the math simple, we use three cleanup rules. Rule one: drop fixed numbers in front.",
    script: [
      "Whether the code does 3n steps, 100n steps, or n plus 10 steps—when you double n, the work still doubles.",
      "They all grow in the same straight-line shape, so we call all of them O(n).",
    ],
  },
  "2.7": {
    hook: "Cleanup rule two: drop the smaller part.",
    script: [
      "Suppose our code does n squared plus n steps. When n is one thousand, n squared is one million, and n is only one thousand.",
      "That extra n is just one tenth of one percent of the work, so we drop it and write O(n²).",
    ],
  },
  "2.8": {
    hook: "Cleanup rule three: plan for the worst case.",
    script: [
      "Suppose we search a list of n names. If we get lucky, the name is first—one step.",
      "If we are unlucky, it is last, or not there at all—that takes n steps. Big O plans for the unlucky day, so we call it O(n).",
    ],
  },
  "2.9": {
    hook: "Here is the whole ladder from cheap to scary. Look at the last column when n is one million.",
    script: [
      "O(1) is one step. O(log n) is about twenty steps. O(n) is one million steps—still tiny.",
      "O(n log n), like sorting, is about twenty million steps. Then look at the jump: O(n²) hits one trillion steps, and O(2ⁿ) at just fifty items is already out of reach.",
      "Most real outages happen when code quietly slips from the top half of this table down into O(n²).",
    ],
    instructions: [
      "Step through the 6 rows and pause on the jump from 20,000,000 to 1,000,000,000,000.",
    ],
  },
  "2.10": {
    hook: "Let's walk each rung quickly. First is O(1), constant time.",
    script: [
      "The work does not care how big n gets. Reading slot two of an array, or looking up a key in a map.",
      "It is like a coat check: whether there are ten coats or ten thousand coats, ticket fifty-seven takes you straight to hook fifty-seven.",
    ],
  },
  "2.11": {
    hook: "Next is O(log n), where every step cuts the problem in half.",
    script: [
      "Think of guessing a number from one to a million with higher-or-lower hints. Cutting the list in half each time finds the answer in about twenty guesses.",
      "Grow the list a thousand times to one billion numbers, and it only takes about thirty guesses. The only catch is that the data must be sorted first.",
    ],
    instructions: [
      "Click through all 4 steps so the green bar on the right cuts in half on each press.",
    ],
  },
  "2.12": {
    hook: "Next is O(n), linear time: touch every item once.",
    script: [
      "To find the biggest number in an unsorted list, we have to check every item. Double the list, and we double the work.",
    ],
  },
  "2.13": {
    hook: "O(n log n) is the standard cost of putting data in order.",
    script: [
      "Good sorting splits the items into levels and touches every item on each level. Eight items take three levels times eight, or twenty-four steps.",
      "One million items take about twenty levels times one million—around twenty million steps. Built-in sorts like Arrays.sort give you this speed.",
    ],
  },
  "2.14": {
    hook: "Now we hit O(n²), where every item meets every other item.",
    script: [
      "Picture handshakes in a room. Ten people make forty-five handshakes. One hundred people make nearly five thousand. One thousand people make almost half a million.",
      "Ten times more data creates one hundred times more work.",
    ],
    instructions: [
      "Advance through the bullets so the circle web on the right grows denser at each step.",
    ],
  },
  "2.15": {
    hook: "And at the bottom of the cliff is O(2ⁿ), where every extra item doubles the total work.",
    script: [
      "Look at simple recursive Fibonacci, which calls itself twice every time. At n equals twenty, it makes twenty-one thousand calls.",
      "At thirty, over two and a half million. At forty, over three hundred and thirty million calls. Adding just ten to n makes it more than a hundred times slower.",
    ],
  },
  "2.16": {
    hook: "Here is a five-step recipe we can use on any function we read.",
    script: [
      "One: say what n is. Two: check how many times each loop runs. Three: check what every line inside really costs.",
      "Four: a loop inside a loop means multiply; one block after another means add. Five: drop fixed constants and smaller parts, and keep the worst case.",
    ],
  },
  "2.17": {
    hook: "Rule one of the recipe: one simple action is O(1).",
    script: [
      "Adding numbers, reading an array index, checking a map key, or asking a list for its size—each takes one fixed step.",
      "Put three simple lines in a row and it is still O(1), because three never grows when n grows.",
    ],
  },
  "2.18": {
    hook: "Rule two: a loop costs how many times it runs, times the cost of one round.",
    script: [
      "This loop runs n times, and inside it does one simple addition. So n times O(1) gives us O(n).",
    ],
  },
  "2.19": {
    hook: "Rule three: a loop inside a loop means multiply.",
    script: [
      "For every single outer item, the inner loop runs all the way through. So n outer times n inner gives n squared.",
      "Look at the second loop in the code box: the inner loop stops at ten no matter how big n gets. That is n times ten, which is still O(n).",
    ],
  },
  "2.20": {
    hook: "Rule four: one block after another means add.",
    script: [
      "Here the first loop finishes in n steps, and then the nested loop runs in n squared steps.",
      "We add them—n plus n squared—and keep the bigger part: O(n²).",
    ],
  },
  "2.21": {
    hook: "Keep this pair crystal clear: after means add, inside means multiply.",
    script: [
      "One loop over n followed by another loop over n is n plus n, which is O(n). One loop over n inside another loop over n is n times n, which is O(n²).",
      "And if the second loop walks a different list of size m, keep both letters: n plus m when sequential, or n times m when nested.",
    ],
  },
  "2.22": {
    hook: "Rule five: watch how the loop counter moves.",
    script: [
      "If the counter adds one—or adds five—it walks across n items in O(n) time.",
      "If the counter doubles or cuts in half each round, like i times equals two, it leaps across the range in O(log n) steps.",
    ],
  },
  "2.23": {
    hook: "Here are four tricky loops that love to show up in interviews.",
    script: [
      "First: stopping when i times i reaches n stops at the square root of n.",
      "Second: j less than i adds zero plus one plus two up to n minus one—that is still about half of n squared, so O(n²).",
      "Third: when the outer counter doubles each time and the inner loop runs up to i, the work is 1 + 2 + 4 up to n over 2—which adds up to less than n! That is O(n), not O(n log n).",
      "Fourth: jumping j by plus i each step gives n over 1, plus n over 2, plus n over 3—which comes out to O(n log n).",
    ],
    instructions: [
      "Bonus DEEP slide. Step through the 4 rows slowly, especially row 3 (O(n)) and row 4 (O(n log n)).",
    ],
  },
  "2.24": {
    hook: "Rule six is where most real bugs hide: a function call inside a loop pays its own full price.",
    script: [
      "A method call can be a hidden loop. Look at `blocked.contains` inside this orders loop.",
      "If `blocked` is a List of m users, `contains` walks the list every time—costing n times m. Change `blocked` to a HashSet, and `contains` becomes O(1), bringing the whole loop down to O(n).",
    ],
  },
  "2.25": {
    hook: "To spot hidden loops, we have to know what common calls actually cost.",
    script: [
      "Reading an ArrayList by index is O(1), while LinkedList.get walks node by node in O(n). List.contains and TypeScript's array.includes scan linearly in O(n), while HashSet and Set.has take O(1) on average.",
      "Also watch the copying calls: removing index zero from an ArrayList, adding strings with plus, or spreading arrays and objects in TypeScript all copy items in O(n) time.",
    ],
    instructions: [
      "This table has 13 rows—step briskly in groups rather than reading every cell word for word.",
    ],
  },
  "2.26": {
    hook: "Rule seven covers if-else branches and early exits.",
    script: [
      "For an if-else block, we count the slower branch. And putting `break` inside nested loops does not lower the worst case—because when there is no match, `break` never fires and all n squared checks still run.",
    ],
  },
  "2.27": {
    hook: "Rule eight: two separate inputs get two separate letters.",
    script: [
      "When one list has n items and a different list has m items, write O(n × m) or O(n + m). Only write n squared when both loops walk the same size.",
    ],
  },
  "2.28": {
    hook: "Rule nine: when a function calls itself, draw the call tree.",
    script: [
      "Every call is a box in the tree. Total time is how many boxes we draw, times the work inside one box.",
      "Extra memory on the call stack is just how deep the tree goes, because only one path from top to bottom is waiting at the same time.",
    ],
  },
  "2.29": {
    hook: "Here are the four common recursion shapes when each call does O(1) work.",
    script: [
      "One call on n minus 1 gives n calls: O(n) time and O(n) stack depth. One call on n over 2—like binary search—gives O(log n) time and O(log n) depth.",
      "Two calls on n minus 1—like naive Fibonacci—explodes to O(2ⁿ) time, yet its stack depth is only O(n). And two calls on n over 2 makes about 2n calls: O(n) time and O(log n) depth.",
    ],
  },
  "2.30": {
    hook: "What if each recursive call also loops over its input in O(n) time?",
    script: [
      "Two calls on half the list plus O(n) work per call gives n work across log n levels—that is Merge Sort, O(n log n).",
      "One call on half the list plus O(n) work adds n plus half n plus quarter n, which stays under 2n—still O(n)! One call on n minus 1 plus O(n) work adds n down to 1, which becomes O(n²).",
    ],
    instructions: [
      "Bonus DEEP slide. Step through the 3 rows.",
    ],
  },
  "2.31": {
    hook: "Let's check the rules for memory—space complexity.",
    script: [
      "Space means how much extra memory stays alive at the same time. A few variables cost O(1). Building a new list or set of size n costs O(n). Changing an array in place costs O(1) extra.",
      "Look at our duplicate check from earlier: nested loops use O(1) memory but take O(n²) time; HashSet spends O(n) memory to finish in O(n) time.",
    ],
  },
  "2.32": {
    hook: "Let's test our five-step recipe on a real duplicate-remover.",
    script: [
      "The loop runs n times over the input list. Inside, `out.contains(x)` scans `out`—up to n items when everything is unique. Multiply n times n and we get O(n²).",
      "Look at the one-line fix at the bottom: `LinkedHashSet` removes duplicates in O(n) time and keeps the exact original order.",
    ],
    instructions: [
      "Steps 1–5 sweep the highlight bar down the code window.",
    ],
  },
  "2.33": {
    hook: "Worked example two: building a string with plus-equals inside a loop.",
    script: [
      "Strings in Java cannot change in place. Every `result +=` makes a brand-new string and copies everything built so far.",
      "With ten thousand short pieces of ten letters, that copies five hundred million characters—O(n² × L). Using `StringBuilder` appends cleanly into one buffer in O(n × L), copying only one hundred thousand characters.",
    ],
    instructions: [
      "Steps sweep across the code lines comparing `+=` against `StringBuilder`.",
    ],
  },
  "2.34": {
    hook: "Here is a full code-review example hiding three slow traps in one method.",
    script: [
      "For every order, the top method scans the whole customer list, builds a summary string with plus-equals, and inserts at position zero of the result list—shifting everything right.",
      "In the fixed version below, we put customers into a HashMap once, use StringBuilder for items, and add to the end of the list. That drops the cost to O(m + n × k).",
    ],
    instructions: [
      "Bonus DEEP slide. Step through the 3 problem rows and point out the 'after' method below.",
    ],
  },
  "2.35": {
    hook: "Here are the six usual suspects—code that looks like one loop, but runs like two.",
    script: [
      "`list.contains` inside a loop. `remove(0)` or `add(0)` inside a loop. `linkedList.get(i)` inside a loop. `str +=` inside a loop. Object or array spread inside `reduce`. And nested loops matching two lists by ID.",
    ],
  },
  "2.36": {
    hook: "Look at the numbers for suspect one: `list.contains` inside a loop.",
    script: [
      "One hundred thousand orders times one hundred thousand blocked users is ten billion checks—about ten seconds of CPU time.",
      "Put the blocked list into a HashSet first, and ten billion steps drop to two hundred thousand.",
    ],
    instructions: [
      "Step 1 strikes through the slow 'before' code in the code box.",
    ],
  },
  "2.37": {
    hook: "Suspect two: shifting an ArrayList from the front, or walking a LinkedList by index.",
    script: [
      "Calling `remove(0)` on an ArrayList forces every remaining item to scoot one slot left. Emptying one hundred thousand items moves five billion items!",
      "Use `ArrayDeque` when you need a queue, and always walk a LinkedList with a `for-each` loop instead of `get(i)`.",
    ],
  },
  "2.38": {
    hook: "Suspect three shows up constantly in TypeScript: `reduce` with object spread.",
    script: [
      "Writing `{ ...acc }` copies the whole growing object on every single round. For ten thousand users, that does fifty million property copies.",
      "Build a `Map` in one pass instead, and it runs in clean O(n) time.",
    ],
  },
  "2.39": {
    hook: "Here are four more hidden quadratic patterns worth watching for.",
    script: [
      "Matching two lists by ID with nested loops—build a Map from one side instead. Calling `a.removeAll(b)` when `b` is a List—wrap `b` in a `HashSet` first! Calling `substring` in a loop when an index check works. And sorting inside a loop instead of sorting once outside.",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "2.40": {
    hook: "Almost every fix in this module comes down to four simple moves.",
    script: [
      "One: build a Map or Set up front so lookups become O(1). Two: sort once, then use binary search. Three: save answers you already computed so you never repeat work. Four: pick the collection built for the job.",
    ],
  },
  "2.41": {
    hook: "Use this table whenever you pick a collection.",
    script: [
      "Checking membership? `HashSet`. Looking up by key? `HashMap`. Need sorted order? `TreeMap` or `TreeSet`. Need a queue or stack? `ArrayDeque`. Reading by index? `ArrayList`. Removing duplicates while keeping order? `LinkedHashSet`.",
    ],
  },
  "2.42": {
    hook: "Here is a Java JMH benchmark comparing `ArrayList.contains` against `HashSet.contains`.",
    script: [
      "We test at one thousand, ten thousand, and one hundred thousand items. Just as Big O predicted, the red List bar grows ten times longer on each step, while the green HashSet bar stays flat.",
    ],
  },
  "2.43": {
    hook: "Let's test TypeScript's `reduce` with spread right here in the browser.",
    script: [
      "When the input grows five times bigger, quadratic spread takes about twenty-five times longer. At ten times bigger, about a hundred times longer—while `new Map()` grows in a calm straight line.",
    ],
    instructions: [
      "Ask the audience to guess first, then click 'RUN LIVE BENCH' in the demo panel on the right to run V8 live.",
    ],
  },
  "2.44": {
    hook: "When code is too tangled to read by eye, run the doubling test.",
    script: [
      "Time it at n, 2n, 4n, and 8n. If time stays flat, it is O(1). Doubles each step? O(n). Grows four times each step? O(n²). Grows eight times each step? O(n³).",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "2.45": {
    hook: "Here is our Big O takeaway for every code review.",
    script: [
      "Ask what n is and where it comes from. Check what every line inside a loop really costs. Remember: after means add, inside means multiply. Adding to a counter gives n; doubling or halving gives log n. And never forget: method calls hide loops.",
    ],
  },

  // =========================================================================
  // MODULE 3: Beyond Big O, hardware and memory (3.1 .. 3.16)
  // =========================================================================
  "3.1": {
    hook: "Now let's go beyond Big O—why two loops with the exact same Big O can run at very different speeds.",
    script: [
      "Hardware and memory layout decide how much each step really costs.",
    ],
  },
  "3.2": {
    hook: "Big O counts steps, but it pretends every step takes the same time.",
    script: [
      "In real hardware, that is not true. A step whose data is already sitting next to the CPU is tiny. A step that has to fetch data from far away in main memory is slow.",
    ],
  },
  "3.3": {
    hook: "Memory inside your computer has real physical distances.",
    script: [
      "Reading from L1 cache takes about one nanosecond. L2 takes three to five. L3 takes ten to twenty. Going all the way out to main RAM takes sixty to one hundred nanoseconds.",
      "To feel that gap: if L1 cache took one second, fetching from RAM would take over a full minute.",
    ],
  },
  "3.4": {
    hook: "Here is the trick that makes sequential memory so fast: cache lines.",
    script: [
      "Your CPU never fetches just one number from RAM. It grabs a sixty-four-byte block called a cache line—that is sixteen four-byte integers side by side.",
      "So when you read items in order, fifteen out of every sixteen reads are already waiting in fast cache almost for free.",
    ],
  },
  "3.5": {
    hook: "Look at two loops over the exact same four-thousand-by-four-thousand grid.",
    script: [
      "Both versions are O(N²) and both do the exact same sixteen million additions. Version A walks across each row; Version B walks down each column.",
      "Walking column by column jumps across memory on every step, wasting the cache line and running several times slower.",
    ],
    instructions: [
      "Ask the room which loop is faster before revealing bullet 3; point out the green row-by-row vs red col-by-col grids on the right.",
    ],
  },
  "3.6": {
    hook: "This is why `ArrayList` beats `LinkedList` almost every time.",
    script: [
      "`ArrayList` packs items side by side in one block of memory. `LinkedList` chains separate nodes that can live anywhere on the heap.",
      "Both are O(n) to walk, yet the array is much faster because the CPU can stream straight through it. Use `ArrayList` for lists and `ArrayDeque` for queues.",
    ],
  },
  "3.7": {
    hook: "Objects also cost much more memory than raw primitives.",
    script: [
      "Ten million raw `int` values in an `int[]` array take about forty megabytes—four bytes each.",
      "`ArrayList<Integer>` wraps every number in an object and takes about two hundred megabytes. `LinkedList<Integer>` adds node objects too, hitting roughly four hundred megabytes—ten times bigger!",
    ],
  },
  "3.8": {
    hook: "Watch out for silent autoboxing in hot loops.",
    script: [
      "Boxing means wrapping a small `int` or `long` inside a heap object. Look at line one: capital `Long total = 0L`.",
      "Every round of that loop unboxes `total`, adds `i`, and creates a brand-new `Long` object on the heap! Using lowercase `long`—or `IntStream` instead of boxed `Stream`—creates zero objects.",
    ],
  },
  "3.9": {
    hook: "Why do millions of tiny temporary objects hurt speed? Because someone has to clean them up.",
    script: [
      "Creating one object is cheap. Creating millions every second floods memory bandwidth and forces the Garbage Collector to run more often and pause your app.",
      "The usual culprits are `String +=`, accidental boxing, and building temporary lists inside tight loops.",
    ],
  },
  "3.10": {
    hook: "You don't have to guess how much garbage your code creates—measure it.",
    script: [
      "Run JMH with `-prof gc` and read one column: `gc.alloc.rate.norm`. That tells you exact bytes allocated per operation. Your goal in hot code is simply to drive that number down.",
    ],
  },
  "3.11": {
    hook: "Even fast array-backed lists have a hidden spike: resizing.",
    script: [
      "We say `ArrayList.add` is O(1) amortized—meaning cheap on average over a long run.",
      "Most adds just drop an item in the next free slot. When the array fills up, Java allocates a new array one-and-a-half times bigger and copies everything over. Across one million adds, it resizes twenty-nine times and copies over two million items.",
    ],
  },
  "3.12": {
    hook: "`HashMap` does the same thing—and has a famous sizing trap.",
    script: [
      "A `HashMap` starts with sixteen slots and doubles whenever it hits seventy-five percent full. Putting one million items in an un-sized map triggers about seventeen full rehashes.",
      "Watch the trap in bullet four: `new HashMap<>(1000)` makes 1,024 slots, which still resizes at item 769! In modern Java, call `HashMap.newHashMap(expectedCount)` so it accounts for the seventy-five percent rule automatically.",
    ],
    instructions: [
      "On step 2+, the slot table diagram on the right expands smoothly from 16 to 32 slots.",
    ],
  },
  "3.13": {
    hook: "Here is how collection resizing shows up in latency.",
    script: [
      "If we time five million `ArrayList.add` calls one by one, pre-sizing with `new ArrayList<>(n)` barely changes the median time—because most adds were already fast.",
      "Where you see a huge win is the worst single call—the `max` spike drops dramatically because no add ever has to stop and copy millions of items.",
    ],
  },
  "3.14": {
    hook: "Let's quickly contrast heap memory, stack memory, and caching trade-offs.",
    script: [
      "Objects live on the heap—run out and you get `OutOfMemoryError`. Active recursive calls live on the thread stack—go ten or twenty thousand calls deep and you hit `StackOverflowError`.",
      "Maps and caches trade memory to save time, up to a point: huge structures spread across more cache lines and give the garbage collector more work.",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "3.15": {
    hook: "In TypeScript and Node, V8 rewards objects that keep a consistent shape.",
    script: [
      "When objects create the exact same fields in the exact same order, V8 shares one hidden shape across all of them, making property reads super fast.",
      "Look at `a` and `b` in the code: `{ x, y }` and `{ y, x }` get two different shapes! Also avoid `delete a.x`—set fields to `undefined` or use a `Map` instead, and avoid arrays with empty holes.",
    ],
  },
  "3.16": {
    hook: "Here are the five hardware and memory questions to take away.",
    script: [
      "One: is data side by side, or chasing pointers? Two: how many objects does each call create? Three: is anything boxed that could be a primitive? Four: can we pre-size growing collections? Five: do we care about the average, or the worst latency spike?",
    ],
  },

  // =========================================================================
  // MODULE 4: I/O is the real n (4.1 .. 4.20)
  // =========================================================================
  "4.1": {
    hook: "Now let's move to the biggest bottleneck in real web services: I/O is the real n.",
    script: [
      "Your CPU loops are cheap. Network and database trips are not.",
    ],
  },
  "4.2": {
    hook: "Look at how long an I/O trip takes compared to a one-nanosecond CPU step.",
    script: [
      "A normal function call is one to ten steps. Reading RAM is about a hundred steps. Reading a fast SSD jumps to one hundred thousand steps.",
      "A network hop inside the same data center is half a million steps. One database query is one to ten million steps! And calling another cloud region costs fifty to one hundred and fifty million CPU steps.",
    ],
    instructions: [
      "Step through the 6 rows so the scale sinks in: 1 DB query ≈ 1,000,000+ loop steps.",
    ],
  },
  "4.3": {
    hook: "That gives us a new rule for backend code: count round-trips before you count loop iterations.",
    script: [
      "A loop of one million simple CPU steps takes about one millisecond.",
      "One single database query takes one to ten milliseconds. Put one thousand tiny two-millisecond queries in a loop, and your user waits two full seconds.",
    ],
  },
  "4.4": {
    hook: "Here is the most famous round-trip bug of all: N+1 queries.",
    script: [
      "First, one query loads one hundred posts. Then, inside a loop, reading `p.getAuthor().getName()` quietly fires one extra query for every single post.",
      "That is one hundred and one round-trips—over two hundred milliseconds. Fetch posts and batch all authors together, and it drops to two queries—about four milliseconds.",
    ],
    instructions: [
      "On step 2+, watch the diagram on the right cross-fade from the red query swarm into 2 green batched packets.",
    ],
  },
  "4.5": {
    hook: "Spotting N+1 is easy once you know where to look.",
    script: [
      "In logs: you see the exact same `SELECT` printed dozens of times with only the ID changing. In a request trace: it looks like the teeth of a comb. In metrics: queries per request grow whenever the page has more items.",
    ],
  },
  "4.6": {
    hook: "There are four clean ways to fix N+1.",
    script: [
      "One: use a SQL `JOIN` to fetch posts and authors together. Two: batch the IDs into a single `WHERE id IN (...)` query. Three: use `DataLoader` to group IDs automatically during one request. Four: cache hot records that repeat often. Pay for the trip once, not n times.",
    ],
  },
  "4.7": {
    hook: "In Java and JPA, three annotations solve N+1 cleanly.",
    script: [
      "`JOIN FETCH` writes the join directly in your query. `@EntityGraph` does the same join without writing SQL text. And `@BatchSize(size = 50)` tells Hibernate to load lazy proxies fifty at a time instead of one by one.",
    ],
  },
  "4.8": {
    hook: "GraphQL servers hit N+1 by default unless you batch.",
    script: [
      "In GraphQL, a field resolver on a list runs once per item. In Spring for GraphQL, `@BatchMapping` hands you the whole list of posts at once so you can run one `WHERE id IN` query. In plain graphql-java, `java-dataloader` does the same job.",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "4.9": {
    hook: "In TypeScript, `DataLoader` collects every `load(id)` call in the same tick and sends one batch query.",
    script: [
      "Watch one crucial rule in the batch function: the database returns rows in whatever order it likes, so you must map over `ids` and return results in the exact same order as the input IDs.",
    ],
    instructions: [
      "Point to the comment `// same order as ids` inside the code window.",
    ],
  },
  "4.10": {
    hook: "Here is the query count difference on one hundred posts.",
    script: [
      "Without DataLoader, loading one hundred posts and their authors fires one hundred and one queries. With DataLoader, it fires just two.",
    ],
    instructions: [
      "Click 'RUN 100 POSTS' in the demo panel on the right so the counters show 101 queries vs 2 queries.",
    ],
  },
  "4.11": {
    hook: "In Java, turning on Hibernate SQL logging makes N+1 obvious right away.",
    script: [
      "Enable `org.hibernate.SQL=DEBUG` and count the statements: the lazy loop prints one hundred and one queries; `JOIN FETCH` prints one.",
    ],
  },
  "4.12": {
    hook: "Not every I/O problem is too many trips—sometimes each trip carries too much weight.",
    script: [
      "Ask only for the columns you actually use, not `SELECT *`. Smaller payloads mean less disk read, less network transfer, and faster JSON parsing. Turn on gzip or brotli for large responses, and cap query depth in GraphQL.",
    ],
  },
  "4.13": {
    hook: "Deep pagination has a classic database trap: `OFFSET` versus keyset.",
    script: [
      "`OFFSET 1,000,000` still forces the database to walk past and throw away one million rows before handing you fifty—so every deeper page gets slower.",
      "Keyset pagination says `WHERE id > :last_seen_id LIMIT 50`. Using an index, page ten thousand is just as fast as page one. The only trade-off is you cannot jump straight to page five hundred.",
    ],
  },
  "4.14": {
    hook: "A missing database index turns a quick lookup into an O(n) full table scan.",
    script: [
      "Without an index, the database reads every row in the table. With a B-tree index, it walks a short tree in O(log n)—usually just three or four page reads even across ten million rows.",
      "Indexes take extra disk space and slightly slow down writes, so put them on the columns you actually filter and join on.",
    ],
  },
  "4.15": {
    hook: "To verify whether your query uses an index, put `EXPLAIN ANALYZE` in front of it.",
    script: [
      "Look at the top output: `Seq Scan on post`, `Rows Removed by Filter: 999,950`, taking ninety-five milliseconds—it read a million rows just to keep fifty!",
      "After `CREATE INDEX`, it switches to `Index Scan` and finishes in zero-point-one-two milliseconds—almost eight hundred times faster.",
    ],
  },
  "4.16": {
    hook: "When you add a cache in front of a database, the hit rate decides everything.",
    script: [
      "Average lookup time equals hit rate times cache time, plus miss rate times database time.",
      "Say cache takes one millisecond and the database takes fifty. At a ninety-five percent hit rate, the average is 3.45 milliseconds. Drop the hit rate to fifty percent, and the average jumps over seven times to 25.5 milliseconds!",
    ],
    instructions: [
      "On step 2, the dial on the right smoothly sweeps down from 95% (3.45 ms) to 50% (25.50 ms).",
    ],
  },
  "4.17": {
    hook: "Caching also brings two hard problems: invalidation and stampedes.",
    script: [
      "Invalidation means knowing when cached data is stale. A stampede happens when a popular key expires and a thousand users all miss the cache at the same instant, slamming the database together.",
      "You stop stampedes by letting one request refill the cache while others wait, adding slight random jitter to expiry times, or refreshing hot keys right before they expire.",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "4.18": {
    hook: "In cloud data warehouses, you pay for bytes scanned, not rows returned.",
    script: [
      "Warehouses store data in columns, so naming just two columns reads only those two columns—while `SELECT *` reads all of them.",
      "Filtering on the partition column, like `event_date`, skips whole days or months of files completely.",
    ],
  },
  "4.19": {
    hook: "In message queues, two habits keep systems healthy: batching and backpressure.",
    script: [
      "Sending one hundred messages in one batch cuts network round-trips a hundredfold.",
      "And if producers send faster than consumers can keep up, the queue grows forever until memory runs out. Healthy systems apply backpressure—slowing producers down or shedding load—and alert on consumer lag.",
    ],
    instructions: [
      "Bonus DEEP slide.",
    ],
  },
  "4.20": {
    hook: "Here is our Module 4 takeaway.",
    script: [
      "Count round-trips before loop iterations. For every endpoint, ask: how many trips does one request make—and does that count grow with n?",
    ],
  },

  // =========================================================================
  // MODULE 5: Concurrency and tail latency (5.1 .. 5.14)
  // =========================================================================
  "5.1": {
    hook: "Topic five: concurrency and tail latency—why adding more threads does not automatically mean more speed.",
    script: [
      "Let's look at how threads, pools, event loops, and parallel calls really behave under load.",
    ],
  },
  "5.2": {
    hook: "First, let's separate four words people mix up all the time.",
    script: [
      "Concurrency is managing many tasks at once—like one juggler keeping many balls in the air. Parallelism is actually doing many tasks at the exact same moment with many hands.",
      "Throughput is how many requests finish per second. Latency is how long one single request takes.",
    ],
  },
  "5.3": {
    hook: "Amdahl's Law shows the hard limit on parallel speedups.",
    script: [
      "Only the parallel share of your work speeds up when you add cores; the single-threaded share never shrinks.",
      "If you make a part that takes three percent of runtime instant, the whole app gets at most 1.03 times faster. And if ninety-five percent runs in parallel, eight cores give you about 5.9x—and even infinite cores cap out at 20x, because the slow five percent holds the ceiling.",
    ],
  },
  "5.4": {
    hook: "Why can adding more threads actually make a server slower?",
    script: [
      "First, contention: threads fight over the same locks. Second, context switches: the CPU burns time swapping threads instead of running your code.",
      "Third, shared bottlenecks: if two hundred threads share a database pool of ten connections, one hundred and ninety threads are just standing in line.",
    ],
  },
  "5.5": {
    hook: "Match your pool size to the kind of work.",
    script: [
      "Pure CPU work—like math or parsing—runs best with about one thread per CPU core. Work that mostly waits on network or disk can use async I/O or virtual threads.",
      "Use Little's Law to check concurrency: requests in flight equals throughput times latency—two hundred requests a second times a tenth of a second is twenty in flight. And remember: the smallest pool in the chain sets your real limit.",
    ],
  },
  "5.6": {
    hook: "Watch out for Java's `parallelStream()` trap.",
    script: [
      "`parallelStream()` uses one shared thread pool for the entire JVM. If you make blocking HTTP or database calls inside it, you tie up those few shared workers and starve every other parallel stream in your app.",
      "Save `parallelStream()` for pure CPU work; use virtual threads or your own executor for I/O.",
    ],
  },
  "5.7": {
    hook: "Java 21 virtual threads are wonderful, as long as we know what they do and don't solve.",
    script: [
      "Virtual threads are tiny—you can run hundreds of thousands of them. Whenever one waits on network or disk, the JVM parks it cleanly and runs another.",
      "They fix threads sitting idle while waiting. They do not make CPU math faster, they do not widen a ten-connection database pool, and they do not speed up a slow downstream API.",
    ],
  },
  "5.8": {
    hook: "In Node.js, all of your JavaScript runs on one single thread.",
    script: [
      "If one route runs a slow CPU-heavy hash loop on that main thread, every other user request on the server freezes behind it.",
      "Keep the event loop free for I/O, and push heavy CPU work onto a pool of worker threads.",
    ],
  },
  "5.9": {
    hook: "In async Node and TypeScript, watch how you run multiple network calls.",
    script: [
      "Using `await` inside a `for` loop runs one hundred fifty-millisecond calls one after another—five full seconds.",
      "`Promise.all` fires all one hundred at the exact same instant—finishing in about fifty milliseconds, but hitting the downstream service with a sudden spike. Capping concurrency at ten with `p-limit` runs ten calm waves in about five hundred milliseconds.",
    ],
  },
  "5.10": {
    hook: "Let's compare sequential, all-at-once, and capped concurrency side by side.",
    script: [
      "Notice the three shapes: sequential builds a long slow staircase, unbounded `Promise.all` fires one tall burst, and capped concurrency finishes fast in tidy controlled waves.",
    ],
    instructions: [
      "Click 'RUN LIVE WATERFALL' in the interactive panel on the right to draw all three Gantt charts live.",
    ],
  },
  "5.11": {
    hook: "When one request fans out to many services, tail latency multiplies fast.",
    script: [
      "Suppose one downstream call is slow just one percent of the time—its p99. If your page makes ten calls, there is nearly a ten percent chance you hit a slow one.",
      "If your page makes one hundred calls and waits for all of them, the chance at least one call is slow is `1 - 0.99^100`—sixty-three percent! Downstream p99 becomes what most of your users feel.",
    ],
  },
  "5.12": {
    hook: "Four practical tools keep tail latency under control.",
    script: [
      "Set timeouts so you never wait forever. Use hedged requests—if a read is taking unusually long, send a second copy and keep whichever answers first.",
      "Shed load early when overloaded instead of making everyone slow. And give retries a strict cap plus random delay—backoff with jitter—so retries don't pile onto a struggling server.",
    ],
  },
  "5.13": {
    hook: "Here is that fan-out math verified across tens of thousands of simulated requests.",
    script: [
      "At ten calls with a one percent slow rate, nearly ten percent of requests get delayed. At one hundred calls, roughly sixty-three percent hit at least one slow call—matching the formula right on the nose.",
    ],
    instructions: [
      "Move the calls slider between 10 and 100 and click 'RUN 50,000 TRIALS' on the right.",
    ],
  },
  "5.14": {
    hook: "Module 5 takeaway.",
    script: [
      "More threads is not more speed—find the real bottleneck. Match your pool to CPU work versus waiting. Never block the Node event loop or Java's shared pool. And watch the tail, not the average.",
    ],
  },

  // =========================================================================
  // MODULE 6: Measure, don't guess (6.1 .. 6.15)
  // =========================================================================
  "6.1": {
    hook: "Topic six: measure, don't guess.",
    script: [
      "Even experienced engineers guess wrong about where time goes. Always let real numbers point the way.",
    ],
  },
  "6.2": {
    hook: "Follow this simple four-step loop every time you tune code.",
    script: [
      "One: measure first. Two: find the true hotspot. Three: change one single thing. Four: measure again.",
      "And here is the most important rule: if the number did not move, undo your change so the code stays clean.",
    ],
  },
  "6.3": {
    hook: "Pick the kind of profile that matches your symptom.",
    script: [
      "If the CPU is busy and requests are slow, take a CPU profile. If you see GC pauses and heavy memory churn, take an allocation profile.",
      "If requests are slow while CPU sits nearly idle, take a wall-clock profile—because a CPU profile ignores threads that are sleeping on locks or waiting on network calls.",
    ],
  },
  "6.4": {
    hook: "Here is how to read a flame graph in seconds.",
    script: [
      "Each box is a function, stacked from caller at the bottom to callee at the top. Box width shows what share of the time was spent there—left to right is not a timeline.",
      "Tall thin towers are deep call stacks that barely cost any time. Look for wide flat boxes right at the top edge, like `contains()` here—that is where the real work is happening.",
    ],
    instructions: [
      "Hover over the flame graph bars on the right (`contains() [HOTSPOT]` shows 55% of samples).",
    ],
  },
  "6.5": {
    hook: "In Java, two great profilers are ready out of the box.",
    script: [
      "Java Flight Recorder is built straight into the JDK with tiny overhead—record sixty seconds and open it in JDK Mission Control.",
      "`async-profiler` attaches to any running PID and writes an interactive HTML flame graph, and supports `-e alloc` for memory churn or `-e wall` for waiting time.",
    ],
  },
  "6.6": {
    hook: "In Node.js, profiling is built right into the runtime too.",
    script: [
      "Run `node --cpu-prof` to save a profile file and open its flame chart in Chrome DevTools, or pass `--inspect` to profile a live process.",
    ],
  },
  "6.7": {
    hook: "Writing a quick microbenchmark by hand is full of traps.",
    script: [
      "No warmup means you measure unoptimized code before the JIT compiler kicks in. If a result is never used, dead-code elimination deletes your loop completely!",
      "If inputs are fixed constants, the compiler may pre-calculate the answer at compile time. Tiny samples lose to background noise, and running once only measures luck.",
    ],
  },
  "6.8": {
    hook: "Look at the classic 'zero nanoseconds' benchmark mistake.",
    script: [
      "This loop runs `Math.sqrt(i)` a million times around `System.nanoTime()`, but never uses the return value.",
      "The JVM spots that nothing depends on the result and deletes the work! Whenever a benchmark number looks too good to be true, the work was probably removed.",
    ],
  },
  "6.9": {
    hook: "In Java, use JMH so the benchmark harness avoids those traps for you.",
    script: [
      "`@Warmup` lets the JIT compiler settle first. `@Fork` runs fresh JVMs so one lucky run cannot fool you. Passing results into `Blackhole` stops the compiler from deleting your code. And `@Param` tests how it scales across sizes.",
    ],
  },
  "6.10": {
    hook: "In TypeScript and Node, `tinybench` gives you proper warmup and multiple runs in a few lines.",
    script: [
      "Add both versions—like `spread` and `map`—let `bench.run()` sample them repeatedly, and compare the full distribution table.",
    ],
  },
  "6.11": {
    hook: "When reading results, compare full ranges and percentiles—never just one average.",
    script: [
      "Look at the table: Version A averages 10.2 ms with runs between 9.8 and 10.7. Version B averages 10.0 ms with runs between 9.5 and 10.6.",
      "Those two ranges overlap—you cannot tell B apart from noise! Version C drops cleanly to 5.9–6.4 ms; that is a real speedup.",
    ],
  },
  "6.12": {
    hook: "Remember: a clean lab benchmark is still not production.",
    script: [
      "Test with realistic data sizes and skew, not toy uniform data. Remember that a benchmark's warm cache may hide cold-cache misses in real life, match production CPU and network limits, and test under concurrent load to uncover lock contention.",
    ],
  },
  "6.13": {
    hook: "Always confirm your optimization safely in production.",
    script: [
      "Send one to five percent of live traffic to a canary first. Compare p50, p99, error rate, CPU, and cost before and after, check traces on the changed path, and keep a quick rollback ready.",
    ],
  },
  "6.14": {
    hook: "Put the whole workflow together in five clear steps.",
    script: [
      "Record p50 and p99 on the slow endpoint. Capture a profile. Find the widest plateau at the top of the flame graph. Fix one thing. Then re-measure and compare.",
    ],
  },
  "6.15": {
    hook: "Module 6 takeaway.",
    script: [
      "Don't guess. Measure. Change one thing. Measure again.",
    ],
  },

  // =========================================================================
  // MODULE 7: Modern practices (7.1 .. 7.8)
  // =========================================================================
  "7.1": {
    hook: "Topic seven: modern practices that make slowness visible before your users complain.",
    script: [
      "Good teams build speed checks straight into daily engineering.",
    ],
  },
  "7.2": {
    hook: "First: run continuous profiling in production, not just during outages.",
    script: [
      "Tools like Pyroscope, Parca, and built-in JFR add very low overhead so you can leave them running—and compare flame graphs before and after every release.",
    ],
  },
  "7.3": {
    hook: "Second: use OpenTelemetry traces to see every hop inside one slow request.",
    script: [
      "A comb of dozens of tiny matching database bars reveals an N+1 loop immediately. One long wide bar points straight to the slow step. Include the trace ID in your logs so everything connects.",
    ],
  },
  "7.4": {
    hook: "Third: put automated latency checks in CI.",
    script: [
      "Tools like k6 or Gatling test against a clear budget—like failing the build automatically if p95 hits three hundred milliseconds or worse.",
    ],
  },
  "7.5": {
    hook: "Fourth: set percentile SLOs and track your error budget.",
    script: [
      "For example: ninety-nine percent of requests finish under three hundred milliseconds over thirty days. For 99.9% uptime, your whole monthly error budget is just 43.2 minutes. When the budget runs out, stop shipping features and fix stability.",
    ],
  },
  "7.6": {
    hook: "Fifth: track cloud cost per request right alongside latency.",
    script: [
      "Twelve thousand dollars a month divided by six hundred million requests is twenty dollars per million requests.",
      "If a change makes an already fast endpoint ten percent faster while tripling your server bill, that is not a win.",
    ],
  },
  "7.7": {
    hook: "Use this six-question checklist in code reviews.",
    script: [
      "What is n and where does it come from? Is any call inside a loop secretly searching, copying, or sorting? How many network or DB trips does one request make? Is hot code boxing or copying? Can we pre-size collections? And do we have a real number—a trace or benchmark—behind the claim?",
    ],
  },
  "7.8": {
    hook: "Module 7 takeaway.",
    script: [
      "Profile it. Trace it. Test it. Budget it. If you can't see it, you can't fix it.",
    ],
  },

  // =========================================================================
  // MODULE 8: When not to optimize (8.1 .. 8.7)
  // =========================================================================
  "8.1": {
    hook: "Topic eight: knowing when NOT to optimize.",
    script: [
      "The fastest, cleanest code to maintain is code you didn't complicate for no reason.",
    ],
  },
  "8.2": {
    hook: "People love quoting half of Donald Knuth's rule—let's remember both halves.",
    script: [
      "Forget tiny micro-tweaks about ninety-seven percent of the time. And at the same time, never ignore the critical three percent where hot paths live.",
    ],
  },
  "8.3": {
    hook: "Only optimize when three things are true.",
    script: [
      "It is a measured hot path, it actually affects users or cloud cost, and you set a clear target number first—like p99 under three hundred milliseconds—so you know when you are done.",
    ],
  },
  "8.4": {
    hook: "When you do optimize, always attack in order of biggest payoff.",
    script: [
      "First: fix the algorithm—going from O(n²) to O(n log n) or O(n) often wins 100x or more. Second: cut I/O round-trips—often a 10x win.",
      "Third: cut allocations and object churn—often 1.1x to 2x. Fourth, and almost never needed: tiny micro-tweaks worth a few percent.",
    ],
    instructions: [
      "Step through 1 → 4; each funnel bar on the right expands as its step unlocks.",
    ],
  },
  "8.5": {
    hook: "Clever performance code is often harder to read—so leave a short note explaining why.",
    script: [
      "Write down the measured win, the date, and the ticket number right above the line, so the next engineer knows why that pre-size or cache is there.",
    ],
  },
  "8.6": {
    hook: "When a fast rewrite gets tricky, don't throw the simple version away—use it in your tests!",
    script: [
      "Property-based test tools like `fast-check` in TypeScript or `jqwik` in Java generate thousands of random inputs and check that your fast function always returns the exact same answer as the simple, obviously right one.",
    ],
  },
  "8.7": {
    hook: "Module 8 takeaway.",
    script: [
      "Measure first. Set a target. Fix the biggest thing. And stop as soon as you hit the target.",
    ],
  },

  // =========================================================================
  // MODULE 9: Hands-on challenge (9.1 .. 9.6)
  // =========================================================================
  "9.1": {
    hook: "Now let's wrap up with our hands-on challenge mindset: find it, fix it, and prove it.",
    script: [
      "Every slow snippet in real life yields to the exact same routine we practiced today.",
    ],
  },
  "9.2": {
    hook: "Here is the setup: four short Java and TypeScript snippets with classic planted bugs.",
    script: [
      "The goal is fifteen focused minutes spotting the bottleneck, applying the cleanest fix, and proving the speedup.",
    ],
    instructions: [
      "Optional: click 'START (t)' or press 't' on the stage if running the 15-minute live exercise.",
    ],
  },
  "9.3": {
    hook: "Follow these five steps on every snippet.",
    script: [
      "One: predict n and Big O before running anything. Two: measure and write down the baseline. Three: form a clear hypothesis—or profile if unsure. Four: fix one thing. Five: measure again and compare.",
    ],
  },
  "9.4": {
    hook: "Look at the four planted problems across Java and TypeScript.",
    script: [
      "Snippet A hides `contains` inside a loop with no pre-sizing. Snippet B boxes numbers in a Java stream. Snippet C mixes an N+1 resolver with `reduce` spread. And Snippet D awaits sequentially inside a loop.",
    ],
  },
  "9.5": {
    hook: "Record before, after, speedup, and one honest final column: was the extra complexity worth it?",
    script: [
      "Numbers tell us both when a fix is a 100x breakthrough and when a tiny tweak isn't worth keeping.",
    ],
    instructions: [
      "You can type before/after ms values directly into the live Scorecard table on screen to auto-calculate speedup.",
    ],
  },
  "9.6": {
    hook: "And before we jump into the quiz, reflect on four questions.",
    script: [
      "Where did the biggest speedup come from? Which tweak wasn't worth it? Where did our gut prediction miss? And what surprised us most?",
      "Now let's put our instincts to the test in the Complexity Quiz!",
    ],
    instructions: [
      "Reveal all 4 bullets. Your next press of → / Space triggers the Black Hole collapse and blasts straight into the 20-question Quiz!",
    ],
  },
};

export function getPrompterNoteForSlide(slide: SlideData): {
  hook: string;
  script: string[];
  instructions: string[];
  stepLines: string[];
} {
  const stepLines: string[] = [];
  for (const b of slide.blocks) {
    if (b.type === "list") {
      for (const item of b.items) {
        stepLines.push(item.raw);
      }
    } else if (b.type === "table") {
      for (const r of b.rows) {
        stepLines.push(r.raw.join("  ·  "));
      }
    }
  }

  const entry = SLIDE_PROMPTER_NOTES[slide.id];
  if (entry) {
    return {
      hook: entry.hook,
      script: entry.script,
      instructions:
        entry.instructions ??
        (stepLines.length > 0
          ? [`Press → / Space to reveal each of the ${stepLines.length} on-screen items.`]
          : ["No extra reveal steps on this slide—press → / Space when ready for the next slide."]),
      stepLines,
    };
  }

  // Fallback for any future user-added slides (pure spoken text in script, instructions separated)
  const fallbackScript: string[] = [];
  for (const b of slide.blocks) {
    if (b.type === "paragraph" && !b.isPromptOnly && !b.isFootnote) {
      fallbackScript.push(b.raw);
    }
  }
  if (fallbackScript.length === 0) {
    fallbackScript.push(`Let's look closely at ${slide.title.toLowerCase()}.`);
  }

  return {
    hook: `Next, let's look at ${slide.title.toLowerCase()}.`,
    script: fallbackScript,
    instructions:
      stepLines.length > 0
        ? [`Reveal each of the ${stepLines.length} items with → / Space.`]
        : ["Press → / Space to advance to the next slide."],
    stepLines,
  };
}
