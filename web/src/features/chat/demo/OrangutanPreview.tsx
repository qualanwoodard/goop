import { useState } from "react";
import { details, source } from "./orangutan";
import "./OrangutanPreview.css";

export default function OrangutanPreview() {
  const [selected, setSelected] = useState(0);
  const detail = details[selected];
  return (
    <div className="answer-layout">
      <figure className="answer-photo">
        <img
          src="/examples/orangutan.jpg"
          alt="An adult orangutan with reddish hair and broad cheeks at Singapore Zoo"
          width="960"
          height="960"
        />
        <figcaption>
          <span>Up close with an orangutan</span>
          <span className="photo-attribution">
            <a
              href="https://commons.wikimedia.org/wiki/File:Portrait_of_an_Orangutan_2012.JPG"
              target="_blank"
              rel="noreferrer"
            >
              Bjørn C. Tørrissen ↗
            </a>
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 3.0 · Cropped
            </a>
          </span>
        </figcaption>
      </figure>
      <div className="answer-details">
        <div className="answer-introduction">
          <span className="canvas-eyebrow">Meet the forest dwellers</span>
          <h2>Orangutans</h2>
          <p>
            Great apes with reddish hair, long arms, and a life among the trees.
          </p>
        </div>
        <div className="detail-selector" aria-label="Explore orangutans">
          {details.map((item, index) => (
            <button
              type="button"
              key={item.label}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <article className="detail-card" aria-live="polite" aria-atomic="true">
          <span className="detail-marker">{detail.marker}</span>
          <h3>{detail.title}</h3>
          <p>{detail.text}</p>
          <a href={source} target="_blank" rel="noreferrer">
            Explore the source · WWF ↗
          </a>
        </article>
      </div>
    </div>
  );
}
