import type { FactViewData } from "./types";
import "./FactViewMedium.css";

type FactViewMediumProps = {
  fact: FactViewData;
  selectedTopic: number;
  onSelectTopic: (index: number) => void;
};

// Owns fact exploration; experience selection and request orchestration live above it.
export default function FactViewMedium({
  fact,
  selectedTopic,
  onSelectTopic,
}: FactViewMediumProps) {
  const detail = fact.details[selectedTopic] ?? fact.details[0];
  return (
    <div className="answer-layout">
      <figure className="answer-photo">
        <img
          src={fact.image.src}
          alt={fact.image.alt}
          width={fact.image.width}
          height={fact.image.height}
        />
        <figcaption>
          <span>{fact.image.caption}</span>
          <span className="photo-attribution">
            <a href={fact.image.creditUrl} target="_blank" rel="noreferrer">
              {fact.image.credit} ↗
            </a>
            <a href={fact.image.licenseUrl} target="_blank" rel="noreferrer">
              {fact.image.license}
            </a>
          </span>
        </figcaption>
      </figure>
      <div className="answer-details">
        <div className="answer-introduction">
          <span className="fact-eyebrow">{fact.eyebrow}</span>
          <h2>{fact.title}</h2>
          <p>{fact.description}</p>
        </div>
        <div
          className="detail-selector"
          aria-label={`Explore ${fact.title.toLowerCase()}`}
        >
          {fact.details.map((item, index) => (
            <button
              type="button"
              key={item.label}
              aria-pressed={selectedTopic === index}
              onClick={() => onSelectTopic(index)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <article className="detail-card" aria-live="polite" aria-atomic="true">
          <span className="detail-marker">{detail.marker}</span>
          <h3>{detail.title}</h3>
          <p>{detail.text}</p>
          <a href={fact.source.url} target="_blank" rel="noreferrer">
            Explore the source · {fact.source.label} ↗
          </a>
        </article>
      </div>
    </div>
  );
}
