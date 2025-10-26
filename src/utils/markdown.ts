import { Schema, Node as PMNode } from 'prosemirror-model';

/**
 * Parse markdown text to ProseMirror document
 * This is a simple implementation for MVP
 */
export function parseMarkdown(markdown: string, schema: Schema): PMNode {
  const lines = markdown.split('\n');
  const nodes: any[] = [];

  let currentList: any[] | null = null;
  let listType: 'bullet' | 'ordered' | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Headings
    if (line.startsWith('# ')) {
      nodes.push(schema.nodes.heading.create({ level: 1 }, schema.text(line.slice(2))));
    } else if (line.startsWith('## ')) {
      nodes.push(schema.nodes.heading.create({ level: 2 }, schema.text(line.slice(3))));
    } else if (line.startsWith('### ')) {
      nodes.push(schema.nodes.heading.create({ level: 3 }, schema.text(line.slice(4))));
    }
    // Blockquote
    else if (line.startsWith('> ')) {
      const content = schema.text(line.slice(2));
      const para = schema.nodes.paragraph.create(null, content);
      nodes.push(schema.nodes.blockquote.create(null, para));
    }
    // Code block
    else if (line.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      const code = codeLines.join('\n');
      nodes.push(schema.nodes.code_block.create(null, schema.text(code)));
    }
    // Bullet list
    else if (line.match(/^[-*]\s/)) {
      if (listType !== 'bullet') {
        if (currentList && currentList.length > 0) {
          nodes.push(schema.nodes.bullet_list.create(null, currentList));
        }
        currentList = [];
        listType = 'bullet';
      }
      const text = line.replace(/^[-*]\s/, '');
      const para = schema.nodes.paragraph.create(null, schema.text(text));
      if (currentList) currentList.push(schema.nodes.list_item.create(null, para));
    }
    // Ordered list
    else if (line.match(/^\d+\.\s/)) {
      if (listType !== 'ordered') {
        if (currentList && currentList.length > 0) {
          nodes.push(schema.nodes.ordered_list.create(null, currentList));
        }
        currentList = [];
        listType = 'ordered';
      }
      const text = line.replace(/^\d+\.\s/, '');
      const para = schema.nodes.paragraph.create(null, schema.text(text));
      if (currentList) currentList.push(schema.nodes.list_item.create(null, para));
    }
    // Empty line
    else if (line.trim() === '') {
      if (currentList) {
        if (listType === 'bullet') {
          nodes.push(schema.nodes.bullet_list.create(null, currentList));
        } else if (listType === 'ordered') {
          nodes.push(schema.nodes.ordered_list.create(null, currentList));
        }
        currentList = null;
        listType = null;
      }
    }
    // Regular paragraph
    else {
      if (currentList) {
        if (listType === 'bullet') {
          nodes.push(schema.nodes.bullet_list.create(null, currentList));
        } else if (listType === 'ordered') {
          nodes.push(schema.nodes.ordered_list.create(null, currentList));
        }
        currentList = null;
        listType = null;
      }
      if (line.trim()) {
        nodes.push(schema.nodes.paragraph.create(null, schema.text(line)));
      }
    }
  }

  // Flush remaining list
  if (currentList) {
    if (listType === 'bullet') {
      nodes.push(schema.nodes.bullet_list.create(null, currentList));
    } else if (listType === 'ordered') {
      nodes.push(schema.nodes.ordered_list.create(null, currentList));
    }
  }

  return schema.nodes.doc.create(null, nodes.length > 0 ? nodes : [schema.nodes.paragraph.create()]);
}

/**
 * Convert ProseMirror document to markdown
 */
export function toMarkdown(doc: PMNode): string {
  let markdown = '';

  doc.forEach((node) => {
    markdown += nodeToMarkdown(node) + '\n\n';
  });

  return markdown.trim();
}

function nodeToMarkdown(node: PMNode): string {
  switch (node.type.name) {
    case 'heading':
      const level = node.attrs.level;
      return '#'.repeat(level) + ' ' + node.textContent;

    case 'paragraph':
      return node.textContent;

    case 'blockquote': {
      const children: PMNode[] = [];
      node.content.forEach((n: PMNode) => children.push(n));
      return children.map((n) => '> ' + nodeToMarkdown(n)).join('\n');
    }

    case 'code_block':
      return '```\n' + node.textContent + '\n```';

    case 'bullet_list': {
      const items: PMNode[] = [];
      node.content.forEach((item: PMNode) => items.push(item));
      return items.map((item) => '- ' + item.textContent).join('\n');
    }

    case 'ordered_list': {
      const items: PMNode[] = [];
      node.content.forEach((item: PMNode) => items.push(item));
      return items.map((item, i) => `${i + 1}. ${item.textContent}`).join('\n');
    }

    default:
      return node.textContent;
  }
}
