/**
 * Phone versions of the website's other HTML parts: checkbox, select, image, svg, links, file input.
 */
import React, { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import Svg from 'react-native-svg';
import * as DocumentPicker from 'expo-document-picker';
import { Check, ChevronDown } from 'lucide-react-native';
import { useResolveClassNames } from 'uniwind';
import { Btn, Div, Icon, T, splitClasses } from './web';

export function openLink(href: string) {
  if (!href) return;
  const url = href.startsWith('/') ? `https://zivofly.app${href}` : href;
  void Linking.openURL(url);
}

/** <input type="checkbox"> */
export function Checkbox({
  checked,
  onChange,
  disabled,
  className,
}: {
  checked?: boolean;
  onChange?: (e: any) => void;
  disabled?: boolean;
  className?: string;
  [k: string]: any;
}) {
  return (
    <Btn
      disabled={disabled}
      onPress={() => onChange?.({ target: { checked: !checked, value: !checked } })}
      className={`size-4 rounded border items-center justify-center ${checked ? 'bg-primary border-primary' : 'border-border bg-background'} ${disabled ? 'opacity-50' : ''} ${splitClasses(className).box
        .split(' ')
        .filter((c) => /^(m[trblxy]?-|mt|shrink)/.test(c))
        .join(' ')}`}
    >
      {checked ? <Icon as={Check} className="size-3 text-primary-foreground" strokeWidth={3} /> : null}
    </Btn>
  );
}

/** <option> inside <Select> */
export function Option(_props: { value?: string | number; disabled?: boolean; children?: React.ReactNode }) {
  return null;
}

function collectOptions(children: React.ReactNode, out: { value: string; label: string; disabled?: boolean }[] = []) {
  React.Children.forEach(children, (child: any) => {
    if (!child) return;
    if (child.type === Option) {
      const label = React.Children.toArray(child.props.children).join('');
      out.push({ value: String(child.props.value ?? label), label, disabled: child.props.disabled });
    } else if (child.props?.children) collectOptions(child.props.children, out);
  });
  return out;
}

/** <select> as a button that opens a list. */
export function Select({
  value,
  onChange,
  disabled,
  className,
  children,
}: {
  value?: string | number;
  onChange?: (e: any) => void;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
  [k: string]: any;
}) {
  const [open, setOpen] = useState(false);
  const options = collectOptions(children);
  const current = options.find((o) => o.value === String(value ?? ''));
  return (
    <>
      <Btn disabled={disabled} onPress={() => setOpen(true)} className={`${className || ''} flex items-center justify-between`}>
        <T className="flex-1" numberOfLines={1}>
          {current?.label ?? ''}
        </T>
        <Icon as={ChevronDown} className="size-4 text-muted-foreground" />
      </Btn>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 bg-black/40 justify-center px-6" onPress={() => setOpen(false)}>
          <Div className="surface-card rounded-2xl max-h-[70%] overflow-hidden">
            <ScrollView>
              {options.map((o) => (
                <Btn
                  key={o.value}
                  disabled={o.disabled}
                  onPress={() => {
                    setOpen(false);
                    onChange?.({ target: { value: o.value } });
                  }}
                  className={`flex items-center justify-between px-4 py-3 border-b border-border ${o.disabled ? 'opacity-40' : ''}`}
                >
                  <T className={`text-sm flex-1 ${o.value === current?.value ? 'font-semibold text-primary' : 'text-foreground'}`}>{o.label}</T>
                  {o.value === current?.value ? <Icon as={Check} className="size-4 text-primary" /> : null}
                </Btn>
              ))}
            </ScrollView>
          </Div>
        </Pressable>
      </Modal>
    </>
  );
}

/** <img> */
export function Img({ src, alt, className, ...rest }: { src?: string; alt?: string; className?: string; [k: string]: any }) {
  if (!src) return null;
  return <Image source={{ uri: src }} accessibilityLabel={alt} className={splitClasses(className).box} resizeMode="cover" {...rest} />;
}

/** <svg className="size-4"> */
export function SvgBox({ className, viewBox, children, fill, stroke, strokeWidth }: any) {
  const s: any = useResolveClassNames(splitClasses(className).box + ' ' + splitClasses(className).text);
  const size = s.width || s.height || 16;
  return (
    <View style={{ width: s.width || size, height: s.height || size }}>
      <Svg width="100%" height="100%" viewBox={viewBox} fill={fill ?? 'none'} stroke={stroke === 'currentColor' ? s.color : stroke} strokeWidth={strokeWidth}>
        {children}
      </Svg>
    </View>
  );
}

/** <input type="file">: opens the phone's file picker and calls onChange like the website. */
export function FileInput({ onChange, accept, multiple, disabled, children, className }: any) {
  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ multiple: !!multiple, copyToCacheDirectory: true, type: '*/*' });
    if (res.canceled) return;
    // Turn picked files into File-like objects the website code can read.
    const files = await Promise.all(
      res.assets.map(async (a) => {
        const blob = await (await fetch(a.uri)).blob();
        return Object.assign(blob, { name: a.name, lastModified: Date.now(), type: a.mimeType || blob.type });
      })
    );
    onChange?.({ target: { files, value: '' }, currentTarget: { files, value: '' } });
  };
  return (
    <Btn disabled={disabled} onPress={pick} className={className}>
      {children ?? <T className="text-xs text-primary">Choose file</T>}
    </Btn>
  );
}
