# Vetting ledger: skills and repositories for model training

Every source we considered for the `model-training` set, read on 3 December 2026. Stars and last push are from the GitHub API that day. Each source got one of three verdicts:

- **COPY**: fork it whole. Needs an argument, because it brings someone else's assumptions in beside ours. Nothing earned this.
- **SCUTTLE**: take the parts that fit, rewrite them in our words, credit the source in the skill that uses them. The default.
- **TRASH**: keep the lesson, drop the thing, and say why.

**Security** asks three questions: does anything fetch and run code, does it handle credentials, and can it launch paid work without a forecast. **Overlap** names skills we already have that cover the same ground.

How the list was built: GitHub search sorted by stars; the three largest awesome lists of agent skills; Firecrawl web search (six queries); Modal's `modal skills install` run in a scratch directory; then two second opinions, ChatGPT and a NotebookLM notebook of 46 integrity sources. Every repository either of them named was opened through the GitHub API, and every paper they cited was opened at its arXiv abstract before it was used. NotebookLM's answers that rested on its own Deep Research synthesis, or that cited a paper whose abstract does not say what was claimed, were dropped.

## Skill packets

| Source | Stars | Licence | Last push | Security | Overlap | Quality | Verdict |
|---|--:|---|---|---|---|---|---|
| huggingface/skills: `trl-training`, `hf-cli`, `huggingface-trackio`, `huggingface-papers` | 11,470 | Apache-2.0 | 2026-12-02 | One reference installs the `hf` CLI with `curl … \| bash`. Jobs commands can launch paid hardware; the skill sets no forecast or cap | none | `trl-training` is short, current and correct; `hf-cli` is generated from the installed CLI, so it stays true | **SCUTTLE** into `post-training` and `cloud-gpu-jobs`. Point agents at the vendor's own `hf-cli` rather than copying it |
| wshobson/agents, plugin `llm-finetuning` (10 skills, 3 agents, 2 commands) | 43,191 | MIT | 2026-12-02 | Good: its code-execution reward refuses to run without a sandbox and scrubs the environment | none | The best training craft found: evaluation before any fine-tune, read 50–100 rewards by hand, nonzero base success before GRPO, variants chosen by symptom | **SCUTTLE**, the largest share. Not COPY: it is a whole workflow with its own router, agents and hardware notes, and ten descriptions would cost context in every session |
| NVIDIA/skills: `nemo-gym-reward-profiling`, `nemo-rl-auto-research`, `nemo-rl-brev-etiquette` | 4,323 | Apache-2.0 (docs CC-BY-4.0) | 2026-12-03 | `brev-etiquette` sources a `.env` into the shell (never prints it). Auto-research launches GPU jobs, but asks the user to confirm a plan first | none | Strong. The repeated-rollout profiling and its *p*ⁿ + (1 − *p*)ⁿ table are exactly the flat-group problem; auto-research keeps every branch and calls an underpowered smoke run plumbing | **SCUTTLE** into `post-training`, `experiment-design`, `cloud-gpu-jobs`. Tied to the NeMo stack, so not copied |
| K-Dense-AI/scientific-agent-skills: `statistical-power`, `experimental-design`, `statistical-analysis`, `peer-review` | 59,453 | MIT | 2026-11-30 | Pinned `pip` installs; scripts run locally with no credentials | `hypothesis-generation` overlaps our `hypothesis-engine` and `scientific-method` | High. Smallest effect of interest, no post-hoc power, simulation power, design effect for clustering | **SCUTTLE** the statistics into `experiment-design`; needed translating to "the seed is the unit". **TRASH** `hypothesis-generation` (we have it) |
| K-Dense-AI, `modal` | (same) | Apache-2.0 | (same) | none found | Modal's own vendor skill | Third-party copy of vendor docs, pinned to modal 1.6.0 | **TRASH**: the vendor's own skill is current and managed |
| wanshuiyin/Auto-claude-code-research-in-sleep (ARIS): `experiment-audit`, `result-to-claim`, `ablation-planner`, `training-check`, `integrity-forensics` | 20,374 | MIT | 2026-12-02 | `integrity-forensics` clones and runs another repository at launch. `training-check` reads W&B and SSHes to servers. Reviewer pinned to a model our house rules avoid | `harden`, `scientific-method` partly | The ideas are excellent: the four ways agents fake results, every number traced to a file before any model is asked, do not loop a verdict. The plumbing assumes MCP servers we do not run | **SCUTTLE** the ideas into `result-audit` and `experiment-design`; **TRASH** the plumbing and `integrity-forensics` (fetch-and-run) |
| UKGovernmentBEIS/inspect_evals, `.claude/skills`: `eval-validity-review`, `check-trajectories-workflow`, `verify-scoring-change` | 769 | MIT | 2026-12-02 | Good pattern: reads only named keys from `.env`, never the file | none | High. Each sample can be both passed and failed; grader failures are instrument failures; the receipts rule for framework behaviour | **SCUTTLE** into `result-audit` and `reward-hacking-watch`. Found by the ChatGPT second opinion |
| Orchestra-Research/AI-Research-SKILLs: `grpo-rl-training`, `trl-fine-tuning`, `peft`, `unsloth`, `modal`, `lm-evaluation-harness`, `0-autoresearch` | 14,996 | MIT | 2026-10-11 (main last committed 2026-06-15) | Examples default to reporting to W&B | covered better by wshobson and Hugging Face | Tutorial level. Its GRPO skill teaches partial-credit format rewards with no word on reward hacking; some advice is stale | **SCUTTLE** one line (watch reward spread, not loss). Rest **TRASH**: better sources cover it |
| davila7/claude-code-templates | 34,761 | MIT | 2026-12-03 | Installs through its own CLI | mirror of Orchestra | Duplicate | **TRASH**: a mirror, not a source |
| Modal vendor skill (`modal skills install`, CLI 1.7.0) | n/a | none stated | installed 2026-12-03 | No scripts. Downloads 2.3 MB of docs into `references/`. Writes into the project's `.agents/` | K-Dense `modal`, Orchestra `modal` | Good: a short pointer to live docs, version-checked against the CLI | **TRASH as a copy** (vendor-managed, no licence stated). Install it per project, after reading it in a scratch directory. Its lesson (run the CLI without a TTY; check versions) is in `cloud-gpu-jobs` |
| basetenlabs/baseten-skills, `baseten` | 19 | MIT | 2026-11-17 | Installer writes globally with `npx` and adds MCP servers with OAuth or an API key | none | Thorough vendor reference (sandboxes, training, Loops) | **TRASH as a copy**; read its `references/sandboxes.md` when grading on Baseten |
| brevdev/brev-cli, `.agents/skills/brev-cli` | 286 | MIT | 2026-12-03 | Installer is `curl … \| bash` and reads a GitHub token from `gh auth token` | none | Clear; covers stop and delete | **SCUTTLE** the stop-and-delete discipline into `cloud-gpu-jobs`; **TRASH** the installer |
| anthropics/skills | 203,996 | per skill (skill-creator Apache-2.0) | 2026-12-01 | none relevant | — | No ML skills | **TRASH** for this domain; `skill-creator` used only as a format reference |
| mlflow/skills | 93 | Apache-2.0 | 2026-12-03 | Talks to an MLflow server | — | Vendor skills for MLflow tracking | **TRASH** (poor fit: we do not run MLflow). Found by ChatGPT |
| PrimeIntellect-ai/prime-agent, `skills/prime-intellect` | 23,008 | "Other" (not a standard licence) | 2026-12-03 | Vendor CLI for hosted training, sandboxes and compute | — | Vendor reference for a provider we do not use | **TRASH** (fit; licence unclear). Found by ChatGPT |
| TerminalSkills/skills (an `unsloth` skill among many) | 224 | Apache-2.0 | 2026-11-08 | not opened | — | not read | **Not vetted**: seen in search only |

## Code and papers the skills learn from

| Source | Stars | Licence | Last push | What it gives | Verdict |
|---|--:|---|---|---|---|
| jnward/GRAFT (arXiv 2610.17062) | 23 | MIT | 2026-11-04 | Gradient routing into a deletable FORGET adapter; a GRPO trainer with penalty, filter, inoculation, steering and GRAFT arms; Modal launcher | **SCUTTLE** the method and credit it in `reward-hacking-watch`. Not run |
| ariahw/rl-rewardhacking and rl-rewardhacking-ext (arXiv 2611.09828) | 13 | **none** | 2026-06-04 | Penalty, screening and monitor arms on reward-hackable environments | **TRASH as code**: no licence, so read and copy nothing. The paper's lessons are credited |
| safety-research/impossiblebench (arXiv 2510.20270) | 85 | MIT | 2026-10-13 | Impossible tasks: any pass is a cheat | **SCUTTLE** the idea |
| UKGovernmentBEIS/reward-hacking-misalignment | 38 | MIT | 2026-10-05 | Open reproduction of emergent misalignment from reward hacking: hackable coding environments, GRPO configs on TRL, a no-hack baseline. No training code; its evaluations need a paid judge API | **SCUTTLE** as a named reference environment. Found by ChatGPT |
| UKGovernmentBEIS/inspect_ai | 3,408 | MIT | 2026-12-03 | Evaluation framework with sandboxes and logs | Reference only |
| PrimeIntellect-ai/verifiers | 4,828 | MIT | 2026-12-03 | RL environment and reward design | Reference only |
| verl-project/verl, axolotl-ai-cloud/axolotl | 24,447 / 12,765 | Apache-2.0 | 2026-12-03 | Other trainers to check TRL assumptions against | Reference only |
| karpathy/autoresearch | 101,005 | **none** | 2026-03-26 | Fixed time budget, one metric, keep or discard | **TRASH as text** (no licence); the ideas were already in our own method notes |
| Papers, each opened at its arXiv abstract on 3 Dec | — | — | — | 2503.11926 (Baker), 2510.05024 (inoculation prompting), 2511.18397 (MacDiarmid), 2603.07084 (Countdown-Code), 2604.23488 (prompted vs RL-time hacks), 2605.15257 (monitor awareness), 2608.00583 (A False Average), 2609.28614 (research agents hack their oversight), 2209.13085 (Skalse), 2210.10760 (Gao), 2509.04259 (RL's Razor), 2606.11217 (preregistration for agent experiments) | Credited where used |

## Indexes used to find candidates

ComposioHQ/awesome-claude-skills (80,931, no licence), VoltAgent/awesome-agent-skills (37,756, MIT), travisvn/awesome-claude-skills (16,004, no licence), LLMSecurity/awesome-agent-skills-security (301, no licence). Lists, not sources; nothing taken from them.

## Second-opinion claims we did not use

- NotebookLM credited "mask missing rewards with validity masks" to QwenGyre (arXiv 2609.33848). Its abstract is about elastic GPU scheduling and says nothing of it. Dropped, as in an earlier cycle.
- NotebookLM credited impossible "canary" tasks to the Confessions paper (arXiv 2512.08093). Its abstract does not support that. The idea is credited to ImpossibleBench instead.
- NotebookLM said GRAFT's paper shows screening pushes the policy across the monitor's boundary. Not checked at source, so the screening row cites arXiv 2611.09828 only.
- ChatGPT suggested COPY for Hugging Face's and NVIDIA's skills to keep vendor text verbatim. Kept at SCUTTLE: their command references are better installed from the vendor and kept current there than frozen in a copy.
