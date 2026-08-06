# LaTeX Follow

<p align="center">
  <img src="icon.png" width="96" height="96" alt="LaTeX Follow icon" />
</p>

[![Open VSX](https://img.shields.io/open-vsx/v/xccElephant/latex-follow)](https://open-vsx.org/extension/xccElephant/latex-follow)

Toggleable "follow PDF" for [LaTeX Workshop](https://github.com/James-Yu/LaTeX-Workshop):
while active, the PDF preview follows the line your cursor is on, by
automatically triggering LaTeX Workshop's forward SyncTeX search.

Inspired by [vimtex-follow](https://github.com/itsfernn/vimtex-follow) for
Neovim/VimTeX.

Install from [Open VSX](https://open-vsx.org/extension/xccElephant/latex-follow)
(used by Cursor and other VS Code-compatible editors), or search for
"LaTeX Follow" in the Extensions panel.

## How it works

- Listens for cursor movement in `.tex` documents.
- After a short debounce (and only if the line actually changed and is not
  blank), it calls LaTeX Workshop's built-in `latex-workshop.synctex` command,
  which scrolls/highlights the corresponding position in the internal PDF
  preview panel.
- Follow mode is tracked per `.tex` document, and a status bar item shows the
  current state and lets you toggle it.

## Requirements

- [LaTeX Workshop](https://marketplace.visualstudio.com/items?itemName=James-Yu.latex-workshop)
  installed and configured (`latex-workshop.view.pdf.viewer` set to `tab`,
  the default, and SyncTeX enabled in your build recipe, e.g. `-synctex=1`).
- The PDF must have been opened at least once (e.g. via
  `LaTeX Workshop: View LaTeX PDF`) so the internal viewer panel exists.

## Usage

- Click the status bar item (bottom right, next to the language mode) to
  toggle follow mode for the current document.
- `Cmd+Option+F` (macOS) / `Ctrl+Alt+F` (Windows/Linux) toggles follow mode.
- Commands: `LaTeX Follow: Toggle`, `LaTeX Follow: Enable`, `LaTeX Follow: Disable`.

## Settings

```jsonc
{
  "latexFollow.debounce": 150,  // ms the cursor must stay on a line before syncing
  "latexFollow.notify": true    // show a status bar message when toggling
}
```

## Limitations

- Only supports the internal Tab PDF preview (`latex-workshop.view.pdf.viewer: "tab"`).
  External viewers (Skim, Sioyek, etc.) are not supported, since triggering
  them on every cursor move would spawn external processes too frequently.

## License

MIT
