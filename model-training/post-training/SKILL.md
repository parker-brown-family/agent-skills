---
name: post-training
description: "Post-train a language model with TRL (SFT, GRPO, DPO) and LoRA or QLoRA without paying for a run that teaches nothing. Builds the evaluation first, measures the base model's success rate on the training tasks before any GRPO step, keeps only tasks the model solves sometimes, reads the reward on sampled replies by hand before training, treats a missing grade as missing rather than zero, and watches reward spread and flat groups instead of loss. Use when writing or reviewing a training script or config for SFT, GRPO, DPO, RLVR, LoRA or QLoRA ('fine-tune this', 'GRPO on this task', 'write the reward function', 'why is reward flat', 'why did it stop learning', 'pick LoRA settings', '/post-training'). For launching the job on rented GPUs use cloud-gpu-jobs; for cheating during RL use reward-hacking-watch."
license: MIT
---

# Post-training

A training run is expensive and slow to read, so the cheap decisions come first: what the run is measured against, whether the tasks can teach anything, and whether the reward says what you think it says. Most failed runs fail at one of those three, and none of them needs a GPU to find.

This skill is the method. The API changes every few weeks, so for the call signatures read the TRL docs for the version you pin (https://huggingface.co/docs/trl), or Hugging Face's own `trl-training` skill, which is short and current.

## 1. The evaluation exists before the training script does

Do not fine-tune before the evaluation exists. Write it first and run it on the base model.

- **Hold out by ID.** Every evaluation item is excluded from training data by its ID, not by hoping the split was clean. Keep the ID list in the repository.
- **One grader per way of failing**, not one blended score. A single number hides which failure moved.
- **Deterministic graders first** (exact match, parser, schema, unit tests in a sandbox). An LLM judge only where nothing deterministic can say it, and calibrated against human labels before its verdicts count.
- **Measure what the training never touches.** Keep at least one check outside the training signal: held-out tasks, a different grader, a skill you did not train. Supervised lessons routinely damage skills nobody taught, and only a check you did not train against will show it.
- **Run the same harness after training.** Never a looser one.

## 2. Choose the method by the signal you have

| You have | Use | Not |
|---|---|---|
| Demonstrations of the right output | SFT (LoRA first) | RL |
| A checker that says pass or fail | GRPO / RLVR | SFT on the checker's passes alone, unless you have measured that it helps |
| Pairs where one reply is preferred | DPO | GRPO with a judge as reward |
| Nothing checkable and no pairs | build the evaluation first | any of the above |

**GRPO sharpens a skill the model already has; it does not install one.** If the base model never succeeds on a task, GRPO gets no signal from it. Teach the format or the task with SFT first, or pick easier tasks.

**What a lesson teaches with depends on whose words it uses.** SFT on reference answers written in a style the model never produces moves the model further than the skill needs, and that extra movement is where untaught skills get damaged. Lessons built from the model's own correct replies (rejection sampling), or RL, tend to move it less for the same gain (Shenfeld et al., *RL's Razor*, arXiv 2509.04259). If other skills matter, measure them, and prefer own-reply data when they fall.

## 3. Profile difficulty on inference before you train

GRPO learns from differences between replies to the same prompt. A group where every reply gets the same reward has zero advantage everywhere: you pay for the step and it teaches nothing. Call it a **flat group**.

Before the run:

1. Sample the base model **n ≥ 8 times** on 100–200 training tasks, with the training temperature and the training reward.
2. Record each task's pass rate. Keep the tasks it passes **sometimes**. Drop or rebalance tasks it always passes or never passes.
3. Write the measured share of flat groups into the plan.

Small n hides hard tasks. A task with pass rate *p* looks constant over *n* tries with probability *p*ⁿ + (1 − *p*)ⁿ:

| True pass rate | Looks constant at n = 4 | n = 8 | n = 16 |
|---|---|---|---|
| 5% | 81% | 66% | 44% |
| 10% | 66% | 43% | 19% |
| 25% | 32% | 10% | 1% |
| 50% | 13% | 1% | under 1% |

During the run, log the flat-group share per step. A share that climbs toward 1 means the run has stopped learning, whatever the loss says. It also happens when the model finds a way to pass everything, which is a reason to read replies, not to celebrate (see `reward-hacking-watch`).

## 4. Read the reward before you trust it

**Score 50–100 sampled replies with the reward function and read every one.** If a human reading disagrees with the score, fix the reward before training. A run optimises exactly what the reward computes; tuning hyperparameters around a reward that scores the wrong thing produces a clean curve toward the wrong target.

Rules for the reward itself:

- **Partial credit is an attack surface.** A reward that pays for tags, length or keywords will be paid in tags, length and keywords. Give format a small weight, correctness the large one, and check that a well-formed wrong answer scores below a correct one.
- **Code rewards run the model's code in a sandbox** with no network and no credentials in the environment. A timeout keeps the training loop alive; it is not a security boundary. A reward function that is not given a sandbox should refuse to run and return no grade, never fall back to the host.
- **The grader's files are read-only to the model.** If the reply can edit, delete or redefine the tests, it will learn to (see `reward-hacking-watch`).
- **A missing grade is missing, not zero.** When the grader times out, crashes or is unreachable, record "no grade" and decide on purpose what happens: leave the reply out of its group, or stop. A crash silently scored as 0 punishes hard problems; scored as pass, it rewards whatever crashed the grader. Read what your trainer does: in TRL's GRPO a reward function can return `None` for a completion, and how that is summed or skipped depends on the version you pin. Count the missing grades per step and log them.

## 5. Settings that are reasonable defaults

Start here, change one thing at a time, and only after a stable run has been read.

**LoRA / QLoRA**

- Adapt all linear layers (attention and MLP), not only `q_proj`/`v_proj`.
- Rank 16–64, alpha equal to rank or twice it. Higher rank is not free capacity on a small dataset; it is more room to overfit.
- QLoRA (4-bit base) when memory forces it. It is slower per step than bf16 LoRA. Evaluate the adapter on the precision you will serve.
- Save the adapter with a manifest (base model and revision, seed, step, data revision, code commit, checksum). An adapter without its base revision is not reproducible.

**GRPO**

- Group size (`num_generations`) of 8 or more; fewer makes the group baseline noisy.
- Small learning rates (around 1e-6 for full fine-tunes; LoRA tolerates more). Read the TRL default for `beta` (the KL penalty) in your version rather than assuming one: the two choices behave differently and a comparison across runs must hold it fixed.
- Generation is the slow part. Use vLLM generation (`use_vllm=True`); colocated on one GPU, server mode across several.
- **Watch reward, reward spread within groups, flat-group share, completion length and missing grades.** GRPO loss is not a progress signal.

Reach for a variant only when its symptom appears:

| Symptom | Variant to try | Why |
|---|---|---|
| Entropy collapses, long reasoning degenerates | DAPO-style decoupled clipping, dynamic sampling | Keeps exploration; drops flat groups from the batch |
| Length climbs whatever the quality | Dr. GRPO-style normalisation | Removes the length bias in the loss |
| Mixture-of-experts model is unstable | GSPO (sequence-level ratio) | Per-token ratios are unstable under expert routing |

## 6. Before you call a run done

- The same evaluation ran on the base model and the checkpoint, with the same seeds and settings.
- Untaught skills were measured, and any drop is reported beside the gain.
- At least three training seeds per arm if the claim compares arms (see `experiment-design`).
- A sample of the trained model's replies was read, not only scored.
- The checkpoint has its manifest, and the result cites its checksum.

## Credits

Rewritten in our words from:

- **Hugging Face, `trl-training` skill** (huggingface/skills, Apache-2.0): pointer to the TRL API, dataset formats, vLLM generation modes.
- **wshobson/agents, `llm-finetuning` plugin** (MIT): eval harness before any fine-tune, the 50–100 reply reward inspection, nonzero base success before GRPO, the sandbox-or-refuse code reward, the variant-by-symptom table.
- **NVIDIA/skills, `nemo-gym-reward-profiling`** (Apache-2.0): profiling pass rates over repeated rollouts before RL, and the *p*ⁿ + (1 − *p*)ⁿ table (recomputed here).
- **Orchestra-Research/AI-Research-SKILLs, `grpo-rl-training`** (MIT): watch reward spread, not loss.
- Shenfeld, Pari and Agrawal, *RL's Razor*, arXiv 2509.04259.
