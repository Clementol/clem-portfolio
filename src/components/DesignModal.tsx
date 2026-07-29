import { Link } from 'react-router-dom'
import type { Design } from '../data/designs'

export default function DesignModal({ design, onClose }: { design: Design, onClose: () => void }) {
  return (
    <div className="modal open" onClick={onClose}>
      <div className="modal-backdrop" />
      <div className="modal-container" onClick={e=>e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div className="modal-scroll">
          <div className="modal-header">
            <h3 className="modal-title">{design.title}</h3>
            <div className="modal-tags">{design.tags.map(t=> <span key={t} className="tag">{t}</span>)}</div>
          </div>
          <div className="modal-diagram" >
              <img src={design.diagram} alt={design.title} />
          </div>
          <div className="modal-body">
            <div className="modal-section"><h4>Overview</h4><p>{design.overview}</p></div>
            {/* <div className="modal-section"><h4>Scale Requirements</h4><p>{design.scale}</p></div> */}
            {/* <div className="modal-section"><h4>Core Decisions</h4><ul>{design.decisions.map((d,i)=><li key={i}>{d}</li>)}</ul></div>
            <div className="modal-section"><h4>Trade-offs</h4><p>{design.tradeoffs}</p></div> */}
          </div>
          <div className="modal-footer">
            <Link to={`/docs/${design.id}`} className="btn-docs">View full documentation →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
