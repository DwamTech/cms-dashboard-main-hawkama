import type { ReactNode } from "react";
import Image from "next/image";

import { themeConfig } from "@/design-system/theme/theme.config";

import styles from "./auth-shell.module.css";

export function AuthShell({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
  version: string;
}) {
  return (
    <main className={styles.shell} dir={themeConfig.layout.direction}>
      <div className={styles.aurora} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <section className={styles.experience} aria-labelledby="auth-shell-title">
        <div className={styles.formPanel}>
          <header className={styles.header}>
            <h1 id="auth-shell-title">{title}</h1>
            <p className={styles.description}>{description}</p>
          </header>
          <div className={styles.formBody}>{children}</div>
          <div className={styles.developerCredit}>
            <span>تطوير شركة دوام</span>
            <a
              href="https://dwam-tech.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="زيارة موقع شركة دوام"
            >
              <Image
                src="/dwam-logo.png"
                alt="شركة دوام"
                width={44}
                height={44}
              />
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
