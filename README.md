# Document Review Platform

## What it is

A small web app where employees sign in and submit details about a document: its title, category, reference number and notes. The app reviews each submission automatically and gives it a status.

## Purpose

To save reviewers time. Instead of someone checking every submission by hand, the app decides straight away whether a document is **Approved**, needs **Manual Review**, is **Pending Review**, or is **Incomplete**, and each employee can always see what happened to their own submissions.

## Getting started

**You need:** Docker, Make, and a free [Supabase](https://supabase.com) account (in its Authentication settings, turn off "Confirm email").

```bash
make run
```

The first time, it creates two settings files and asks you to paste in your Supabase project details. Run it again and the app opens at http://localhost:3000.

## What makes it reliable

- **Automatic decisions:** every submission gets its status the moment it's sent. A document with no reference number is always marked Incomplete, whatever its category.
- **Private by design:** employees can only ever see their own submissions. This is enforced twice, by the app and by the database itself, and tests prove one employee can't reach another's records even by tampering with links or requests.
- **No duplicates:** if the internet drops and someone presses Submit again, only one record is saved. Tests prove this holds even when ten identical requests arrive at the same moment.
- **Safe edits:** if someone changes the form after a failed attempt, the app notices instead of silently mixing the two versions.
- **One command:** `make run` sets up the database and starts everything; `make test` runs the automated checks behind every point above.

## AI tools

Built with help from Claude Code and Google Antigravity. I reviewed every change myself and verified it with the automated test suite (`make test`) and manual checks in the browser.
