"use client";
import Icon from "./Icons.jsx";

export function Stat({ icon, label, value, note, color, iconColor }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span className="stat-ic" style={iconColor ? { color: iconColor } : undefined}>
          <Icon name={icon} size={18} />
        </span>
        {label}
      </div>
      <div className="stat-value" style={color ? { color } : undefined}>{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}
export function SearchBox({ value, onChange, placeholder }) {
  return <div className="search"><Icon name="search" size={16} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>;
}
export function Modal({ onClose, children, onSubmit }) {
  const Tag = onSubmit ? "form" : "div";
  return (
    <div className="modal-bg" onClick={onClose}>
      <Tag className="modal" onClick={(e) => e.stopPropagation()} onSubmit={onSubmit}>{children}</Tag>
    </div>
  );
}
export function Pager({ page, pages, setPage, total, size, label }) {
  const from = total ? (page - 1) * size + 1 : 0, to = Math.min(page * size, total);
  return (
    <div className="tfoot">
      <span>Showing {from} to {to} of {total} {label}</span>
      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>&lsaquo; Previous</button>
        {Array.from({ length: pages }, (_, i) => <button key={i} className={page === i + 1 ? "on" : ""} onClick={() => setPage(i + 1)}>{i + 1}</button>)}
        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next &rsaquo;</button>
      </div>
    </div>
  );
}
export function RowActions({ onView, onEdit, onDelete }) {
  return (
    <div className="acts">
      {onView && <button className="icon-btn" title="View" aria-label="View" onClick={onView}><Icon name="eye" size={17} /></button>}
      {onEdit && <button className="icon-btn" title="Edit" aria-label="Edit" onClick={onEdit}><Icon name="pencil" size={17} /></button>}
      {onDelete && <button className="icon-btn del" title="Delete" aria-label="Delete" onClick={onDelete}><Icon name="trash" size={17} /></button>}
    </div>
  );
}
