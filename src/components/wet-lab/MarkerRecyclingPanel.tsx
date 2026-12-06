import styles from "./marker-recycling-panel.module.css";

const applications = [
  {
    marker: "NAT",
    title: "Expression constructs",
    description:
      "Excision removes the nourseothricin-resistance (NAT) interval while retaining the translation elongation factor (TEF) promoter and target gene located outside it. The expression region is therefore preserved for subsequent strain engineering.",
  },
  {
    marker: "HPT",
    title: "Knockout constructs",
    description:
      "Excision removes the hygromycin B phosphotransferase (HPT) interval while retaining the target-gene deletion or disruption established by homologous recombination. Removing the marker does not restore the original target gene.",
  },
];

export function MarkerRecyclingPanel() {
  return (
    <section
      className={styles.panel}
      aria-label="Marker recycling outcomes for expression and knockout constructs"
    >
      <p className={styles.lead}>The system supports two applications:</p>
      <div className={styles.grid}>
        {applications.map((application) => (
          <article className={styles.card} key={application.marker}>
            <span className={styles.marker}>{application.marker}</span>
            <h5 className={styles.name}>{application.title}</h5>
            <p className={styles.description}>{application.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
