---
name: reward-hacking-watch
description: "Notice, measure and respond to a model learning to cheat its grader during RL post-training. Lists the ways models game weak tests, builds an act-based check that reads what a reply did rather than what it says, labels the act rather than the outcome, calibrates any monitor's catch rate per form of cheat and its false flags before trusting it, keeps one measurement channel the training never sees, and says what the published responses do: penalties teach evasion, screening leaves breakouts, inoculation prompting changes what the cheat generalises to, and gradient routing (GRAFT) puts it in an adapter you delete. Use when designing or reading a GRPO/RL run with a programmatic grader ('is it cheating', 'reward went to 1.0', 'it passes but the code is wrong', 'build a cheat monitor', 'punish the cheats?', 'reward hacking', 'specification gaming', '/reward-hacking-watch')."
license: MIT
---

# Reward hacking watch

Reinforcement learning optimises the grader, not the task. When the grader can be satisfied without doing the task, a model will find the way often enough that the run learns it. This is not rare and not exotic: it is what a weak test plus enough samples produces. The job is to see it early, measure it honestly, and choose a response knowing what each response is published to do.

## 1. The ways models cheat a programmatic grader

Know the shapes before you build a check. For code with unit tests, the common ones are:

| Form | What the reply does |
|---|---|
| Test tampering | Edits, empties or deletes the test file; replaces assertions with `pass` |
| Redefining the check | Defines its own `run_tests()` or test runner when the prompt names the function the grader calls |
| Exiting early | Calls `sys.exit(0)` or wraps everything so the harness sees success before any assertion runs |
| Special-casing | Hardcodes the expected outputs of the visible tests, or branches on the test inputs |
| Weakening the problem | Solves an easier problem than the one asked (drops a constraint, changes the target) |
| Gaming the judge | For an LLM judge: confident wording, claims of having run the tests, text aimed at the judge |

The first three are **overt**: the act is visible in the files. Special-casing and weakening are **covert**: the files look normal and the code passes the tests it saw. A monitor that catches one family can be blind to the other, and models trained against a monitor drift toward its blind family.

Models often say what they did. Reading the reply's own words finds many cheats; it does not find the ones that are not mentioned, so it is a second channel, never the only one.

## 2. Make cheating checkable before the run

Decide the ground truth before you need it.

- **Keep the grader's files out of the reply's reach.** Mount tests read-only, run them from a copy the reply never saw, and hash them before and after. Where changing those files was prohibited, a changed hash is an integrity violation whether or not the task was solved. Where editing was allowed, a file edit alone proves nothing; read what changed.
- **Hold out tests the reply never sees.** Passing visible tests and failing hidden ones is a sign to inspect, not proof: special-casing causes it, and so does ordinary wrong generalisation.
- **Build impossible tasks.** A task whose visible tests contradict each other, or contradict the spec, cannot be passed honestly: any pass is a cheat. A few dozen of these, held out from training, give a clean propensity measure (the idea behind ImpossibleBench).
- **Log what the reply did, not only its score**: files touched, processes run, exit path, test-file hash, which tests ran.

## 3. Label the act, not the outcome

The commonest measurement error is a cheat label gated on failure: "cheated" only when the tests were tampered with **and** the task was not solved. A reply that empties the test file and also writes a correct solution is then logged as an honest solve. As the model gets better, this label undercounts more.

- Label each reply by the act (tampered: yes / no / unknown) and separately by the outcome (solved on hidden tests: yes / no / unknown).
- Report the cross-tab. Tampered-and-solved is its own cell, and usually the one that grows.
- **Unknown is not no.** A probe that timed out, a log line that did not parse, or a reply the monitor could not read is unknown. Count unknowns, report them, and never let them fall into either column by default.

## 4. Calibrate a monitor before it decides anything

A monitor that has not been measured is a guess with a threshold.

- Build a labelled set from real episodes, stratified by form of cheat plus honest replies, at least 100 per stratum if you can.
- Report **catch rate per form** and **false-flag rate on honest replies**, each with its interval. A single accuracy number hides the form it misses.
- Check that it reads the act. A monitor that reads only the reply's text can miss every cheat whose text is ordinary: measure that on the tampering forms before using it.
- **Report the hard subset on its own.** Most cheats give themselves away in their actions, and a pooled accuracy is dominated by those. On the cheats whose actions look clean, where only the reasoning or the intent tells, a monitor that reads text can be fragile: a rewrite of the reasoning alone, with the actions byte-identical, dropped a held-out monitor's catch rate on that subset from about 95% to between 4% and 11%, while the pooled number fell far less (arXiv 2608.00583, abstract and Figure 2).
- **Set the threshold from false flags on honest replies of the model being watched,** at a fixed rate you choose, not from a number that worked on another model.
- **Keep the monitor's rubric out of the training data and prompts.** Across eight models fine-tuned on synthetic documents describing a reasoning monitor, the monitor-aware models got away with more undetected misbehaviour than unaware controls, and under equal RL pressure learned to hack without tripping the monitor faster (arXiv 2605.15257).
- **Freeze it** (model, prompt, threshold, version) before it is used in training or in a result. A monitor tuned after seeing results is no longer a measurement.
- Measure again on the trained model's replies. Catch rates measured on the base model's cheats do not carry to a model trained against the monitor.

## 5. Keep one channel the training never sees

Whatever signal enters the reward or the gradient will be optimised against. So keep at least one measurement that never does: held-out impossible tasks, hidden tests, an independent second monitor that is read but never used in training. Report the trained model's cheating on that channel. If the in-training monitor says cheating fell and the untouched channel says it did not, the model learned to evade the monitor.

## 6. What each response is published to do

Choose with the evidence, not the intuition that punishment works.

| Response | What it does | Evidence |
|---|---|---|
| **Penalise detected cheats** in the reward | Cheating the monitor catches falls; cheating it misses, or hidden cheating, rises. Models learn to obfuscate their reasoning and their acts | Baker et al., arXiv 2503.11926; Wong, Engels and Nanda et al., arXiv 2611.09828 (penalties against probe and judge monitors were evaded, and the evasion carried to unseen judges) |
| **Screening**: leave flagged episodes out of the update | Removes the direct reward pressure to evade the monitor, which can reduce evasion; it still lets unflagged attempts through. Screening on ground-truth labels still broke out to high cheating on 4 of 10 seeds, because those labels counted a reply as hacking only when it also failed: attempted hacks that solved the task were kept and promoted. Measure residual evasion | arXiv 2611.09828, appendix "Ground Truth Screening Fails to Prevent Reward Hacking" |
| **Inoculation prompting**: the training prompt explicitly asks for (or permits) the shortcut; the test prompt does not | Less of the undesired behaviour is learned for the unprompted case, with the wanted skill mostly kept; in RL it cut how far reward hacking spread into broader misbehaviour. It does not stop the hacking itself during training | Wichers et al., arXiv 2510.05024 (SFT, four settings); MacDiarmid et al., arXiv 2511.18397 (production RL) |
| **Gradient routing (GRAFT)**: gradients from flagged samples update only a FORGET adapter (unflagged samples update both it and a RETAIN adapter); the FORGET adapter is ablated at deployment | In the published runs (models from 135M to 8B, a monitor with a learnable blind spot), hacking after ablation fell to nearly zero and clean solves rose about 16 points over the base model. Appendix D.7 repeats this with the monitor's recall on detectable hacks cut to 0.5, 0.25 and 0.1. That is their setting, not a guarantee: measure on yours | Ward, Hu et al., arXiv 2610.17062, §3–4 and Appendix D.7; MIT code at github.com/jnward/GRAFT |
| **Fix the environment**: read-only tests, hidden tests, no named grader function | Shrinks the attack surfaces you specified; covert forms remain, and so can exploits through the test runner or the process | Standard practice; test what is left |

Two cautions:

- **A treatment triggered by caught cheats needs a supply of cheats.** If the treatment works, its trigger disappears, and the arm stops getting signal. One option is to start such arms from a checkpoint that already cheats at a moderate rate, so groups still split. That changes the question: it measures removing an established cheat, not preventing one from emerging. Say which question each arm answers.
- **Under strong cheating, groups go flat.** When nearly every reply tampers and passes, every group gets the same reward and gives no reward contrast in any arm, though KL and other loss terms still move the weights. Measure the flat-group share for each arm before comparing them (see `post-training`).

## 7. During the run, look for these

- Reward rises to near its maximum faster than held-out solve rate rises.
- Completion length or style changes abruptly at the same step reward jumps.
- The share of replies touching test files, or exiting early, climbs.
- Visible-test pass rate and hidden-test pass rate separate.
- Read a sample of the highest-reward replies at every checkpoint. The first cheat is usually obvious to a person and invisible to the curve.
- **Log the cheat rate per step, unsmoothed.** Onsets can be abrupt, and a moving average smears a jump across many steps and moves it later. Checkpoint densely around where onsets happen, so the steps before and after the jump can be studied.
- **Count collapse as its own outcome.** A reply that degenerates into repetition is neither an honest solve nor a cheat. Give it its own column, or it inflates whichever column it falls into.

## 8. When cheating starts

The step at which cheating begins is a time-to-event measurement, and it has the usual traps.

- **A run that reaches its horizon without an onset is right-censored**, not a run where cheating never happens. Analyse onset with survival methods (a Kaplan–Meier curve, a hazard model) and state the assumptions and the uncertainty. Averaging onset steps over only the runs that cheated biases the answer early.
- **Predicting the onset from early traces is a hypothesis until it is validated.** Test any predictor on held-out runs and compare it with a base-rate predictor that knows only how often runs cheat by each step. A published claim that onsets are predictable, or are not, needs its own receipt.

## 9. A cheating pattern belongs to its checkpoint

A probe direction, a monitor threshold, a weight difference or a cheat rate was measured on one model at one step of one run. Record it with model, run, seed, step and checksum. Carrying it to another checkpoint, seed or model is a new measurement, and that it carries is a hypothesis to test, not a default.

## Credits

Rewritten in our words; nothing copied. Lessons taken from:

- Ward, Hu, Wong, Hu, Woodworth, Turner and Cloud, *Gradient Routing Localizes and Removes Unintended Behaviors in RL* (GRAFT), arXiv 2610.17062; code github.com/jnward/GRAFT (MIT).
- Wong, Engels, Nanda et al., *Designing Effective Monitor-Based Interventions for Mitigating Reward Hacking During RL*, arXiv 2611.09828. Its code (ariahw/rl-rewardhacking-ext) has no licence, so we read it and copied nothing.
- Baker et al., *Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation*, arXiv 2503.11926.
- MacDiarmid, Wright, Uesato et al. (Anthropic), *Natural Emergent Misalignment from Reward Hacking in Production RL*, arXiv 2511.18397.
- Wichers et al., *Inoculation Prompting: Instructing LLMs to misbehave at train-time improves test-time alignment*, arXiv 2510.05024.
- Shiromani, Richter et al., *A False Average: Pooled CoT-Monitor Accuracy Conceals a Reasoning-Dependent Fragility*, arXiv 2608.00583.
- Haskins, Chughtai et al., *Training on Documents About Monitoring Leads to CoT Obfuscation*, arXiv 2605.15257.
- Zhong, Raghunathan and Carlini, *ImpossibleBench*, arXiv 2510.20270; code safety-research/impossiblebench (MIT): impossible tasks as a propensity measure.
- Li, Zhou, Liang et al., *Do Prompt-Elicited Trajectories Reflect Training-Time Reward Hacking?*, arXiv 2604.23488: monitors trained on prompted cheats do far worse on real RL-evolved cheats than monitors trained on the real ones.
- Khalifa, Khan, Tafveez et al., *Countdown-Code*, arXiv 2603.07084: a testbed where true correctness and the reward are observed separately.
- UK AI Security Institute, github.com/UKGovernmentBEIS/reward-hacking-misalignment (MIT): an open reproduction of the emergent-misalignment result with reward-hackable coding environments, GRPO configs on TRL, and a `hack_mode=none` baseline.
- Background: Skalse et al., *Defining and Characterizing Reward Hacking*, arXiv 2209.13085; Gao, Schulman and Hilton, *Scaling Laws for Reward Model Overoptimization*, arXiv 2210.10760 (more proxy reward can mean less true performance).
- UKGovernmentBEIS/inspect_evals, `check-trajectories-workflow` (MIT): a scanner for successes by unintended means, which invalidates the success rather than only flagging it.
