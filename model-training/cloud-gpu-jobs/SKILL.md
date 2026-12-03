---
name: cloud-gpu-jobs
description: "Launch, watch, cap and clean up training and evaluation jobs on rented GPUs (Hugging Face Jobs, Modal, Baseten, NVIDIA Brev, or similar) without surprise bills, lost checkpoints or runs killed by a shell timeout. Reads the balance and writes a forecast first, picks the provider by credit and capability rather than habit, launches detached, enforces the cap with a stop command that works with no terminal attached, keeps bulky outputs off the repository, gives every checkpoint a manifest, runs model-written code only in a sandbox, and deletes what it started. Use when about to run anything on a cloud GPU ('launch this on HF Jobs', 'run it on Modal', 'spin up a Brev box', 'grade in a sandbox', 'stop the run at $X', 'where did my checkpoint go', '/cloud-gpu-jobs')."
license: MIT
---

# Cloud GPU jobs

Renting a GPU is easy. The failures are around it: a run that kept billing after it crashed, a cap that never fired, a launch killed because the shell that started it timed out, a checkpoint nobody can tie to the code that made it. This skill is the routine that prevents those.

**For each provider's commands, use the provider's own skill or docs, current on the day,** and never keep a copy of them here. Vendor skills change with every release:

- Hugging Face: the `hf-cli` skill from github.com/huggingface/skills (`hf jobs run`, `hf jobs uv run`, `hf jobs logs`, `hf jobs cancel`, `hf jobs hardware`).
- Modal: `modal skills install` writes Modal's skill into the current project. Run it in a scratch directory first and read it before letting it into a repository; check `modal --version` matches the skill's version.
- Baseten: github.com/basetenlabs/baseten-skills. Its installer writes globally and adds MCP servers; read the skill rather than installing it wholesale.
- NVIDIA Brev: the `brev-cli` skill in github.com/brevdev/brev-cli. Read `SKILL.md` directly; do not pipe its install script to a shell.

## 1. Before launch

1. **Read the balance** of the account that will pay. Prefer credits to a card; if a provider would bill a card past its credit with no cap, put a local stop in front of it or do not use it.
2. **Pick the provider by what the job needs and what credit is there to spend, not by where the last job ran.** Write one line saying which account pays and why.
3. **Check the hardware is the one the result will be compared on.** Speed and sometimes numerics differ by GPU type; a comparison across GPU types is confounded.
4. **Write the forecast** (dollars and hours, from the costliest steps) and the cap, in the experiment's record, before the job exists. See `experiment-design` §7.
5. **Check concurrency limits.** Many plans cap concurrent GPUs; past the cap, jobs queue. Fill parallel slots with different experiments rather than one experiment's whole grid.
6. **Dry-run on CPU** if the provider supports it, or run the first few steps on the cheapest card.

## 2. Launch so it survives you

- **Launch detached.** Check the flag in your installed CLI's `--help`. As of `hf` 2.5.0, `hf jobs run` and `hf jobs uv run` take `-d/--detach`; as of Modal 1.7.0, `modal run -d/--detach` keeps the app running if the local process dies. On a Brev box, run a background process. A job tied to the shell that started it can die when that shell times out, and some providers cancel the job when the client disconnects.
- **Name and label every job** with the experiment, arm, seed and commit, so a list of running jobs can be read without opening each.
- **Pin everything:** container image digest, package versions, base model revision, dataset revision, code commit.
- **Pass secrets as secrets**: the provider's secret store, or a flag that names the secret and reads its value from your environment. As of `hf` 2.5.0, `hf jobs run --secrets HF_TOKEN` does that, while `--secrets NAME=value` puts the value in your shell history; prefer the first. Never put a value in the command line, the image or the logs. Never print a token to check that it is set; test it with a call that only succeeds if it works.

## 3. Enforce the cap with a command that actually stops

A cap is only as good as the command that enforces it.

- **Test the stop command non-interactively before you rely on it.** Some stop commands ask for confirmation and, in a background watcher with no terminal, hang or do nothing. Modal 1.7.0's `modal app stop` takes `-y/--yes` to run without pausing for confirmation; check your installed version's `--help`. Run the exact command from a script, with no TTY, on a throwaway job.
- **Watch cost, not only time.** A watcher reads elapsed time and the provider's metered usage, projects the finish, and stops the job when the projection passes the cap.
- **Set the provider's own timeout** as a second stop, longer than the forecast but not unlimited (`--timeout` on `hf jobs run` as of `hf` 2.5.0; check your version's `--help`).
- Cap a grid that waits on something slow (a person, a review, a shared grader) at that thing's pace; a run waiting on it holds a paid card idle.

## 4. Outputs off the repository, with a manifest

- **Bulky outputs go to the provider's volume or a storage bucket**, not the git checkout: checkpoints, rollouts, logs, caches. On a long-lived machine put caches (Hugging Face, torch, Triton, uv, pip) under one shared cache root and each experiment under its own directory. Check free disk before a long run and during it.
- **Every checkpoint that is stored or moved carries a `MANIFEST.json`**: base model and revision, run, seed, step, role (for example `baseline`, `arm-b`), sha256 of each file, code commit, data revision, provider and GPU type. A result cites the checksum.
- **Check the round trip**: after copying a checkpoint, recompute its checksum at the destination.
- Keep the small record in the repository: forecast, actual, command, job ID, where the outputs are, manifest checksums.

## 5. Model-written code runs in a sandbox

If a reward or an evaluation executes code the model wrote, run it confined: no network, no credentials in the environment, resource limits, a fresh filesystem per reply. A provider's training container is not a sandbox. Confirm the confinement on the provider you use (some job platforms refuse the system calls a local sandbox such as bubblewrap needs); if it cannot be confined there, grade on a platform that can and send the replies across.

Test the sandbox with replies that try to escape it (read an environment variable, open a socket, write outside the work directory) before training against it.

## 6. After the run

- **Delete or stop what you started**: jobs, apps, instances, volumes you no longer need. Then check what is still billable on the provider's own billing or usage page: running instances, a deployed app's minimum or warm containers, volumes and storage. An app existing does not by itself mean a GPU is billing, and storage can keep billing after compute stops.
- **Write the actual cost next to the forecast**, from the provider's billing view, not from your own arithmetic, and say which.
- **If the actual was far from the forecast, say why** before the next launch: the next forecast uses what you learned.
- List what is still running, if anything, and who will stop it.

## Credits

Rewritten in our words from:

- **NVIDIA/skills, `nemo-rl-brev-etiquette`** (Apache-2.0): repository for code and small records, a separate volume for generated assets, one shared cache root, check disk before and during, clean only what you made.
- **Hugging Face, `hf-cli` skill** (huggingface/skills, Apache-2.0): the `hf jobs` command set.
- **Modal's vendor skill** (`modal skills install`, CLI 1.7.0): read the vendor's current docs rather than training memory; run the CLI without a TTY.
- **brevdev/brev-cli, `brev-cli` skill** (MIT): stop and delete what you created; search by price and stoppability.
- **basetenlabs/baseten-skills** (MIT): sandboxes as a separate product from training jobs; scoped keys and egress limits.
- **wshobson/agents, `llm-finetuning`** (MIT): a code reward that refuses to run without a sandbox.
