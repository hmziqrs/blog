import type { ReactNode } from "react";
import type { EmailClient } from "../clients/types";

interface ToolbarProps {
  client: EmailClient;
  onClientChange: (client: EmailClient) => void;
  deviceType: "mobile" | "desktop";
  onDeviceChange: (device: "mobile" | "desktop") => void;
  darkMode: boolean;
  onDarkModeChange: (enabled: boolean) => void;
  showFullEmail: boolean;
  onShowFullEmailChange: (show: boolean) => void;
  selectedSlug: string;
  onSlugChange: (slug: string) => void;
  slugs: string[];
}

const clientOptions: { value: EmailClient; label: string }[] = [
  { value: "raw", label: "Browser (Raw)" },
  { value: "gmail", label: "Gmail Web" },
  { value: "outlook", label: "Outlook" },
];

const deviceOptions: { value: "mobile" | "desktop"; label: string }[] = [
  { value: "desktop", label: "Desktop" },
  { value: "mobile", label: "Mobile" },
];

function Divider() {
  return <div className="w-px h-6 bg-border" />;
}

type Option<T extends string> = { value: T; label: string };

function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-text-secondary font-medium">{label}:</label>
      <div className="flex bg-bg-tertiary rounded-lg p-1 border border-border">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              value === option.value
                ? "bg-accent text-white"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function IconToggle({
  label,
  active,
  activeClass,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  activeClass: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border transition-colors ${
        active
          ? activeClass
          : "bg-bg-tertiary border-border text-text-secondary hover:text-text-primary"
      }`}
    >
      {children}
      {label}
    </button>
  );
}

export function Toolbar({
  client,
  onClientChange,
  deviceType,
  onDeviceChange,
  darkMode,
  onDarkModeChange,
  showFullEmail,
  onShowFullEmailChange,
  selectedSlug,
  onSlugChange,
  slugs,
}: ToolbarProps) {
  return (
    <div className="bg-bg-secondary border-b border-border p-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm text-text-secondary font-medium">Newsletter:</label>
          <select
            value={selectedSlug}
            onChange={(e) => onSlugChange(e.target.value)}
            className="bg-bg-tertiary text-text-primary text-sm rounded-lg px-3 py-2 border border-border focus:ring-2 focus:ring-accent focus:border-accent min-w-[200px]"
          >
            {slugs.map((slug) => (
              <option key={slug} value={slug}>
                {slug}
              </option>
            ))}
          </select>
        </div>

        <Divider />

        <SegmentedControl
          label="Client"
          value={client}
          options={clientOptions}
          onChange={onClientChange}
        />

        <Divider />

        <SegmentedControl
          label="Device"
          value={deviceType}
          options={deviceOptions}
          onChange={onDeviceChange}
        />

        <Divider />

        <IconToggle
          label={darkMode ? "Light" : "Dark"}
          active={darkMode}
          activeClass="bg-accent/20 border-accent text-accent"
          onClick={() => onDarkModeChange(!darkMode)}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {darkMode ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            )}
          </svg>
        </IconToggle>

        <Divider />

        <IconToggle
          label={showFullEmail ? "Full Email" : "Body Only"}
          active={showFullEmail}
          activeClass="bg-success/20 border-success text-success"
          onClick={() => onShowFullEmailChange(!showFullEmail)}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </IconToggle>
      </div>
    </div>
  );
}
