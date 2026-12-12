# Definition of Done (DoD)

A backlog item is **Done** (and earns its value under the 0/100 rule) only when:
1. The code is merged into `main` through a pull request linked to its GitHub Issue.
2. At least one teammate reviewed and approved the pull request.
3. CI is green: `npm test` passes on the pull request.
4. New logic has at least one unit test; total server tests all pass.
5. The acceptance criteria in the WBS dictionary are checked and ticked in the issue.
6. No secrets are committed (`.env` stays local; only `.env.example` is in Git).
7. Any shortcut taken is logged as an issue with the `tech-debt` label.
