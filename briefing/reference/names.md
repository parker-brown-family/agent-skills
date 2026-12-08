# Names

A brief's labels are shorthand the writer built while doing the work: *seed 7*, *arm K*, *C12*, *run-b7*, *an update*. They are accurate and short, and a reader switching in from another pane cannot read them. Parker, 2026-12-08, on a training-run brief:

> *"C12 means literally nothing to a person. It's useful shorthand, but it cannot be how these reports are generated … What's an update? Is that a turn? … It's the classic agent using its own shorthand and calling things accurately. But a human doesn't know how to read the information labeled in that way, because a human doesn't naturally have the earmark and connection points of what the thing points to."*

And what to do about it:

> *"If a name is used, we need to give it a subtly visually different emphasis that alludes to it having a tooltip so that we can see the description of that name, i.e. where that name points to … a wiki with only one level of depth."*

So every label a brief uses is declared once, with what it points to, and every mention of it on the page is drawn with a dotted underline in the theme's accent. Hovering or focusing the mention opens the house hover card (data-figures' glass `.tip`) with the name, its kind, and one or two sentences saying what it is. The card does not link onward: one level deep, no web to get lost in.

The card is a reminder, not a licence. An internal label is never a name for a person: the prose gives the reader a stand-in they can hold, with the label in parentheses after it, never instead ("the run whose score fell after the change (seed 7)"), and says what one unit means the first time it appears. The card is for the reader who meets *seed 7* again three sections later and has lost the thread.

## Declare the names

Put one JSON island anywhere in the source, usually just before `<!--/brief-content-->`:

```html
<script type="application/json" id="brief-names">
[
 {"name": "seed 7", "kind": "run",
  "is": "The training run started from random seed 7: the one whose score fell after the cache change.",
  "also": ["run-b7"]},
 {"name": "update", "kind": "unit",
  "is": "One training step: a batch of the model's replies is graded and its weights move once."},
 {"name": "arm K", "kind": "arm",
  "is": "The arm that kept the old cache settings, which every other arm is read against."}
]
</script>
```

| Field | Holds |
|---|---|
| `name` | The label as the prose writes it. Matching ignores case and runs of spaces, and a name ending in a letter also matches its plural (`update` marks *34 updates*). |
| `is` | What the name points to, in one or two sentences a cold reader understands, with its own objects named. Required: `check` refuses an entry without it. |
| `kind` | Optional pill on the card: *model*, *seed*, *arm*, *stage*, *unit*, *run*, *person*, *tool*. Leave it out rather than guess. |
| `also` | Optional other spellings of the same thing: a run id, a filename stem, an abbreviation. Each is marked and opens the same card. |

Write `is` from what the reader needs to hold the sentence, not from the code: *what it is*, and *which one* when there are several of its kind (which seed, which state of it, before or after the change). If a thing has states the brief compares, give each state its own name and entry (*seed 7, before* and *seed 7, after*), because the reader's question is which one is meant.

## What gets marked

Every mention in the page's prose, including headings, tables, the opening and the Last time sheet. Not marked: text inside SVG drawings (a figure's marks have their own hover cards), `code`, `pre`, links, buttons, the notes bar and dialogs. Put `data-no-names` on any element whose words should be left alone. The first mention of each name in each section takes keyboard focus, so Tab reaches every card without a stop at every mention.

The build adds the marks only when the island is present. It inlines data-figures' hover-card engine and stylesheet unless the page already pasted them, so a page never has two cards.

## What `check` reports

| Key | Meaning |
|---|---|
| `names` | How many names the brief declares. `0` means none were declared, not that none were needed. |
| `names_unused` | Declared names that no prose mentions. Cut them or use them. |
| `names_undefined` | Label-shaped words in the prose with no card, with their counts: letter-and-number codes (*C12*, *S0*, *H100*), a counted thing with a letter or number (*seed 7*, *arm K*, *block K*), and hyphenated codes with a digit (*run-b7*). |

`names_undefined` is a heuristic, so it is reported and not refused, like `long_sections`. Clear it before handing over: declare each label, rewrite it as words, or mark a deliberate literal `data-no-names`. Words it cannot see are still yours to declare: *canary*, *holdout*, any house term the reader may not hold.

## Markdown

A Markdown brief has no hover card. Introduce each name in the clause that first uses it, and end the brief with a short **Names** table, one row per label, in the same words an `is` would carry.
