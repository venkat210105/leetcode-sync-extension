# LeetCode Git Sync

A Chrome and Edge extension that commits your accepted LeetCode solutions, old and new, to a GitHub repository.

## Setup

1. Create a GitHub repository for your solutions.
2. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new). Limit it to that one repository and give it **Contents: Read and write**.
3. Open `edge://extensions` or `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the `extension` folder.
4. Log in to [leetcode.com](https://leetcode.com) in the same browser.
5. Open the extension, enter the repository and token, press **Save**, then press **Sync all**.

## How it works

- Every accepted submission becomes its own commit, dated when you submitted it. Solving a problem on two days gives a commit on each day, even if the code is the same.
- Each problem has one file per file type, such as `0001-two-sum/solution.py`. It holds the newest version; earlier versions are in the commit history.
- **Sync all** walks your whole submission history and commits oldest first. A long history can take hours because of rate limits. If it stops, press it again; uploaded submissions are skipped.
- New submissions sync a few seconds after you submit. A check every 15 minutes also picks up submissions made elsewhere, while the browser is running.

## Contribution graph

Commits are authored with your GitHub no-reply address. For them to appear on your graph, they must be on the default branch of a repository that is not a fork. To show private repository activity to others, enable private contributions in your profile settings.

GitHub may assign a commit to a day by your local time or by UTC. To be right either way, each commit is dated within the part of your local day that has the same date in UTC. A submission made when the two dates differ (for example between 00:00 and 05:30 in India) is moved to the nearest time that has the same date in both, so its commit time can differ from the real one by a few hours. All other submissions keep their real time.

## Limitations

- Only leetcode.com is supported, not leetcode.cn.
- It uses LeetCode's unofficial endpoints, which can change without notice.
- Use a repository that only this tool writes solutions to. It recognises its own commits, not those of other sync tools.
- The token is stored unencrypted in the extension's local storage.
