import type { ClientConfig } from "#src/clients/types";
import {
  AT_IMPORT,
  findRestriction,
  parseDeclaration,
  splitDeclarations,
  STYLE_BLOCK,
  STYLE_DECLARATION,
  STYLESHEET_LINK,
} from "./css-rules";

interface CompatibilityIssue {
  property: string;
  value: string;
  reason: string;
  location: "inline" | "style-block";
  occurrences: number;
}

export interface CompatibilityReport {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  totalIssues: number;
  issues: CompatibilityIssue[];
  hasExternalStylesheets: boolean;
  hasAtImport: boolean;
}

const PENALTY_EXTERNAL_STYLESHEET = 10;
const PENALTY_AT_IMPORT = 8;
const PENALTY_PER_ISSUE = 3;
const INLINE_STYLE = /style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function calculateGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 50) return "C";
  if (score >= 25) return "D";
  return "F";
}

class IssueTracker {
  private map = new Map<string, CompatibilityIssue>();

  add(property: string, value: string, reason: string, location: "inline" | "style-block") {
    const key = `${property}:${location}`;
    const existing = this.map.get(key);
    if (existing) {
      existing.occurrences++;
    } else {
      this.map.set(key, { property, value, reason, location, occurrences: 1 });
    }
  }

  toArray(): CompatibilityIssue[] {
    return Array.from(this.map.values());
  }

  get size(): number {
    return this.map.size;
  }
}

function hasAtImportRule(html: string): boolean {
  for (const match of html.matchAll(STYLE_BLOCK)) {
    if (match[2] && match[2].search(AT_IMPORT) !== -1) return true;
  }
  return false;
}

function scanStyleBlocks(html: string, config: ClientConfig, tracker: IssueTracker): void {
  for (const match of html.matchAll(STYLE_BLOCK)) {
    const block = match[2];
    if (!block) continue;
    for (const declaration of block.matchAll(STYLE_DECLARATION)) {
      const property = (declaration[1] ?? "").trim().toLowerCase();
      const value = (declaration[2] ?? "").trim();
      const restriction = findRestriction(config, property, value);
      if (restriction) tracker.add(property, value, restriction.reason, "style-block");
    }
  }
}

function scanInlineStyles(html: string, config: ClientConfig, tracker: IssueTracker): void {
  for (const match of html.matchAll(INLINE_STYLE)) {
    for (const declaration of splitDeclarations(match[1] ?? match[2] ?? "")) {
      const parsed = parseDeclaration(declaration);
      const restriction = parsed && findRestriction(config, parsed.property, parsed.value);
      if (parsed && restriction) tracker.add(parsed.property, parsed.value, restriction.reason, "inline");
    }
  }
}

export function analyzeCompatibility(html: string, config: ClientConfig): CompatibilityReport {
  const tracker = new IssueTracker();

  const hasExternalStylesheets = config.stripExternalStylesheets === true && html.search(STYLESHEET_LINK) !== -1;
  const hasAtImport = config.stripAtImport === true && hasAtImportRule(html);

  scanStyleBlocks(html, config, tracker);
  scanInlineStyles(html, config, tracker);

  let score = 100;
  if (hasExternalStylesheets) score -= PENALTY_EXTERNAL_STYLESHEET;
  if (hasAtImport) score -= PENALTY_AT_IMPORT;
  score -= tracker.size * PENALTY_PER_ISSUE;
  score = Math.max(0, score);

  const issues = tracker.toArray();

  return {
    score,
    grade: calculateGrade(score),
    totalIssues: issues.length + (hasExternalStylesheets ? 1 : 0) + (hasAtImport ? 1 : 0),
    issues,
    hasExternalStylesheets,
    hasAtImport,
  };
}
