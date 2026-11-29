// Turns *text* (WhatsApp style) and **text** into <strong>.
// It does not use dangerouslySetInnerHTML, so it is safe.
const BOLD = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

export default function FormattedText({ text = "" }) {
  return text.split("\n").map((line, i) => (
    <span key={i}>
      {line.split(BOLD).map((part, j) => {
        if (part.length > 4 && part.startsWith("**") && part.endsWith("**"))
          return <strong key={j}>{part.slice(2, -2)}</strong>;
        if (part.length > 2 && part.startsWith("*") && part.endsWith("*"))
          return <strong key={j}>{part.slice(1, -1)}</strong>;
        return part;
      })}
      <br />
    </span>
  ));
}