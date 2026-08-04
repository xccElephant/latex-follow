import * as vscode from 'vscode';

const enabledDocs = new Set<string>();
const timers = new Map<string, NodeJS.Timeout>();
const lastLines = new Map<string, number>();

let statusBarItem: vscode.StatusBarItem;
/** The most recently focused .tex document, kept even if focus moves to a
 * non-text-editor panel (e.g. the PDF preview webview), so the status bar
 * doesn't disappear just because the user looked at the PDF. */
let currentTexDoc: vscode.TextDocument | undefined;

function isLatexDocument(doc: vscode.TextDocument | undefined): doc is vscode.TextDocument {
  return !!doc && doc.languageId === 'latex';
}

function findVisibleLatexDocument(): vscode.TextDocument | undefined {
  const active = vscode.window.activeTextEditor?.document;
  if (isLatexDocument(active)) {
    return active;
  }
  const visible = vscode.window.visibleTextEditors.find((e) => isLatexDocument(e.document));
  return visible?.document;
}

function updateStatusBar() {
  if (!isLatexDocument(currentTexDoc)) {
    statusBarItem.hide();
    return;
  }
  const on = enabledDocs.has(currentTexDoc.uri.toString());
  statusBarItem.text = on ? '$(sync~spin) Follow: on' : '$(sync-ignored) Follow: off';
  statusBarItem.tooltip = `LaTeX Follow (${currentTexDoc.fileName.split('/').pop()}): click to toggle`;
  statusBarItem.command = 'latexFollow.toggle';
  statusBarItem.show();
}

function refreshCurrentTexDoc() {
  const found = findVisibleLatexDocument();
  if (found) {
    currentTexDoc = found;
  } else if (!currentTexDoc || !vscode.workspace.textDocuments.includes(currentTexDoc)) {
    currentTexDoc = undefined;
  }
  updateStatusBar();
}

function setFollow(doc: vscode.TextDocument, on: boolean) {
  const key = doc.uri.toString();
  if (on) {
    enabledDocs.add(key);
    lastLines.set(key, -1);
  } else {
    enabledDocs.delete(key);
    const timer = timers.get(key);
    if (timer) {
      clearTimeout(timer);
      timers.delete(key);
    }
  }
  updateStatusBar();
  const notify = vscode.workspace.getConfiguration('latexFollow').get<boolean>('notify', true);
  if (notify) {
    vscode.window.setStatusBarMessage(`LaTeX Follow: ${on ? 'enabled' : 'disabled'}`, 2000);
  }
}

export function activate(context: vscode.ExtensionContext) {
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  context.subscriptions.push(statusBarItem);

  context.subscriptions.push(
    vscode.commands.registerCommand('latexFollow.toggle', () => {
      if (!isLatexDocument(currentTexDoc)) {
        vscode.window.showWarningMessage('LaTeX Follow: no .tex document in focus.');
        return;
      }
      setFollow(currentTexDoc, !enabledDocs.has(currentTexDoc.uri.toString()));
    }),
    vscode.commands.registerCommand('latexFollow.enable', () => {
      if (isLatexDocument(currentTexDoc)) {
        setFollow(currentTexDoc, true);
      }
    }),
    vscode.commands.registerCommand('latexFollow.disable', () => {
      if (isLatexDocument(currentTexDoc)) {
        setFollow(currentTexDoc, false);
      }
    }),
    vscode.window.onDidChangeActiveTextEditor(() => refreshCurrentTexDoc()),
    vscode.window.onDidChangeVisibleTextEditors(() => refreshCurrentTexDoc()),
    vscode.window.onDidChangeTextEditorSelection((event) => {
      const editor = event.textEditor;
      const key = editor.document.uri.toString();
      if (!enabledDocs.has(key)) {
        return;
      }

      const line = event.selections[0].active.line;
      const lineText = editor.document.lineAt(line).text;
      if (line === lastLines.get(key) || lineText.trim() === '') {
        return;
      }

      const existing = timers.get(key);
      if (existing) {
        clearTimeout(existing);
      }

      const debounce = vscode.workspace.getConfiguration('latexFollow').get<number>('debounce', 150);
      const timer = setTimeout(() => {
        timers.delete(key);
        lastLines.set(key, line);
        void vscode.commands.executeCommand('latex-workshop.synctex');
      }, debounce);
      timers.set(key, timer);
    }),
    vscode.workspace.onDidCloseTextDocument((doc) => {
      const key = doc.uri.toString();
      enabledDocs.delete(key);
      lastLines.delete(key);
      const timer = timers.get(key);
      if (timer) {
        clearTimeout(timer);
        timers.delete(key);
      }
      if (currentTexDoc === doc) {
        refreshCurrentTexDoc();
      }
    })
  );

  refreshCurrentTexDoc();
}

export function deactivate() {
  for (const timer of timers.values()) {
    clearTimeout(timer);
  }
}
