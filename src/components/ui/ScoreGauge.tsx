import styles from "./ScoreGauge.module.css";

interface ScoreGaugeProps {
  score: number;
  previousScore?: number;
  label: string;
  size?: number;
}

export function ScoreGauge({
  score,
  previousScore,
  label,
  size = 132,
}: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  const prevAngle =
    typeof previousScore === "number"
      ? (Math.max(0, Math.min(100, previousScore)) / 100) * 360 - 90
      : null;

  const toneClass =
    clamped >= 72
      ? styles.good
      : clamped >= 48
        ? styles.moderate
        : styles.high;

  const markerX =
    prevAngle !== null
      ? size / 2 + radius * Math.cos((prevAngle * Math.PI) / 180)
      : 0;
  const markerY =
    prevAngle !== null
      ? size / 2 + radius * Math.sin((prevAngle * Math.PI) / 180)
      : 0;

  return (
    <div
      className={styles.wrapper}
      style={{ inlineSize: size, blockSize: size }}
      role="img"
      aria-label={`${label}: ${clamped} out of 100${typeof previousScore === "number" ? `, previously ${Math.round(previousScore)}` : ""}`}
    >
      <div className={styles.well}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className={styles.svg}
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className={styles.track}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={`${styles.progress} ${toneClass}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
          {prevAngle !== null && (
            <circle
              cx={markerX}
              cy={markerY}
              r={4.2}
              className={styles.prevMarker}
            />
          )}
        </svg>

        <div className={styles.readout}>
          <span className={styles.value}>{clamped}</span>
          <span className={styles.caption}>{label}</span>
        </div>
      </div>
    </div>
  );
}
