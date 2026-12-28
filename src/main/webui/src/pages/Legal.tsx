import { Fragment, useEffect } from 'react';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { LEGAL } from '../legal';
import { Desk, MainBar } from '../ui/Desk';
import { Linked } from '../ui/Linked';

export default function Legal({ page }: { page: keyof typeof LEGAL }) {
  const { lang } = useLanguage();
  const { title, intro, sections } = LEGAL[page][lang];
  useEffect(() => playMusic(null), []);
  useEffect(() => { scrollTo(0, 0); }, [page]);
  return (
    <Desk bar={<MainBar />}>
      <article className="page guide legal">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
        {sections.map((s) => (
          <Fragment key={s.title}>
            <h2>{s.title}</h2>
            {s.text.map((x) => <p key={x}><Linked text={x} /></p>)}
            {s.list && <ul>{s.list.map((x) => <li key={x}>{x}</li>)}</ul>}
          </Fragment>
        ))}
      </article>
    </Desk>
  );
}
