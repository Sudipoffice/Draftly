# AI-Assisted Development Workflow

Draftly was built as a time-boxed take-home assignment with AI tools used as
assistants, not as autonomous owners of the result. Every change was reviewed by
the developer, and verification was run against the actual application.

## Tools used

| Tool | Role |
| --- | --- |
| `opencode` coding agent | Code inspection, implementation assistance, and command execution inside the project |
| Ollama `qwen2.5-coder:3b` | Local model backing the opencode coding agent |
| ChatGPT | Planning, staged prompts, technical explanations, and review |

The local environment recorded in the stage log used `opencode` with Ollama
0.32.13 and `qwen2.5-coder:3b`. No other coding assistants (Copilot, Continue,
Codeium, or Tabnine) were detected or used.

## How the work was staged

Work was split into sequential stages rather than generated as one large
change:

1. Environment inspection and project setup.
2. Foundation: models, session handling, dashboard, and editor shell.
3. Product features: sharing and roles, document deletion, TXT/Markdown import.
4. Automated testing and quality fixes.
5. UI/UX polish and accessibility.
6. Editor corrections and autosave/title fixes.
7. Final visual, accessibility, and deployment QA.
8. Submission documentation and deployment preparation.

Each stage produced or updated the project stage log with what changed, why, and
what was verified. Prompt text is not reproduced here; the stages above describe
the work that was actually requested and reviewed.

## Division of responsibility

### AI assistance

- Inspected files and summarized implementation details.
- Proposed implementation approaches and trade-offs.
- Drafted or edited code, tests, documentation, and configuration under
  developer direction.
- Helped diagnose failures found during testing and browser checks.
- Ran commands when asked, including tests, builds, lint, type checking, and
  local browser automation.

### Human responsibility

- Chose the product scope, architecture, and staged plan.
- Decided which suggested changes to accept, revise, or reject.
- Reviewed generated code for correctness, permissions, and unintended behavior.
- Ran and interpreted tests, builds, lint, and type checking.
- Performed manual browser checks and API checks against the running app.
- Created and cleaned up test data.
- Made the final call on trade-offs and known limitations.

AI output was not accepted as evidence by itself. Claims in the stage log and
submission documents are based on executed commands or observed application
behavior. For example, permission behavior, import conversion, autosave/title
interactions, mobile layouts, dialog focus handling, and security headers were
checked directly rather than assumed from generated code.

## Safeguards and practices

- Secrets were kept in `.env.local`, which is gitignored; values were not printed
  or shared with the AI tools.
- `.env.example` contains placeholders only.
- Authorization is enforced server-side and re-resolved from the database; the
  client is never trusted to supply its role.
- Changes were validated with TypeScript, ESLint, Vitest, a production build,
  and targeted browser/API checks.
- Test documents created during manual QA were deleted.
- Known limitations and demo-only authentication are documented rather than
  hidden.

## Limitations of this workflow

- The local coding model can make incorrect assumptions or produce incomplete
  changes; human review and test execution were required to catch these.
- Automated coverage is unit-level. Browser verification was scripted through
  Chrome DevTools during QA but is not a committed end-to-end test suite.
- Documentation reflects the implemented application at the time of writing. It
  does not claim deployment or a walkthrough video, which remain pending.
