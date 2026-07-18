import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Markdown renderer styled for the builderBRO neobrutalist / terminal theme.
export default function Markdown({ children }) {
  return (
    <div className="bro-md text-sm leading-relaxed break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer" className="text-[#FFD200] underline underline-offset-2 hover:opacity-80" />
          ),
          code: ({ inline, className, children, ...props }) =>
            inline ? (
              <code className="bg-black/60 text-[#FFD200] px-1.5 py-0.5 border border-[#FFD200]/40 font-mono2 text-[0.85em]" {...props}>
                {children}
              </code>
            ) : (
              <code className={`block ${className || ""}`} {...props}>
                {children}
              </code>
            ),
          pre: ({ node, children, ...props }) => (
            <pre className="my-2 bg-black border-2 border-[#FFD200] p-3 overflow-x-auto text-[#7CFC00] font-mono2 text-xs leading-relaxed" {...props}>
              {children}
            </pre>
          ),
          ul: ({ node, ...props }) => <ul className="list-disc pl-5 my-2 space-y-1" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal pl-5 my-2 space-y-1" {...props} />,
          h1: ({ node, ...props }) => <h1 className="font-display uppercase text-xl mt-3 mb-1" {...props} />,
          h2: ({ node, ...props }) => <h2 className="font-display uppercase text-lg mt-3 mb-1" {...props} />,
          h3: ({ node, ...props }) => <h3 className="font-bold uppercase text-sm mt-2 mb-1" {...props} />,
          p: ({ node, ...props }) => <p className="my-1.5" {...props} />,
          strong: ({ node, ...props }) => <strong className="text-white font-bold" {...props} />,
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-[#FFD200] pl-3 my-2 italic text-neutral-300" {...props} />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-2"><table className="border-2 border-[#FFD200] text-xs" {...props} /></div>
          ),
          th: ({ node, ...props }) => <th className="border border-[#FFD200]/60 px-2 py-1 bg-[#FFD200] text-black" {...props} />,
          td: ({ node, ...props }) => <td className="border border-[#FFD200]/40 px-2 py-1" {...props} />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
