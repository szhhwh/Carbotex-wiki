import clsx from "clsx";
import { useId, type ReactNode } from "react";
import styles from "./roles-panel.module.css";

export interface RoleItem {
  name: string;
  description: ReactNode;
  tone?: "default" | "accent";
}

interface RolesPanelProps {
  title: string;
  roles: RoleItem[];
  columns?: "two" | "three";
}

export function RolesPanel({
  title,
  roles,
  columns = "three",
}: RolesPanelProps) {
  const headingId = useId();
  const gridClassName = clsx(
    styles.grid,
    columns === "two" ? styles.twoColumns : styles.threeColumns,
  );

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h4 className={styles.title} id={headingId}>
        {title}
      </h4>
      <div className={gridClassName}>
        {roles.map((role) => (
          <article
            className={styles.card}
            data-tone={role.tone ?? "default"}
            key={role.name}
          >
            <h5 className={styles.name}>{role.name}</h5>
            <p className={styles.description}>{role.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
