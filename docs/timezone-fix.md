# Commit dates and time zones

## Problem

A problem solved at 12:06 AM IST on November 30, 2026 appeared on **November 29** on the GitHub contribution graph.

The extension sent commit dates in UTC (`2026-11-29T18:36:30Z`). GitHub places a commit on the graph using the date and time zone recorded in it, so any submission made between 12:00 AM and 5:30 AM IST landed on the previous day.

## Fix

Commit dates are now sent with the computer's local offset:

| | Commit date |
|---|---|
| Before | `2026-11-29T18:36:30Z` |
| After | `2026-11-30T00:06:30+05:30` |

Both describe the same moment. Only the second records the local day.

- `toLocalIso` in `extension/lib.js` formats the date.
- `extension/github.js` uses it for the commit author and committer.

## Scope

- Applies to commits created after the extension is reloaded.
- Existing commits are unchanged. They are not uploaded again, because the extension recognises their submission IDs.
- The offset comes from the computer running the extension at the time of upload. A submission made in another time zone is dated in the computer's zone.

## How to verify

1. Reload the extension in `edge://extensions`.
2. Submit a solution and wait for it to sync.
3. Open the new commit's URL with `.patch` added. The `Date:` line should end in `+0530`.

A submission made between 12:00 AM and 5:30 AM IST is the clearest test: it should appear on that day's square.
