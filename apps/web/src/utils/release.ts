import { changelogSummary } from "@hmziqrs/brand-core/changelog";
import markdown from "../../../../CHANGELOG.md?raw";

export const changelog = markdown;
export const release = changelogSummary(markdown);
