#!/usr/bin/env node
/**
 * Converts a website React page/component (div, span, button, input, lucide-react icons)
 * into the app's building blocks (Div, T, Btn, Input, Icon) with the SAME class names.
 * It does most of the copying; a person then fixes what it marks with "PORT:".
 *
 * Usage: node scripts/port-web-page.mjs <website file.tsx> <app file.tsx>
 * Needs: npm i -D @babel/parser @babel/traverse @babel/generator @babel/types prettier
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.CODEMOD_NODE_MODULES ? process.env.CODEMOD_NODE_MODULES + '/' : import.meta.url);
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generate = require('@babel/generator').default;
const t = require('@babel/types');
const prettier = require('prettier');

const [, , src, dest] = process.argv;
const code = fs.readFileSync(src, 'utf8');
const ast = parser.parse(code, { sourceType: 'module', plugins: ['typescript', 'jsx'] });

const BOX = new Set(['div', 'section', 'main', 'header', 'footer', 'nav', 'form', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'article', 'aside', 'fieldset', 'details', 'summary', 'optgroup']);
const TEXT = new Set(['span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'strong', 'em', 'b', 'i', 'small', 'code', 'pre', 'kbd']);
const SVG = { svg: 'SvgBox', path: 'Path', rect: 'Rect', circle: 'Circle', stop: 'Stop', defs: 'Defs', g: 'G', linearGradient: 'LinearGradient', line: 'Line', polyline: 'Polyline', polygon: 'Polygon', ellipse: 'Ellipse' };
const DROP_ATTR = /^(id|htmlFor|title|role|tabIndex|name|draggable|autoComplete|spellCheck|rel|target|aria-.*|data-.*|onMouseEnter|onMouseLeave|onMouseDown|onMouseUp|onKeyDown|onKeyUp|onKeyPress|onDragOver|onDragLeave|onDrop|onDragEnter|onPaste|onWheel|required|min|max|step|cols|form|method|action|noValidate|aria|loading|decoding|referrerPolicy|crossOrigin|accept|multiple|dir|lang|xmlns|xmlnsXlink|fillRule|clipRule|strokeLinecap|strokeLinejoin)$/;
const BOX_CLASS = /(^|\s)(?:[a-z]+:)*(flex|inline-flex|grid|p[xytrbl]?-|m[xytrbl]?-|bg-|border|rounded|size-|w-|h-|min-|max-|gap-|absolute|relative|shrink|grow|items-|justify-|self-|shadow|overflow|inset-|top-|left-|right-|bottom-|z-|space-[xy]-|block|inline-block|opacity-)/;

const used = new Set();
const imported = new Set();
const lucide = new Set();
const notes = [];

function attr(el, name) {
  return el.openingElement.attributes.find((a) => t.isJSXAttribute(a) && a.name.name === name);
}
function classText(el) {
  const a = attr(el, 'className');
  if (!a || !a.value) return '';
  if (t.isStringLiteral(a.value)) return a.value.value;
  return generate(a.value).code; // template / expression: check loosely
}
function rename(el, name) {
  el.openingElement.name = t.jsxIdentifier(name);
  if (el.closingElement) el.closingElement.name = t.jsxIdentifier(name);
  used.add(name);
}
function addClass(el, extra) {
  const a = attr(el, 'className');
  if (!a) el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('className'), t.stringLiteral(extra)));
  else if (t.isStringLiteral(a.value)) a.value = t.stringLiteral(`${a.value.value} ${extra}`);
}

traverse(ast, {
  ImportDeclaration(p) {
    const s = p.node.source.value;
    if (s !== 'lucide-react') p.node.specifiers.forEach((sp) => imported.add(sp.local.name));
    if (s === 'lucide-react') {
      p.node.specifiers.forEach((sp) => lucide.add(sp.local.name));
      // lucide-react-native has no brand icons: take them from brandIcons.
      const brands = p.node.specifiers.filter((sp) => ['Facebook', 'Instagram'].includes(sp.imported.name));
      p.node.specifiers = p.node.specifiers.filter((sp) => !brands.includes(sp));
      p.node.source = t.stringLiteral('lucide-react-native');
      if (brands.length) p.insertAfter(t.importDeclaration(brands, t.stringLiteral('@/components/brandIcons')));
    }
    else if (/^\.\.\/(data|hooks)\//.test(s)) p.node.source = t.stringLiteral('@/shared/' + s.slice(3));
    else if (/lib\/googlePicker$/.test(s)) p.node.source = t.stringLiteral('@/shared/lib/googlePicker');
    else if (/PublicFooter$/.test(s)) p.remove(); else if (s === 'sonner') p.node.source = t.stringLiteral('sonner-native');
    else if (/^\.\.?\/(\.\.\/)?types$/.test(s)) p.node.source = t.stringLiteral('@/shared/types');
    else if (/context\/ThemeContext$/.test(s)) p.node.source = t.stringLiteral('@/lib/theme');
    else if (/lib\/(supabaseClient|supabaseService|api|clientBackend|channels|hiddenInboxConversations|hiddenInboxMessages|knowledgeChunker|fileTextExtractor)$/.test(s))
      p.node.source = t.stringLiteral('@/shared/lib/' + s.split('/').pop());
    else if (/lib\//.test(s)) {
      p.node.source = t.stringLiteral('@/lib/' + s.split('/').pop());
      notes.push(`import from website-only lib: ${s}`);
    } else if (/pages\//.test(s) || /^\.\/[A-Z]\w*Page$/.test(s)) p.node.source = t.stringLiteral('@/screens/' + s.split('/').pop());
    else if (/components\//.test(s) || /^\.\/[A-Z]/.test(s)) p.node.source = t.stringLiteral('@/components/' + s.split('/').pop());
    else if (s === 'motion/react' || s === 'motion') notes.push('uses motion (animations): replaced by plain views');
  },
  JSXElement(p) {
    const el = p.node;
    const n = el.openingElement.name;
    if (!t.isJSXIdentifier(n)) return;
    const name = n.name;

    // lucide icon -> <Icon as={Name} .../>  (also local icon variables like `const Icon = item.icon`)
    if (lucide.has(name) || (/Icon$/.test(name) && !imported.has(name) && name !== 'ZIcon')) {
      el.openingElement.name = t.jsxIdentifier('ZIcon');
      el.openingElement.attributes.unshift(t.jsxAttribute(t.jsxIdentifier('as'), t.jsxExpressionContainer(t.identifier(name))));
      if (el.closingElement) el.closingElement.name = t.jsxIdentifier('ZIcon');
      used.add('ZIcon');
      return;
    }

    // <form onSubmit>: phones have no forms, so the submit button runs the handler.
    if (name === 'form') {
      const sub = attr(el, 'onSubmit');
      if (sub && sub.value) {
        const handler = sub.value.expression;
        p.traverse({
          JSXElement(q) {
            const b = q.node;
            if (!t.isJSXIdentifier(b.openingElement.name) || b.openingElement.name.name !== 'button') return;
            const ty = attr(b, 'type');
            const tv = ty && t.isStringLiteral(ty.value) ? ty.value.value : 'submit';
            if (tv !== 'submit' || attr(b, 'onClick')) return;
            b.openingElement.attributes.push(
              t.jsxAttribute(
                t.jsxIdentifier('onClick'),
                t.jsxExpressionContainer(
                  t.arrowFunctionExpression(
                    [],
                    t.callExpression(t.parenthesizedExpression(t.cloneNode(handler)), [
                      t.tsAsExpression(t.objectExpression([t.objectProperty(t.identifier('preventDefault'), t.arrowFunctionExpression([], t.blockStatement([])))]), t.tsAnyKeyword()),
                    ])
                  )
                )
              )
            );
          },
        });
      }
    }

    let target = null;
    if (BOX.has(name)) target = 'Div';
    else if (TEXT.has(name)) {
      const cls = classText(el);
      target = BOX_CLASS.test(cls) ? 'Div' : 'T';
      if (name === 'strong' || name === 'b') addClass(el, 'font-semibold');
    } else if (name === 'button') target = 'Btn';
    else if (name === 'a') {
      target = 'Btn';
      const href = attr(el, 'href');
      if (href && !attr(el, 'onClick')) {
        el.openingElement.attributes.push(
          t.jsxAttribute(
            t.jsxIdentifier('onPress'),
            t.jsxExpressionContainer(t.arrowFunctionExpression([], t.callExpression(t.identifier('openLink'), [t.isStringLiteral(href.value) ? href.value : href.value.expression])))
          )
        );
        used.add('openLink');
      }
    } else if (name === 'input') {
      const type = attr(el, 'type');
      const tv = type && t.isStringLiteral(type.value) ? type.value.value : 'text';
      if (tv === 'checkbox' || tv === 'radio') target = 'Checkbox';
      else if (tv === 'file') {
        target = 'FileInput';
        notes.push('file input: uses FileInput (phone file picker)');
      } else if (tv === 'range') {
        target = 'Input';
        notes.push('range input: replaced by number box');
      } else {
        target = 'Input';
        if (tv === 'password') el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('secureTextEntry')));
        if (tv === 'email') el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('keyboardType'), t.stringLiteral('email-address')), t.jsxAttribute(t.jsxIdentifier('autoCapitalize'), t.stringLiteral('none')));
        if (tv === 'number' || tv === 'tel') el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('keyboardType'), t.stringLiteral(tv === 'tel' ? 'phone-pad' : 'numeric')));
        if (tv === 'url') el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('keyboardType'), t.stringLiteral('url')), t.jsxAttribute(t.jsxIdentifier('autoCapitalize'), t.stringLiteral('none')));
      }
      if (type && target !== 'Checkbox') el.openingElement.attributes = el.openingElement.attributes.filter((a) => a !== type);
    } else if (name === 'textarea') {
      target = 'Input';
      el.openingElement.attributes.push(t.jsxAttribute(t.jsxIdentifier('multiline')));
    } else if (name === 'select') target = 'Select';
    else if (name === 'option') target = 'Option';
    else if (name === 'img') target = 'Img';
    else if (name === 'br') {
      p.replaceWith(t.jsxExpressionContainer(t.stringLiteral('\n')));
      return;
    } else if (SVG[name]) target = SVG[name];
    else if (name === 'PublicFooter') {
      p.remove();
      return;
    } else if (name === 'audio' || name === 'video' || name === 'iframe') {
      target = 'Div';
      notes.push(`<${name}> not supported on phones: left empty`);
    }
    if (!target) return;
    rename(el, target);

    // attributes
    el.openingElement.attributes = el.openingElement.attributes.filter((a) => {
      if (!t.isJSXAttribute(a)) return true;
      const an = a.name.name;
      if (typeof an !== 'string') return !SVG[name]; // xlink:href etc
      if (an === 'type' && target !== 'Checkbox') return false;
      if (DROP_ATTR.test(an) && !(SVG[name] && /^(fillRule|clipRule|strokeLinecap|strokeLinejoin)$/.test(an))) return false;
      if (an === 'onSubmit') return false;
      if (an === 'href' && target === 'Btn') return false;
      return true;
    });
    for (const a of el.openingElement.attributes) {
      if (!t.isJSXAttribute(a)) continue;
      const an = a.name.name;
      if (an === 'onClick') a.name = t.jsxIdentifier('onPress');
      if (an === 'onChange' && target === 'Input') {
        // keep the website's handler: (v) => handler({ target: { value: v } })
        a.name = t.jsxIdentifier('onChangeText');
        const h = a.value.expression;
        a.value = t.jsxExpressionContainer(
          t.arrowFunctionExpression(
            [Object.assign(t.identifier('v'), { typeAnnotation: t.tsTypeAnnotation(t.tsStringKeyword()) })],
            t.callExpression(t.parenthesizedExpression(h), [t.tsAsExpression(t.objectExpression([t.objectProperty(t.identifier('target'), t.objectExpression([t.objectProperty(t.identifier('value'), t.identifier('v'))]))]), t.tsAnyKeyword())])
          )
        );
      }
      if (an === 'disabled' && target === 'Input') {
        a.name = t.jsxIdentifier('editable');
        a.value = t.jsxExpressionContainer(t.unaryExpression('!', a.value ? a.value.expression : t.booleanLiteral(true)));
      }
      if (an === 'src' && target === 'Img') a.name = t.jsxIdentifier('src');
      if (an === 'maxLength' || an === 'placeholder' || an === 'value' || an === 'autoFocus') continue;
    }
  },
  MemberExpression(p) {
    const src = generate(p.node).code;
    if (/^window\.(confirm|alert|prompt)$/.test(src)) notes.push(`${src} used: check it`);
  },
  CallExpression(p) {
    const c = p.node.callee;
    if (t.isIdentifier(c) && (c.name === 'confirm' || c.name === 'alert')) notes.push(`${c.name}() used: check it`);
  },
});

const imports = [];
const kit = ['Div', 'T', 'Btn', 'Input', 'Page'].filter((x) => used.has(x));
if (used.has('ZIcon')) kit.push('Icon as ZIcon');
if (kit.length) imports.push(`import { ${kit.join(', ')} } from '@/components/web';`);
const extra = ['Checkbox', 'FileInput', 'Select', 'Option', 'Img', 'SvgBox', 'openLink'].filter((x) => used.has(x));
if (extra.length) imports.push(`import { ${extra.join(', ')} } from '@/components/webExtra';`);
const svgParts = Object.values(SVG).filter((x) => x !== 'SvgBox' && used.has(x));
if (svgParts.length) imports.push(`import { ${svgParts.join(', ')} } from 'react-native-svg';`);

let out = generate(ast, { retainLines: false, jsescOption: { minimal: true } }).code;
out = `// Ported from the website: ${src.replace(/^.*\/src\//, 'src/')}\n${imports.join('\n')}\n${out}`;
if (notes.length) out += `\n\n/* PORT notes:\n${[...new Set(notes)].map((x) => ' * - ' + x).join('\n')}\n */\n`;
out = await prettier.format(out, { parser: 'typescript', singleQuote: true, printWidth: 120 });
fs.writeFileSync(dest, out);
console.log(`${dest}: ${[...new Set(notes)].length} notes`);
