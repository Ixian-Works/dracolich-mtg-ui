// The text styles are the only source of sizes, weights and families. This
// reads every screen and component, because on native a <Text> that names no
// style falls back to the system font.
import fs from "fs";
import path from "path";

import ts from "typescript";

import { inputType, tailwindType, type } from "./tokens";

const ROOT = path.join(__dirname, "..");
const STYLES = /\btext-(hero|title|heading|subheading|name|body-lg|body|label|caption)\b/;
const OLD_CLASS =
  /\btext-\[\d|\btext-(xs|sm|base|lg|[2-9]?xl)\b|\bfont-(brand|thin|light|normal|medium|semibold|bold|black|mono|sans|display)\b|\bleading-|\bitalic\b(?<!font-text-italic)/;
const OLD_STYLE = /\b(fontSize|fontWeight|fontFamily|lineHeight|fontStyle)\s*:/;

function sources(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.tsx?$/.test(p) && !/[.-]test\./.test(p) ? [p] : [];
  });
}

const files = [...sources("app"), ...sources("components")].map((file) => {
  const text = fs.readFileSync(path.join(ROOT, file), "utf8");
  return { file, text, tree: ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX) };
});

/** Every place `test` matches a line of code, comments left out. */
function found(test: RegExp) {
  return files.flatMap(({ file, text }) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
      .split("\n")
      .flatMap((line, i) => (test.test(line.replace(/(^|\s)\/\/.*$/, "")) ? [`${file}:${i + 1} ${line.trim()}`] : []))
  );
}

describe("the text styles", () => {
  it("go no lower than 12", () => {
    const sizes = [...Object.values(type), inputType].map((s) => s.fontSize);
    expect(Math.min(...sizes)).toBe(12);
  });

  it("set Cinzel on the four display styles only", () => {
    const cinzel = Object.entries(tailwindType())
      .filter(([, s]) => s.fontFamily.startsWith("Cinzel"))
      .map(([name]) => name);
    expect(cinzel).toEqual([".text-hero", ".text-title", ".text-heading", ".text-subheading"]);
  });
});

describe("screens and components", () => {
  it("use no size, weight or family class but the text styles", () => {
    expect(found(OLD_CLASS)).toEqual([]);
  });

  it("set no size, weight, family or line height inline", () => {
    expect(found(OLD_STYLE)).toEqual([]);
  });

  it("uppercase only caption labels", () => {
    expect(found(/\buppercase\b/).filter((l) => !l.includes("text-caption"))).toEqual([]);
  });

  it("name a text style on every Text, and the input style on every TextInput", () => {
    const bare: string[] = [];
    for (const { file, text, tree } of files) {
      const visit = (node: ts.Node, inText: boolean) => {
        let inside = inText;
        if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
          const open = ts.isJsxElement(node) ? node.openingElement : node;
          const tag = open.tagName.getText();
          const attributes = open.attributes.getText();
          const at = `${file}:${tree.getLineAndCharacterOfPosition(open.getStart()).line + 1}`;
          if (tag === "Text" || tag === "Animated.Text") {
            // A class held in a variable is looked up in its file.
            const variable = attributes.match(/className=\{(?:`[^`]*\$\{)?(\w+)\}/)?.[1];
            const declared = variable && text.match(new RegExp(`const ${variable} =[\\s\\S]*?;`))?.[0];
            if (!inText && !STYLES.test(attributes) && !STYLES.test(declared ?? "")) bare.push(at);
            inside = true;
          }
          if (tag === "TextInput" && !attributes.includes("inputType")) bare.push(at);
        }
        ts.forEachChild(node, (child) => visit(child, inside));
      };
      visit(tree, false);
    }
    expect(bare).toEqual([]);
  });
});
