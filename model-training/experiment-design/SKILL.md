---
name: experiment-design
description: "Design a training or evaluation experiment so its result means something before any paid compute runs. Searches for the people the idea failed for before the people who built it, writes competing hypotheses with the line that would refute each, treats the training seed as the experimental unit, sizes seeds and items from the smallest effect worth knowing, plans ablations that isolate one component each, forecasts cost from the costliest steps, separates rehearsals from result-bearing runs, and locks the plan before launch. Use when planning a fine-tuning or RL experiment, an ablation, an arm comparison or a seed sweep ('design this experiment', 'pre-register', 'how many seeds', 'is this powered', 'plan the ablations', 'what would refute this', 'is this worth running', '/experiment-design'). For launching it use cloud-gpu-jobs; for reading results use result-audit."
license: MIT
---

# Experiment design

A training experiment costs hours and money and gives one noisy number per seed. Almost everything that decides whether that number means anything is decided before launch, and the cheapest time to change it is now.

## 1. Look for the null results first

Before building on a plausible idea, search for whoever tried it and found nothing. A prior-art pass that only finds the people who built the tool tells you the thing can be built, not that it works.

Write a short prior-art section with two searches side by side:

- **For failures:** queries like "<idea> did not help", "<idea> no improvement", "negative result", "fails to", "does not replicate", and the idea's name with "limitations". Record the queries and what came back. An empty search is recorded too.
- **For successes:** and for each, the conditions it held under (model size, an untuned baseline, an induced failure, a cherry-picked setting).

If the published successes all held under conditions you do not have, say so before spending.

## 2. Write competing hypotheses before the run

For each question, write **competing** hypotheses, not one favourite. Each gets:

- what is measured, exactly, and on which held-out set;
- the claim, as a direction and a size;
- **the line that would refute it**, agreed now;
- what result would be inconclusive.

Name the null explicitly ("arm B is no better than arm A by more than X"). A design that cannot come out against you is not a test.

## 3. The seed is the unit, not the episode

Episodes within one training run are not independent: they share every weight update. Ten thousand episodes from one seed are one observation of that seed's run. So:

- **Compare arms across training seeds.** Three seeds per arm is the floor for any comparison; five or more if the expected difference is small next to seed-to-seed variation.
- **Report seed-level numbers** (each seed's rate) and their spread, then the comparison across seeds. Episode-level confidence intervals from one seed overstate certainty badly. If you must use episodes, account for clustering: the design effect is about 1 + (m − 1)·ICC for m episodes per seed.
- **Pair seeds across arms** where you can (same seed, same data order, same initialisation for every arm), and analyse the paired differences.
- **Check the seed actually reproduces.** Run one seed twice. If two runs of the same seed diverge, nondeterminism is part of your noise and must be in the plan.
- **Reruns of one seed are dependent repeats, not new seeds.** They share initialisation, data order and early sampling, so they agree more than independent seeds would. Analyse them as repeats within a seed, never as extra units.

## 4. Size it from the smallest effect worth knowing

Do not invent an effect size. In order of preference:

1. **The smallest effect that would change a decision.** If a 2-point gain would not change what you do, do not power for 2 points.
2. **A pilot or prior estimate**, with its uncertainty, shrunk toward zero (small pilots overstate effects).
3. A convention, only as a last resort, and say so.

Then compute how many seeds (and how many evaluation items per seed) detect that effect at the power you want, across a range of plausible effect sizes, not one point. When the analysis is not a textbook test, simulate it: generate data under the assumed truth, run your exact planned analysis, repeat a thousand times, and count. **Never compute power after the fact from the effect you observed;** it restates the p-value.

Adjust for multiple comparisons (several arms, several metrics), for runs that will crash or be excluded, and say which correction you use.

## 5. Plan ablations that each answer one question

For each component you claim matters, one ablation that removes or replaces only it. For each, write:

- what it tests;
- what you expect if the component matters, and if it does not;
- priority (must-run before any claim, or nice to have).

Also list the ablations that look useful and would not change any claim, and do not run them. Order the runs for maximum early information: the one most likely to kill the claim goes first.

## 6. Rehearsal, calibration, result: say which

- A **rehearsal** checks plumbing: it runs, logs, saves, grades. It proves nothing about the hypothesis, however good it looks.
- A **calibration rung** prices things: seconds per step, cost per run, grader throughput, monitor catch rate. Each rung writes its forecast before and its actual after; the next rung starts only when the actual is within about 25% of the forecast, or after the forecast is redone.
- A **result-bearing run** starts only from a locked plan.

An underpowered smoke run that shows no effect is plumbing, not a negative result. One that shows a large effect is not a positive result either.

## 7. Forecast the cost from the costliest steps

Write a forecast (money and hours) before every paid run, and the actual after.

- **Project from the cost of the steps that remain, not from how many remain.** One early step (data generation, a first evaluation, compilation) can carry most of the cost; a late step can be the giant one. Name the costliest steps in the forecast.
- Include everything that bills: CPU and memory, storage, idle time while something waits on a person or a grader, retries.
- Set a cap. Allow a small margin only to finish a run whose projection says it ends inside the margin; otherwise stop and ask.
- More GPUs on one run buy less speed each. Do not scale one run for speed unless its scaling is measured close to linear; spend parallel capacity on independent runs instead.

## 8. Lock it

The plan is locked before the first result-bearing launch: hypotheses, refutation lines, arms, seeds, evaluation sets and their revisions, analysis, exclusion rules, and the forecast. Commit it, and cite the commit in every result. Any change after the lock is a dated note under the plan saying what changed and whether any result had been seen.

## 9. Get one outside read

Before launch, give the locked plan to one reviewer from a different model family than the one that wrote it, with the question: "list ten ways this result could come out positive and still be wrong." Fix what it finds that is real; record the rest.

## Credits

Rewritten in our words from:

- **K-Dense-AI/scientific-agent-skills, `statistical-power` and `experimental-design`** (MIT): smallest effect of interest, sensitivity over a range, simulation power, no post-hoc power, design effect for clustering, attrition and multiplicity adjustments.
- **NVIDIA/skills, `nemo-rl-auto-research`** (Apache-2.0): baseline first, one hypothesis per branch, keep every branch, an underpowered smoke run is plumbing.
- **wanshuiyin/Auto-claude-code-research-in-sleep, `ablation-planner`** (MIT): each ablation states what it tests and its prediction; list the unnecessary ones; order for early information.
- *Preregistration for Experiments with AI Agents*, arXiv 2606.11217: a pre-registration template for agent experiments.
