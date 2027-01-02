import React from 'react';

interface DocsBlockProps {
  id: string;
  title: string;
  lead: React.ReactNode;
  children: React.ReactNode;
}

export default function DocsBlock({ id, title, lead, children }: DocsBlockProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <h2 id={`${id}-title`} className="text-3xl font-bold text-white mb-2">
        {title}
      </h2>
      <p className="text-gray-300 max-w-2xl mb-6 leading-relaxed">{lead}</p>
      {children}
    </section>
  );
}
