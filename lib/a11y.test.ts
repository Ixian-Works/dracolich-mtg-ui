import fs from 'fs';
import path from 'path';
import { Platform } from 'react-native';
import ts from 'typescript';

import { controlState, currentPage, menuChoice, onOffButton, tabState, toggleState } from './a11y';

const os = Platform.OS;
afterEach(() => {
  Platform.OS = os;
});

// What the web gets is read in components/control-states.web-test.tsx.
test('on a phone each state is the one React Native reads', () => {
  expect(controlState({ busy: true, disabled: true })).toEqual({ accessibilityState: { busy: true, disabled: true } });
  expect(tabState(true)).toEqual({ accessibilityState: { selected: true } });
  expect(toggleState(false)).toEqual({ accessibilityState: { selected: false } });
  expect(onOffButton(true)).toEqual({ accessibilityRole: 'togglebutton', accessibilityState: { checked: true } });
  expect(menuChoice(true)).toEqual({ accessibilityRole: 'menuitem', accessibilityState: { selected: true } });
  expect(currentPage(true)).toEqual({ accessibilityState: { selected: true } });
});

describe('every screen and component', () => {
  const root = path.join(__dirname, '..');
  const sources = (dir: string): string[] =>
    fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
      const file = path.join(dir, e.name);
      if (e.isDirectory()) return sources(file);
      return file.endsWith('.tsx') && !/test\.tsx$/.test(file) ? [file] : [];
    });
  const files = [...sources('app'), ...sources('components')].map((file) => ({
    file,
    text: fs.readFileSync(path.join(root, file), 'utf8'),
  }));

  test('takes state from the helper, never from the bare prop', () => {
    expect(files.filter(({ text }) => /\baccessibilityState\b/.test(text)).map(({ file }) => file)).toEqual([]);
  });

  test('says when a button can be disabled or is waiting', () => {
    const silent: string[] = [];
    for (const { file, text } of files) {
      const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const visit = (node: ts.Node) => {
        if (ts.isJsxOpeningElement(node) && node.tagName.getText() === 'Pressable') {
          const attributes = node.attributes.getText();
          if (/\bdisabled=/.test(attributes) && !/\.\.\.controlState\(/.test(attributes))
            silent.push(`${file}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
        }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
    expect(silent).toEqual([]);
  });
});
