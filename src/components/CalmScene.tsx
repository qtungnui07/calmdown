import type { CSSProperties } from 'react';
import { CoveMark } from './CoveMark';

/** A quiet, continuously moving accent; the global reduced-motion rule stills it. */
export function CalmScene() {
  return (
    <div className="welcome-art calm-scene" aria-hidden="true">
      <span className="cove-sun-ray cove-sun-ray-one" />
      <span className="cove-sun-ray cove-sun-ray-two" />
      <span className="cove-sun-ray cove-sun-ray-three" />
      <CoveMark className="cove-horizon" />
      <svg className="cove-plant" viewBox="0 0 150 160">
        <path d="M67 156C58 98 71 48 120 10" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M82 84C58 67 55 45 66 36C84 45 91 65 82 84ZM94 56C115 46 122 28 114 15C95 18 84 39 94 56ZM71 119C45 110 34 87 43 74C64 77 79 97 71 119ZM76 137C97 132 111 115 107 101C89 97 74 118 76 137Z" fill="currentColor" />
      </svg>
      <svg className="cove-water" viewBox="0 0 210 60" fill="none">
        <g>
          <path d="M-35 34Q-11 16 13 34T61 34T109 34T157 34T205 34T253 34" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M-35 48Q-11 30 13 48T61 48T109 48T157 48T205 48T253 48" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
        </g>
      </svg>
      {[0, 1, 2].map((mote) => <span key={mote} className="cove-mote" style={{ '--mote-index': mote } as CSSProperties} />)}
      <span className="cove-spark">✦</span>
    </div>
  );
}
