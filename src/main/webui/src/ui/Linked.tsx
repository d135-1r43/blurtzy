import { Fragment } from 'react';

/** Makes the web and mail addresses in a text clickable. */
export function Linked({ text }: { text: string }) {
  return text.split(/(https:\/\/[^\s]+|[\w.]+@[\w-]+\.\w+)/).map((part, i) => (
    i % 2 ? <a key={i} href={part.startsWith('https:') ? part : `mailto:${part}`}>{part.replace('https://', '')}</a> : <Fragment key={i}>{part}</Fragment>
  ));
}
