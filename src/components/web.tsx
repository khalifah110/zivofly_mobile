/**
 * Small "web-like" building blocks so the website's screens can be copied almost
 * line by line, with the same Tailwind class names:
 *   <div>    -> <Div>      (text classes pass down to the text inside, like CSS)
 *   <span>/<p>/<h1>/<label> -> <T>
 *   <button> -> <Btn>
 *   <input>/<textarea> -> <Input> / <Input multiline>
 *   lucide icons -> <Icon as={Name} className="size-4 text-primary" />
 */
import React, { createContext, useContext, useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type TextInputProps,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { useResolveClassNames } from 'uniwind';
import type { LucideIcon } from 'lucide-react-native';

/* ---------------- class helpers ---------------- */

const TEXT_CLASS =
  /^(?:[a-z]+:)*(?:text-|font-|tracking-|leading-|uppercase$|lowercase$|capitalize$|normal-case$|italic$|not-italic$|underline$|line-through$|no-underline$|whitespace-|break-|tabular-nums$)/;

/** Web-only classes that mean nothing on a phone. */
const WEB_ONLY =
  /^(?:[a-z-]+:)*(?:cursor-|transition|duration-|ease-|hover:|focus:|focus-visible:|outline-|select-|backdrop-|animate-|will-change|scroll-|sr-only$|resize|appearance-|pointer-events-|group$|peer$)/;

function isHoverLike(c: string) {
  return /(^|:)(hover|focus|focus-visible|group-hover|focus-within|placeholder):/.test(c) || c.startsWith('hover:') || c.startsWith('focus:');
}

/** Sort classes: which are for text, which are for the box. Unknown web-only ones are dropped. */
export function splitClasses(className?: string) {
  const text: string[] = [];
  const box: string[] = [];
  for (const c of (className || '').split(/\s+/)) {
    if (!c || WEB_ONLY.test(c) || isHoverLike(c)) continue;
    // sm:/md:/lg: are for wide screens; phones use the base class.
    if (/^(sm|md|lg|xl|2xl):/.test(c)) continue;
    if (TEXT_CLASS.test(c)) text.push(c);
    else box.push(c);
  }
  return { text: text.join(' '), box: box.join(' ') };
}

/** Group key so a child's class replaces the parent's class of the same kind (like CSS). */
function groupOf(c: string) {
  const m = c.match(/^((?:[a-z]+:)*)(.*)$/)!;
  const prefix = m[1];
  const u = m[2];
  let g = u;
  if (/^text-(xs|sm|base|lg|[0-9]?xl|\[\d)/.test(u)) g = 'text-size';
  else if (/^text-(left|center|right|justify|start|end)$/.test(u)) g = 'text-align';
  else if (u.startsWith('text-')) g = 'text-color';
  else if (/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(u)) g = 'font-weight';
  else if (u.startsWith('font-')) g = 'font-family';
  else if (u.startsWith('tracking-')) g = 'tracking';
  else if (u.startsWith('leading-')) g = 'leading';
  else if (/^(uppercase|lowercase|capitalize|normal-case)$/.test(u)) g = 'case';
  else if (/^(italic|not-italic)$/.test(u)) g = 'italic';
  else if (/^(underline|line-through|no-underline)$/.test(u)) g = 'decoration';
  return prefix + g;
}

export function mergeText(parent: string, own: string) {
  if (!parent) return own;
  if (!own) return parent;
  const map = new Map<string, string>();
  for (const c of parent.split(' ')) if (c) map.set(groupOf(c), c);
  for (const c of own.split(' ')) if (c) map.set(groupOf(c), c);
  return Array.from(map.values()).join(' ');
}

const TextClassContext = createContext<string>('');

/* ---------------- fonts ---------------- */

const WORK_SANS: Record<string, string> = {
  '100': 'WorkSans_400Regular',
  '200': 'WorkSans_400Regular',
  '300': 'WorkSans_400Regular',
  '400': 'WorkSans_400Regular',
  normal: 'WorkSans_400Regular',
  '500': 'WorkSans_500Medium',
  '600': 'WorkSans_600SemiBold',
  '700': 'WorkSans_700Bold',
  bold: 'WorkSans_700Bold',
  '800': 'WorkSans_700Bold',
  '900': 'WorkSans_700Bold',
};

function fixFont(style: any) {
  const s = { ...style };
  if (s.fontFamily && String(s.fontFamily).startsWith('InstrumentSerif')) {
    delete s.fontWeight;
    return s;
  }
  s.fontFamily = WORK_SANS[String(s.fontWeight ?? '400')] || 'WorkSans_400Regular';
  // Android picks the right file only by family name.
  delete s.fontWeight;
  return s;
}

/* ---------------- components ---------------- */

type ClassProps = { className?: string };
/** Website props the phone ignores (ref, label, scope, drag events...). */
type Loose = { [k: string]: any };

/** Text. Takes the text classes of its parents, then its own. */
export function T({ className, style, children, onPress, ...rest }: TextProps & ClassProps & Loose) {
  const parent = useContext(TextClassContext);
  const { text, box } = splitClasses(className);
  const merged = mergeText(mergeText('text-foreground', parent), `${text}`);
  const isTruncate = /(^|\s)truncate(\s|$)/.test(className || '');
  const lineClamp = (className || '').match(/line-clamp-(\d)/);
  const resolved = useResolveClassNames(`${merged} ${box}`.trim());
  return (
    <TextClassContext.Provider value={merge2(parent, text)}>
      <RNText
        numberOfLines={isTruncate ? 1 : lineClamp ? Number(lineClamp[1]) : undefined}
        onPress={onPress}
        {...rest}
        style={[/(^|\s)whitespace-nowrap(\s|$)/.test(merged) ? { flexShrink: 0 } : { flexShrink: 1 }, fixFont(resolved), style]}
      >
        {children}
      </RNText>
    </TextClassContext.Provider>
  );
}

function merge2(a: string, b: string) {
  return mergeText(a, b);
}

/** Wrap plain strings/numbers so they can sit inside a View. */
function wrapText(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child) =>
    typeof child === 'string' || typeof child === 'number' ? <T>{child}</T> : child
  );
}

/** A box (the website's <div>). Text classes on it reach the text inside. */
export const Div = React.forwardRef<any, ViewProps & ClassProps & Loose & { onPress?: (e?: any) => any }>(function Div(
  { className, children, onPress, onDragStart, onDragEnd, onDragOver, onDrop, label, scope, ...rest },
  ref
) {
  const parent = useContext(TextClassContext);
  const { text, box } = useMemo(() => splitClasses(className), [className]);
  const value = useMemo(() => mergeText(parent, text), [parent, text]);
  if (onPress && !(/(^|\s)fixed(\s|$)/.test(box) && /(^|\s)inset-0(\s|$)/.test(box))) {
    // A clickable <div> (cards, modal backgrounds).
    return (
      <TextClassContext.Provider value={value}>
        <Pressable ref={ref as any} className={fixBox(box)} onPress={onPress} {...rest} style={[shrinkStyle(className || ''), rest.style]}>
          {wrapText(children)}
        </Pressable>
      </TextClassContext.Provider>
    );
  }
  const cols = gridCols(box);
  if (/(^|\s)fixed(\s|$)/.test(box) && /(^|\s)inset-0(\s|$)/.test(box)) {
    // Website pop-ups (fixed inset-0) become a phone pop-up over the whole screen.
    const inner = box.replace(/(^|\s)(fixed|inset-0|z-\[?\d+\]?)(?=\s|$)/g, ' ');
    return (
      <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => onPress?.()}>
        <TextClassContext.Provider value={value}>
          {onPress ? (
            <Pressable className={`flex-1 ${fixBox(inner)}`} onPress={onPress}>
              {wrapText(children)}
            </Pressable>
          ) : (
            <View className={`flex-1 ${fixBox(inner)}`}>{wrapText(children)}</View>
          )}
        </TextClassContext.Provider>
      </Modal>
    );
  }
  if (/(^|\s)overflow-(x-)?(auto|scroll)(\s|$)/.test(box) && /(^|\s)(inline-)?flex(\s|$)/.test(box) && !/flex-col/.test(box)) {
    // A row that scrolls sideways on the website (tabs, chips).
    return (
      <TextClassContext.Provider value={value}>
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName={fixBox(box.replace(/(^|\s)overflow-\S+/g, ''))} {...rest}>
          {wrapText(children)}
        </ScrollView>
      </TextClassContext.Provider>
    );
  }
  if (/(^|\s)overflow-y-(auto|scroll)(\s|$)/.test(box) && /(^|\s)(max-h-|h-)/.test(box)) {
    // A box with its own scroll (lists inside cards).
    return (
      <TextClassContext.Provider value={value}>
        <ScrollView ref={ref} nestedScrollEnabled className={fixBox(box)} {...rest}>
          {wrapText(children)}
        </ScrollView>
      </TextClassContext.Provider>
    );
  }
  return (
    <TextClassContext.Provider value={value}>
      <View ref={ref} className={fixBox(box)} {...rest} style={[shrinkStyle(className || ''), rest.style]}>
        {cols > 1 ? gridRows(wrapText(children), cols, box) : wrapText(children)}
      </View>
    </TextClassContext.Provider>
  );
});

/** Like CSS, boxes may shrink inside a row unless they say shrink-0 / flex-none. */
function shrinkStyle(classes: string) {
  // Small pills/badges (rounded + px-, no width) keep their size, like CSS min-width: auto.
  if (/(^|\s)rounded(-\w+)?(\s|$)/.test(classes) && /(^|\s)px-/.test(classes) && !/(^|\s)(w-|flex-1|min-w-0|max-w-)/.test(classes) && /(^|\s)text-(\[1[01]px\]|\[9px\]|xs|\[10px\])/.test(classes))
    return { flexShrink: 0 };
  return /(^|\s)(shrink-0|flex-none|flex-1|grow|flex-auto|whitespace-nowrap)(\s|$)/.test(classes) ? null : { flexShrink: 1 };
}

/** Number of columns of a website grid (grid-cols-N, phone size only). */
function gridCols(box: string) {
  const parts = box.split(' ');
  if (!parts.includes('grid')) return 0;
  const m = parts.map((p) => p.match(/^grid-cols-(\d+)$/)).find(Boolean);
  return m ? Number(m[1]) : 1;
}

/** A website grid with N columns: children placed in rows of N, each taking an equal share. */
function gridRows(children: React.ReactNode, cols: number, box: string) {
  const items = React.Children.toArray(children).filter((c) => c !== '');
  const gapClass = box.split(' ').find((c) => /^gap-(\d|px|\[)/.test(c) || /^gap-x-/.test(c)) || '';
  const gap = gapClass.replace(/^gap-(x-)?/, 'gap-x-');
  const rows: React.ReactNode[] = [];
  for (let i = 0; i < items.length; i += cols) {
    const row = items.slice(i, i + cols);
    while (row.length < cols) row.push(<View key={`pad-${i}-${row.length}`} />);
    rows.push(
      <View key={`row-${i}`} className={`flex-row ${gap}`}>
        {row.map((c, j) => (
          <View key={j} className="flex-1">
            {c}
          </View>
        ))}
      </View>
    );
  }
  return rows;
}

/** On the web "flex" is a row; on phones a View is a column already. */
function fixBox(box: string) {
  const isGrid = box.split(' ').includes('grid');
  if (isGrid) {
    // In a grid, items-* / justify-items-* align inside each cell; drop them so cells stay full width.
    box = box
      .split(' ')
      .filter((p) => !/^(items-|justify-items-|place-|grid-cols-|grid-rows-|col-span|row-span|auto-)/.test(p))
      .join(' ');
  }
  const parts = box.split(' ');
  const hasFlex = parts.includes('flex') || parts.includes('inline-flex');
  const hasDir = parts.some((p) => p.startsWith('flex-col') || p.startsWith('flex-row'));
  const out = parts.filter((p) => p !== 'flex' && p !== 'inline-flex' && p !== 'block' && p !== 'inline-block' && p !== 'grid' && p !== 'inline');
  if (hasFlex && !hasDir) out.push('flex-row');
  // space-y-N / space-x-N -> gap
  // CSS mx-auto keeps a box full width (up to max-w) and centers it; on phones auto margins shrink it.
  const mx = out.indexOf('mx-auto');
  if (mx >= 0) out.splice(mx, 1, 'w-full', 'self-center');
  return out
    .map((p) => p.replace(/^space-y-/, 'gap-y-').replace(/^space-x-/, 'gap-x-'))
    .join(' ');
}

/** A button (the website's <button>). */
export function Btn({
  className,
  children,
  disabled,
  onPress,
  ...rest
}: Omit<PressableProps, 'onPress' | 'children'> & ClassProps & Loose & { onPress?: (e?: any) => any; children?: React.ReactNode }) {
  const parent = useContext(TextClassContext);
  const { text, box } = useMemo(() => splitClasses(className), [className]);
  const value = useMemo(() => mergeText(parent, text), [parent, text]);
  // disabled:opacity-50 only when disabled
  const boxClasses = box
    .split(' ')
    .filter((c) => !c.startsWith('disabled:'))
    .concat(disabled ? box.split(' ').filter((c) => c.startsWith('disabled:')).map((c) => c.slice(9)) : [])
    .join(' ');
  const hasFlex = /(^|\s)(inline-)?flex(\s|$)/.test(box);
  return (
    <TextClassContext.Provider value={value}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        className={fixBox(hasFlex ? boxClasses : `${boxClasses}`)}
        style={({ pressed }) => [shrinkStyle(className || ''), pressed ? { opacity: 0.75 } : null]}
        {...rest}
      >
        {wrapText(children)}
      </Pressable>
    </TextClassContext.Provider>
  );
}

/** Lucide icon. Size from size-N / w-N, color from text-* (or the parent's text color). */
export function Icon({
  as: Comp,
  className,
  strokeWidth,
  size: sizeProp,
  fill,
}: {
  as: LucideIcon | React.ComponentType<any>;
  className?: string;
  strokeWidth?: number;
  size?: number;
  fill?: string;
}) {
  const parent = useContext(TextClassContext);
  const { text, box } = splitClasses(className);
  const colorClass = mergeText(mergeText('text-foreground', parent), text)
    .split(' ')
    .filter((c) => groupOf(c).endsWith('text-color'))
    .join(' ');
  const style: any = useResolveClassNames(`${colorClass} ${box}`.trim());
  const size = sizeProp || style.width || style.height || 16;
  const spin = /(^|\s)animate-spin(\s|$)/.test(className || '');
  if (spin) return <ActivityIndicator size="small" color={style.color} style={{ width: size, height: size }} />;
  const { color, width, height, ...layout } = style;
  return (
    <View style={layout}>
      <Comp size={size} color={color} strokeWidth={strokeWidth ?? 2} {...(fill ? { fill: fill === 'currentColor' ? color : fill } : null)} />
    </View>
  );
}

/** Text box (the website's <input>/<textarea>). */
export const Input = React.forwardRef<any, TextInputProps & ClassProps & Loose>(function Input(
  { className, multiline, style, onKeyDown, rows, ...rest },
  ref
) {
  const { text, box } = splitClasses(className);
  const resolved = useResolveClassNames(`text-foreground ${text} ${box}`.trim());
  const placeholder: any = useResolveClassNames('text-muted-foreground');
  return (
    <TextInput
      ref={ref}
      multiline={multiline}
      placeholderTextColor={placeholder.color ? placeholder.color + '99' : undefined}
      textAlignVertical={multiline ? 'top' : 'center'}
      {...rest}
      style={[fixFont(resolved), multiline && rows ? { minHeight: rows * 20 + 24 } : null, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null, style]}
    />
  );
});

/** Scrolling page body. */
export function Page({ className, contentClassName, children, ...rest }: ScrollViewProps & ClassProps & { contentClassName?: string }) {
  return (
    <ScrollView className={`flex-1 bg-background ${className || ''}`} contentContainerClassName={fixBox(splitClasses(contentClassName || 'px-4 py-6').box)} keyboardShouldPersistTaps="handled" {...rest}>
      {children}
    </ScrollView>
  );
}

export function Spinner({ className }: ClassProps) {
  const style: any = useResolveClassNames(className || 'text-primary');
  return <ActivityIndicator color={style.color} />;
}

export { TextClassContext };
