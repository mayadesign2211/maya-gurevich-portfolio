---
name: publish-site
description: Connect this portfolio project to GitHub and keep it there. Installs GitHub CLI, signs in through the browser, creates a private repo, pushes main, and makes every commit on main reach GitHub so Vercel redeploys. Works in Claude Code (/publish-site) and in Codex ($publish-site). Use when the student asks to publish the site, upload it to GitHub, or connect to GitHub.
---

# publish-site

You are helping a design student, not a developer, put their portfolio site on GitHub. Speak to them in Hebrew, short and plain. Before each step, say in one line what you are about to do and why. Run the commands yourself. The student only acts in the browser.

This skill runs in Claude Code or in Codex (the Work tab of the ChatGPT desktop app, with the site folder open as a project). In Codex, commands that need the internet (installing GitHub CLI, signing in, pushing) wait for the student's approval in the default "Ask for approval" mode: before the first one, tell the student in Hebrew that the app will ask, and that they should approve.

**Never** ask for, type or store a password, a token or an API key. Do not put any token in `.env`, in the remote URL or in any file. Sign-in happens only through the browser, with GitHub CLI.

## 1. Check the project
- Confirm you are in the site's folder. A static site has `index.html` at the root. A framework site has `package.json`. If neither, ask which folder holds the site and stop.
- `git --version`. If Git is missing: on macOS run `xcode-select --install` and ask the student to approve the dialog. On Windows run `winget install --id Git.Git -e --source winget`. Then continue.

## 2. Make the project ready
- If there is no `.git`, run `git init`.
- Make sure the branch is `main`: `git branch -M main`. All work stays on `main`. Do not create other branches.
- Make sure `.gitignore` has at least: `.env`, `.env*.local`, `node_modules/`, `.DS_Store`, `.vercel`. Add missing lines and keep the existing ones.
- If `git config user.name` or `git config user.email` is empty, ask the student for the name and email they used for GitHub, then set them with `git config --global`.
- Run `git status`. If there are changes, commit them with a clear English message, such as `Prepare portfolio for publishing`.

## 3. Install GitHub CLI
- Run `gh --version`. If it works, skip to step 4.
- macOS with Homebrew (`brew --version` works): `brew install gh`.
- macOS without Homebrew: download the latest `gh_*_macOS_arm64.zip` (Apple silicon, `uname -m` is `arm64`) or `gh_*_macOS_amd64.zip` (Intel) from https://github.com/cli/cli/releases/latest. Unzip it, copy `bin/gh` to `~/.local/bin/`, and make sure `~/.local/bin` is on the PATH in `~/.zshrc`. Do not use the `.pkg`, which is unsigned.
- Windows: `winget install --id GitHub.cli --source winget`, then open a new shell.

## 4. Sign in through the browser
- Run `gh auth status`. If it shows a logged-in account, skip to `gh auth setup-git` below.
- Otherwise tell the student: "The browser will open. The code is already copied. Paste it and click Authorize." Then run this **in the background**, because it waits for the browser:
  `gh auth login --hostname github.com --git-protocol https --web --clipboard`
- Wait, then check `gh auth status` until it shows the account. If the browser did not open, read the one-time code and the address `https://github.com/login/device` from the command's output and give both to the student.
- Run `gh auth setup-git`, so Git pushes through GitHub CLI and never asks for a password.

## 5. Create the repo and push
- If `git remote get-url origin` already works, run `git push -u origin main` and go to step 6.
- Otherwise suggest a short name in lowercase with dashes, based on the folder name (for example `portfolio` or `dana-sapir-portfolio`). Ask the student to confirm, then run:
  `gh repo create <name> --private --source=. --remote=origin --push`
- The repo is **private**. Vercel can deploy from a private repo. Do not make it public unless the student asks, and if they do, first check the history for secrets.

## 6. Push automatically after every commit on main
Write `.git/hooks/post-commit` with exactly this content and make it executable (`chmod +x`):

```sh
#!/bin/sh
# Push every commit on main to GitHub, so Vercel redeploys. Added by /publish-site.
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || exit 0
git push --quiet origin main >/dev/null 2>&1 &
```

If a `post-commit` hook already exists, add these lines to it instead of replacing it.

Then add these lines to the project's agent instructions, keeping what is already there: `CLAUDE.md` when you are Claude Code, `AGENTS.md` when you are Codex. If you are not sure, write the same lines to both files.

```
## Git
- Work only on main. Do not create branches.
- After every completed change, commit right away with a clear English message, without waiting to be asked. A hook pushes it to GitHub automatically, and Vercel publishes it.
- If a change is only an experiment the student wants to check first, ask before committing.
```

When you are Codex, add one more line to `AGENTS.md`, because the sandbox can stop the hook from reaching the internet:

```
- After each commit, run `git push origin main` yourself and confirm it went through. It needs internet access, so ask for approval if needed.
```

Commit the instructions file. This first commit tests the push. Wait a few seconds, then run `git status -sb`. It should show `main...origin/main` with nothing ahead. If it says `ahead`, run `git push origin main` once and check again.

## 7. Report and hand over to Vercel
Tell the student, in Hebrew:
- the repo address (`gh repo view --json url -q .url`),
- that every commit on main now goes to GitHub by itself,
- the next step, in the browser: vercel.com/signup, then Hobby, then Continue with GitHub, then Add New, Project, then Import next to this repo, then Deploy. If the repo is not in the list: Adjust GitHub App Permissions and allow this repo.

If the project is already connected to Vercel, say that the next commit will publish by itself.

## When something fails
- `gh: command not found` after installing: open a new shell or check the PATH, then retry.
- `gh auth login` timed out: run it again in the background and remind the student to paste the code.
- `git push` asks for a password or fails with 403: run `gh auth setup-git` and push again.
- `remote origin already exists` from `gh repo create`: use the existing remote and push.
- Push rejected because the remote has commits: run `git pull --rebase origin main`, then push. Never force-push.

> [!ai-summary]- Created by Claude; Updated by Claude
