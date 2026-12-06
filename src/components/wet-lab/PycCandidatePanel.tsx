import { useId, type ReactNode } from "react";
import styles from "./pyc-candidate-panel.module.css";

interface PycCandidate {
  code: string;
  name: ReactNode;
  description: string;
  kind: "endogenous" | "heterologous";
}

const candidates: PycCandidate[] = [
  {
    code: "A08",
    name: <>Native A08</>,
    description: "A reference for endogenous overexpression.",
    kind: "endogenous",
  },
  {
    code: "ZW",
    name: (
      <>
        <em>Aureobasidium thailandense</em> ZW03-4
      </>
    ),
    description:
      "A closely related donor with a laboratory-observed organic-acid phenotype.",
    kind: "heterologous",
  },
  {
    code: "YL",
    name: <em>Yarrowia lipolytica</em>,
    description:
      "A yeast donor with an established foundation in high-level organic acid production.",
    kind: "heterologous",
  },
  {
    code: "SC",
    name: <em>Saccharomyces cerevisiae</em>,
    description:
      "A model-yeast candidate with demonstrated applications in malate production.",
    kind: "heterologous",
  },
];

export function PycCandidatePanel() {
  const headingId = useId();

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h4 className={styles.title} id={headingId}>
        PYC candidate panel
      </h4>
      <ul className={styles.grid}>
        {candidates.map((candidate) => (
          <li
            className={styles.card}
            data-kind={candidate.kind}
            key={candidate.code}
          >
            <div className={styles.cardHeader}>
              <span className={styles.code} aria-hidden="true">
                {candidate.code}
              </span>
              <span className={styles.kind}>
                {candidate.kind === "endogenous" ? "Native" : "Heterologous"}
              </span>
            </div>
            <h5 className={styles.name}>{candidate.name}</h5>
            <p className={styles.description}>{candidate.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
