# Model training

Five skills for agents that post-train language models and run the experiments around them. They are a vetted, rewritten compilation: we read the best existing skills and repositories for this work, kept what held up, rewrote it in our words, and credited every source in the skill that uses it. What we read, what we took and what we threw away is in [LEDGER.md](./LEDGER.md).

| Skill | Use it when | What it adds that a training tutorial does not |
|---|---|---|
| [experiment-design](./experiment-design/SKILL.md) | planning a run, an arm comparison or an ablation | search for null results first; the seed is the unit; size from the smallest effect worth knowing; forecast from the costliest steps; rehearsal is not a result; lock before launch |
| [post-training](./post-training/SKILL.md) | writing or reviewing an SFT, GRPO, DPO, LoRA or QLoRA run | evaluation first; profile difficulty on inference so GRPO groups are not flat; read the reward by hand; a missing grade is missing, not zero |
| [reward-hacking-watch](./reward-hacking-watch/SKILL.md) | any RL run with a programmatic grader | the forms of cheating; label the act, not the outcome; calibrate monitors per form; one channel the training never sees; what penalties, screening, inoculation and gradient routing are published to do |
| [cloud-gpu-jobs](./cloud-gpu-jobs/SKILL.md) | launching on Hugging Face Jobs, Modal, Baseten, Brev or similar | read the balance and forecast first; launch detached; a stop command tested with no terminal; checkpoint manifests; sandbox model-written code; delete what you started |
| [result-audit](./result-audit/SKILL.md) | after results, before anyone claims them | every number traced to a file; evaluation validity; scope in counts; null first; receipts for framework behaviour; a reviewer who did not run it |

Used in order: design the experiment, write the training run, launch it, watch it for cheating, then audit the result.

## Install

Each skill is one `SKILL.md`. Copy the folder into your agent's skills directory (for Claude Code, `~/.claude/skills/<name>/`), or paste the raw file into the agent's rules.

These skills deliberately carry no vendor command reference. For the commands, install the vendor's own skill in the project where you need it, after reading it: Hugging Face's `hf-cli` and `trl-training` (github.com/huggingface/skills), Modal's (`modal skills install`, read in a scratch directory first), Baseten's (github.com/basetenlabs/baseten-skills), Brev's (github.com/brevdev/brev-cli). Vendor skills change with every release, and a copy goes stale.

## Project overlays

The skills are general on purpose. A project that has its own rules (which provider pays, a data gate, its measured numbers, its frozen graders) keeps them in a private overlay, one file per skill, that the agent reads after the public skill. The public skill never names a project's findings.

## Related skills in this repository

- [scientific-method](../scientific-method/SKILL.md) for grading someone else's argument or a surprising result.
- `hypothesis-engine` (where installed) for writing hypotheses as data with the verdict computed from result files.

## Credits

See each skill's Credits section, and [CREDITS.md](./CREDITS.md) for the full list with licences.
