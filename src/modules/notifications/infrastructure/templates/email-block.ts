export interface ParagraphBlock {
  kind: 'paragraph';
  text: string;
}

export interface CodeBlock {
  kind: 'code';
  value: string;
  caption: string;
}

export interface ButtonBlock {
  kind: 'button';
  label: string;
  url: string;
}

export interface NoteBlock {
  kind: 'note';
  text: string;
}

export interface DetailsBlock {
  kind: 'details';
  rows: ReadonlyArray<{ label: string; value: string }>;
}

export interface ItemsBlock {
  kind: 'items';
  rows: ReadonlyArray<{ name: string; meta: string; value: string }>;
}

export type EmailBlock =
  | ParagraphBlock
  | CodeBlock
  | ButtonBlock
  | NoteBlock
  | DetailsBlock
  | ItemsBlock;

export interface BrandedEmailContent {
  subject: string;
  preheader: string;
  heading: string;
  greeting: string;
  blocks: readonly EmailBlock[];
  footnote: string;
}
