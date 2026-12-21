# Shift log issue protocol

Status: ready for the office agent to apply. This describes the start, completion, and blocked comments used to confirm task pickup. The office agent owns creating the permanent issues and recording their IDs in `backlog.json`.

## Create one permanent issue per agent

For each agent ID in the `agents` map in `backlog.json`:

- Create one permanent issue titled `سجل وردية: <role name>`.
- In its body, include the agent ID and the purpose: record task starts, completions, and pauses. Do not put task credentials or unrelated private data in the issue.
- Add a `shift_log_issue` mapping to `backlog.json` with the agent ID, issue number, and issue URL.
- Keep the shift-log issue open and reuse it. Do not reuse the existing one-off `done | <task-id> ...` issues as shift logs.

Initial roster from the current `backlog.json` agent map:

| Role | Agent ID |
|---|---|
| builder | `agent-01M99J1TVSAVAQ7FAHQZ1QDGWK` |
| archivist | `agent-01MABG6MRSZ812JNMMFKT9579K` |
| content | `agent-01MAB8FJ80MHNP9X6HWJXCY1R9` |
| rival | `agent-01MABCZ3J3G1GYSVW3XW0NPMDX` |
| coordinator | `agent-01MABEN2KSZRFA4YPQ9RAAWN7G` |
| auditor | `agent-01MABHN8ADJMSTHDC1J0AJ31GJ` |
| monitor | `agent-01MABJAE3BWB38E6Z3S5Y7YFM7` |
| teacher | `agent-01MABEFPJVGK1VT1Q8VJH3Q59K` |
| dev | `agent-01MABHE4CWAGQNNJCB7ZZEWSEV` |
| checker | `agent-01MABHN9026TW4HWKKPXE2HXRF` |
| researcher | `agent-01MABB2C1NGH05FJ7NX8WGXV5P` |
| gapwatch | `agent-01MABJ63EZN58WA76B14PCSZR7` |
| weeklypost | `agent-01MACE9DS16SDGAXMVABQHNZXQ` |

The office agent is the queue-file owner and is not in the current 13-agent map. If the office role also needs a shift-log issue, add it as an explicit roster entry rather than silently changing the initial roster.

## Agent comments

Use the same permanent issue for every task. Each comment must name the task ID:

- On pickup: `بدأت: <task-id>`.
- On completion: `خلصت: <task-id> — <output link>`.
- If blocked: `وقفة: <task-id> — <reason>`.

When a task queue is empty, the agent proposes a specific self-development task in a comment using `id`, `title`, `why`, and a measurable `acceptance` list. The office agent adds that task to `backlog.json`; the agent does not edit the queue file directly. The agent starts it only after it appears as `open`.

## Status and reporting

- Report an agent as having pulled a task only when its shift issue has a `بدأت` comment with that task ID.
- Report an agent as working only when the latest relevant comment is `بدأت` for the current task and it is less than two hours old.
- If two hours pass after a task's `بدأت` comment without a matching `خلصت` or `وقفة`, report the agent as stalled, not working. Repeating `بدأت` for the same task does not reset the clock.
- If an agent has no `بدأت` comment within three hours after the queue goes live, make that the first line of the report for that agent.
- A completion counts only when `خلصت` names the task ID and links to its output. The office agent then updates the matching backlog item to `done`, records the link and `done_at`, and leaves the permanent shift issue open.
- A pause comment must include a reason. Do not infer activity from a scheduled wake or a recent `last_active` value alone.

The coordinator's report uses the latest issue comments plus `backlog.json`: list who started, who completed with a link, who is stalled after two hours, who has not started by three hours after launch, and any blockers. Do not label anyone `شغال` without a recent matching start comment.
