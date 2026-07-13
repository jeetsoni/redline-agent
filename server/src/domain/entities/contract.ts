export interface Clause {
  index: number;
  /** Short heading when the source document provides one, e.g. "Confidentiality". */
  heading: string | null;
  text: string;
}

export interface Contract {
  id: string;
  title: string;
  sourceType: "docx" | "text" | "sample";
  clauses: Clause[];
  createdAt: Date;
}
