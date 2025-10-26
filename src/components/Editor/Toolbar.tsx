import React from 'react';
import {
  FontBoldIcon,
  FontItalicIcon,
  CodeIcon,
  QuoteIcon,
  ListBulletIcon,
} from '@radix-ui/react-icons';

interface ToolbarProps {
  onFormat?: (type: string) => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ onFormat }) => {
  const buttons = [
    { icon: FontBoldIcon, label: 'Bold', type: 'bold' },
    { icon: FontItalicIcon, label: 'Italic', type: 'italic' },
    { icon: CodeIcon, label: 'Code', type: 'code' },
    { icon: QuoteIcon, label: 'Quote', type: 'blockquote' },
    { icon: ListBulletIcon, label: 'List', type: 'bullet_list' },
  ];

  return (
    <div className="flex items-center gap-1 px-4 py-2 border-b border-border bg-background">
      {buttons.map((btn) => (
        <button
          key={btn.type}
          onClick={() => onFormat?.(btn.type)}
          className="p-2 hover:bg-accent rounded transition-colors"
          title={btn.label}
        >
          <btn.icon className="w-4 h-4" />
        </button>
      ))}

      <div className="ml-auto flex items-center gap-4 text-sm text-muted-foreground">
        <span>Word count: 0</span>
        <span>Reading time: 0 min</span>
      </div>
    </div>
  );
};

export default Toolbar;
