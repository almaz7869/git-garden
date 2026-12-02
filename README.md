# Git Garden

Git Garden is an interactive, browser-based playground for learning the Git workflow. Edit a sample file, save a working change, stage it, make a commit, create and switch branches, then merge a branch back into the current one. The commit garden shows the history as it grows and the command card displays the corresponding Git command.

## Live demo

Open the [Git Garden live demo](https://almaz7869.github.io/git-garden/).

## Run it locally

No build step or dependencies are needed. Download or clone this repository, then open `index.html` in a browser. For a local web server, run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Features

- Edit sample files and save working-tree changes
- Stage and unstage individual files
- Commit staged snapshots with your own message
- Create and switch branches
- Fast-forward or create merge commits, with a simple conflicting-file warning
- See the commit history grow and copy the matching Git command
- Reset the sandbox at any time

## Learning note

The browser playground simulates common Git concepts. It does not run the Git executable or alter a real repository. Use the displayed commands as a guide, then try them in a practice repository of your own.

## Publish on GitHub Pages

The included Pages workflow deploys the static site from the `main` branch. Choose **Settings → Pages → GitHub Actions** once for a new repository. Pushes to `main` publish automatically.
