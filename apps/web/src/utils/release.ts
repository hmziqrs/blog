import { changelogSummary } from "@hmziq/brand-core/changelog";
import markdown from "../../../../CHANGELOG.md?raw";

/** The blog's CHANGELOG.md, read once for the changelog page, its link card and the footer version. */
export const changelog = markdown;
export const release = changelogSummary(markdown);
