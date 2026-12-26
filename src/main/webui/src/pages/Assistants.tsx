import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { playMusic } from '../audio';
import { Desk, LogOut } from '../ui/Desk';

const ADDRESS = `${location.origin}/mcp`;
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const EXAMPLES = [
  'Create a Blurtzy quiz with 10 questions about the solar system for 12-year-olds.',
  'Add five harder questions to my geography quiz.',
  'Check my latest quiz for mistakes and give every question a fun fact.',
];

/** Something to paste elsewhere, with a button that copies it. */
function Snippet({ text, label }: { text: string; label: string }) {
  const [note, setNote] = useState('');
  const copy = () => navigator.clipboard.writeText(text).then(() => setNote('Copied'), () => setNote('Select and copy it'));
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(timer);
  }, [note]);
  return (
    <div className="snippet">
      <code>{text}</code>
      <button type="button" aria-label={`Copy ${label}`} onClick={copy}>Copy</button>
      <span className="hint" role="status">{note}</span>
    </div>
  );
}

export default function Assistants() {
  useEffect(() => playMusic(null), []);
  return (
    <Desk bar={<><span className="spacer" /><Link to="/quizzes">All quizzes</Link>{localStorage.getItem('blurtzy.signedIn') && <LogOut />}</>}>
      <article className="page guide">
        <h1>Write quizzes with an AI assistant</h1>
        <p>Connect your assistant to Blurtzy and it can create, read, change, duplicate and delete your quizzes. This works through MCP, a standard for connecting assistants to other apps. You need this address:</p>
        <Snippet text={ADDRESS} label="the address" />

        <h2>Connect it</h2>
        <section>
          <h3>Claude on the web or desktop</h3>
          {LOCAL && <p className="notice">Claude reaches Blurtzy over the internet, so this does not work with an address on your own computer. Use Claude Code or VS Code here.</p>}
          <ol>
            <li>Open Claude's settings and go to Connectors.</li>
            <li>Add a custom connector, name it Blurtzy and paste the address above.</li>
            <li>Choose Connect, log in to Blurtzy and allow access.</li>
          </ol>
        </section>
        <section>
          <h3>Claude Code</h3>
          <ol>
            <li>Run this in your terminal:<Snippet text={`claude mcp add --transport http --scope user blurtzy ${ADDRESS}`} label="the command for Claude Code" /></li>
            <li>Start Claude Code, enter <kbd>/mcp</kbd>, pick blurtzy and authenticate.</li>
            <li>Log in to Blurtzy in the browser and allow access.</li>
          </ol>
        </section>
        <section>
          <h3>VS Code</h3>
          <ol>
            <li>Open the Command Palette and run “MCP: Add Server”.</li>
            <li>Choose HTTP, paste the address above and name it blurtzy.</li>
            <li>Log in to Blurtzy when VS Code asks, and allow access.</li>
          </ol>
        </section>
        <p className="hint">ChatGPT and Cursor can't sign in to Blurtzy yet.</p>

        <h2>Try it</h2>
        <p>Ask in your own words, in any language. For example:</p>
        <ul>{EXAMPLES.map((e) => <li key={e}>{e}</li>)}</ul>
        <p>New quizzes appear in <Link to="/quizzes">your list</Link>. Read through the questions before you host: assistants get facts wrong sometimes.</p>

        <h2>Good to know</h2>
        <ul>
          <li>The assistant only reaches your own quizzes. It never sees your password.</li>
          <li>Deleting a quiz can't be undone, whether you or the assistant does it.</li>
          <li>If a quiz is open in the editor while the assistant changes it, the editor asks you to load the newer version.</li>
          <li>After a while without use, the assistant asks you to log in again.</li>
          <li>To disconnect, remove Blurtzy from the assistant's settings.</li>
        </ul>
      </article>
    </Desk>
  );
}
