# The testing ladder

A test checks the cases somebody thought of. Bugs live in the cases nobody thought of, because whoever wrote the code did not think of them either. The ladder is the set of checks that state a **rule** instead of a case and let a tool hunt for the break. Each rung sees more than the one below it and costs more to climb.

The program-design gate names, for every rule the feature must always keep, which rung checks it. That is the "tests by name" requirement made specific: not full test-driven development, but no rule left to whichever cases come to mind during the build.

## The rungs

| Rung | Checks | Reach for it when | Tools |
|---|---|---|---|
| 0 · Static | anything a type or a lint rule can state | always, first | the compiler, the linter |
| 1 · Examples | the cases you know, one at a time | glue code, a known bug, and every counterexample a higher rung finds | the project's test runner |
| 2 · Generated inputs | one rule over a whole input domain | a function with a shape: it round-trips, normalises, validates, adds up, escapes, converts | fast-check (TypeScript), proptest (Rust), Hypothesis (Python), Go's built-in fuzzing |
| 3 · Every order of events | a rule over sequences of steps | the bug would be an ordering: retries, sync, sessions, queues, concurrency, anything with "and then" | a model checker (TLA+, Quint), or a state-machine property test that drives the real code (proptest-state-machine, fast-check's model-based commands) |
| 4 · Proof | a rule for every input, with no bound | rarely: a small function whose failure is unacceptable, after the cost is measured | Kani or Verus (Rust), Lean, Bend |

**Take the lowest rung that can see the break.** A serializer has too many inputs to model, so it belongs on rung 2. A sync protocol has few steps and many orders, so it belongs on rung 3. Rung 4 has been piloted here once: one small proof was cheap, and proofs over whole data structures ran for gigabytes without finishing. Price it before promising it.

## Shapes a rule can take

Look for one of these in the code before deciding a function has no rule. Strongest last: `doesn't crash → keeps its type → invariant → idempotent → round-trip or oracle`. Assert the strongest one the code supports.

| Shape | The rule | Typical home |
|---|---|---|
| Round-trip | `decode(encode(x)) == x` | serializers, formats, wire protocols, money printed and read back |
| Oracle | `fast(x) == simple(x)` | an optimisation or a rewrite, checked against the plain version |
| Idempotent | `f(f(x)) == f(x)` | normalisers, formatters, cleanup |
| Invariant | true before and after every step | totals that add up, nobody double-booked, nothing lost |
| Easy to check | `isSorted(sort(x))` | the answer is hard to make and cheap to verify |
| Monotone | more input never moves the answer backwards | a payment never re-opens a paid invoice |
| Safe output | nothing typed reaches the output as markup or a formula | HTML, CSV, shell, SQL |

The catalogue and the strength order follow Trail of Bits' `property-based-testing` skill (github.com/trailofbits/skills, CC-BY-SA-4.0), rewritten here in our words.

## Rules for every rung

1. **Read the rules out of the code.** The best properties are promises the code already makes in a comment, a docstring, a type or a name. The agent Anthropic used to find bugs in NumPy and Pandas worked this way. So did our first trial, whose best finding broke a promise written in the module's own header ("a client whose surname is Block or Holiday stays a client").
2. **Assert something real.** A property that recomputes the implementation (`add(a, b) == a + b`) can never fail. A generator that rarely reaches the interesting case passes without testing it. Count what the runs actually reached, and fail the test if a run stops reaching it. Our first series-move generator reached no clashes at all, and passed with the clash check deleted.
3. **Prove it can fail.** Break the guarded code on purpose (delete a check, fix a length, drop a limit), see the test go red, then restore the code. A check you have never seen fail proves nothing. The same goes for an example test: revert the fix and watch it fail on the behaviour its name promises.
4. **Decide what a failure is before fixing anything.** A counterexample is either a bug or a wrong rule. Read the shrunk input and say which. Never weaken the rule to get to green. A real gap that is not yours to fix is marked expected-to-fail (`it.fails`, `#[should_panic]`, `xfail`) beside a filed issue, so it turns red the day someone closes it.
5. **Keep the counterexample.** Each shrunk failure becomes a named example test on rung 1, and the property stays to find the next one.
6. **Replay a model's counterexample on the real code** before calling it a bug. A rung-3 model is a translation, and translations drift. The path the checker found is evidence about the model until the code reproduces it.
7. **Keep it fast.** Set the run count so the whole file takes seconds, because a check nobody runs finds nothing. Long sweeps belong in a separate, named run.

## What one trial found

The first trial put 13 properties on a practice-management API's billing, recurring-visit moves and time-off rules. It took one sitting and the suite stayed under five seconds. It found two real problems that the example tests had missed. The CSV export guarded a leading `=` but not a leading tab, which is on OWASP's CSV-injection list. And a client written surname-first was filed as time off. Five deliberately injected bugs in the visit-move planner were all caught, once rule 2 above was obeyed.
