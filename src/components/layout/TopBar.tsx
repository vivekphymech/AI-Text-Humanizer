"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils/cn";
import styles from "./TopBar.module.css";

interface TopBarProps {
  historyCount?: number;
  onToggleHistory?: () => void;
  showHistoryButton?: boolean;
}

export function TopBar({
  historyCount = 0,
  onToggleHistory,
  showHistoryButton = true,
}: TopBarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brandGroup}>
          <Link href="/" className={styles.brand} aria-label="Cadence home">
            <span className={styles.brandMark} aria-hidden="true">
              <span className={styles.markBarShort} />
              <span className={styles.markBarTall} />
              <span className={styles.markBarMid} />
            </span>
            <span className={styles.brandText}>Cadence</span>
          </Link>
          <span className={styles.brandSub}>Editorial Studio</span>
        </div>

        <nav className={styles.nav} aria-label="Primary navigation">
          <Link
            href="/"
            className={cn(styles.navLink, pathname === "/" && styles.navLinkActive)}
          >
            Studio
          </Link>
          <Link
            href="/methodology"
            className={cn(
              styles.navLink,
              pathname === "/methodology" && styles.navLinkActive,
            )}
          >
            Methodology
          </Link>
        </nav>

        <div className={styles.actions}>
          {showHistoryButton && onToggleHistory && (
            <button
              type="button"
              id="toggle-history-btn"
              onClick={onToggleHistory}
              className={styles.iconButton}
              aria-label={`Open revision history (${historyCount} saved)`}
            >
              <History size={16} strokeWidth={1.85} aria-hidden="true" />
              <span className={styles.actionLabel}>History</span>
              {historyCount > 0 && (
                <span className={styles.countBadge}>{historyCount}</span>
              )}
            </button>
          )}

          <button
            type="button"
            id="theme-toggle-btn"
            onClick={toggleTheme}
            className={styles.roundButton}
            aria-label={
              mounted
                ? `Switch to ${theme === "dark" ? "light" : "dark"} theme`
                : "Toggle color theme"
            }
            title={
              mounted
                ? `Switch to ${theme === "dark" ? "light" : "dark"} theme`
                : "Toggle theme"
            }
          >
            {mounted && theme === "dark" ? (
              <Sun size={16} strokeWidth={1.85} aria-hidden="true" />
            ) : (
              <Moon size={16} strokeWidth={1.85} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
