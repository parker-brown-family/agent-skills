---
name: plasmapheresis
description: "Rewrite a project in Blood to find out what is wrong with the original, then fix the original. The Blood copy is a test and is never shipped: it has to match the original answer for answer, every disagreement is chased to its cause, every place the copy is faster is explained, and what was learned goes back into the project's own language. Use when someone says 'plasmapheresis', 'run plasmapheresis on this', 'rewrite this in Blood', 'port it to Blood and compare', 'what would a rewrite find', 'find the bugs by rewriting it', or '/plasmapheresis'."
license: MIT
---

# Plasmapheresis

In medicine, plasmapheresis takes blood out of a patient, spins it to separate the plasma, and puts the blood back. Here the patient is a project. You rewrite it in [Blood](https://blood-lang.org), compare the two, keep what the comparison teaches, and put that into the original.

**The Blood copy is not shipped.** Its whole job is to disagree with the original. The project keeps its language, and gets better.

You finish with three things: a list of mistakes in the original, each proven; a list of speed-ups worth copying, each measured; and the fixes the owner wants, made in the original.

## Before you start

- **Agree the piece.** The whole project, if it is small. Otherwise the part with the most logic and the clearest inputs and outputs: a parser, a calculator, a set of rules, a command-line tool. Leave out screens, glue code and anything that mostly calls other services.
- **Record the exact commit** of the original. Everything is compared with that commit.
- **Work somewhere else.** Put the copy in its own folder or branch. Do not edit the original until step 6.
- **Keep secrets and real customer data out.** Use made-up or public inputs.
- **Set up Blood** from [its repository](https://github.com/anomalyco/blood), and read the skill it ships for agents. Its installer is a script piped into a shell, so read it first and ask the owner before running it. Blood is very young and changes often, so write down the version, and trust `blood guide` and the compiler over your memory.

## 1. Write down what the original does

Before writing any Blood, run the original and save its answers.

- Collect real inputs: its test fixtures, its examples, its documented cases. Add the awkward ones: empty, huge, damaged, other languages, dates at the edges of years.
- Save every output exactly, errors and exit codes included.
- Hold the clock, the time zone, random numbers and the network still, or the two programs will differ for no reason.
- Note what the documentation promises. You will need it when the two disagree.

## 2. Draw the blood: write the copy

Rewrite the piece in Blood, one module at a time, and run that module's comparison before starting the next.

- **Write from the behaviour, not line by line.** A copy translated line by line copies the mistakes too.
- Reuse nothing from the original at run time. A shared library hides a shared mistake.
- When something in the original looks odd, write the sensible version, and note it. The comparison will show whether it matters.
- Use what Blood gives you: functions that declare whether they touch the disk, clock or network, and tests that generate their own inputs.

## 3. Spin it: compare the two

Build one command that feeds the same input to both programs and compares the answers byte for byte.

1. Run every saved input.
2. Generate thousands more, random and damaged, and run those.
3. **Check the comparison itself.** Plant a small mistake in the Blood copy and make sure the command catches it. If it does not, make the inputs harder until it does. Then take the mistake out.

Never loosen the comparison to make a difference go away. If a difference is truly harmless, such as the wording of an error, list it with the reason.

## 4. Read every disagreement

For each one, shrink the input to the smallest that still shows it, and find the cause in the code. Then decide who is right **from something other than the two programs**: the documentation, a published standard, the source data, or working it out by hand.

| Verdict | What to do |
|---|---|
| The original is wrong | Keep it. This is the plasma |
| The copy is wrong | Fix the copy and run everything again |
| Both are wrong | Keep it, and correct the copy |
| Nobody ever decided | Ask the owner what it should do |
| Blood itself is at fault | Work around it, and consider reporting it to Blood |

## 5. Time them

Only after the answers match. Build both for release, use the same machine and the same inputs, take turns between the two, and report the middle time of many runs. Time what the owner waits for: starting up, a typical job, a large job.

Where Blood is faster, find out **why**. The language is rarely the whole reason. Often the copy made a choice the original could make too: preparing something at build time, reading less, copying less, a better data structure. That choice is what you are looking for. Where Blood is slower, say so.

## 6. Put it back: fix the original

Show the owner the report first, and make the fixes they want. Work in the original's own language:

- **Mistakes:** one at a time. Add a test that fails, make the fix, watch the test pass.
- **Speed-ups:** one at a time. Measure the original before and after. If it is not faster there, take the change out.
- Run the original's full test suite, then the comparison again. Every disagreement left should be one you can explain.

Then leave the Blood copy out of the product. Keep it on a branch if the owner wants to repeat this later; otherwise delete it when they say so.

## The report

One page, in this order:

1. **What was wrong in the original.** For each: the smallest input that shows it, what it answered, what it should answer, how you know, and whether it is fixed.
2. **What could be faster.** For each: both times, the reason, and what happened when the original tried it.
3. **How hard you looked.** Inputs compared, how they were made, the planted mistake you caught, and what you did not cover.
4. **Versions.** The original's commit, Blood's version, the machine.

Finding nothing is a real result. Say how much was compared and stop there; do not pad the list. A second copy in any language can find mistakes like these, so do not credit Blood with more than the comparison showed.
