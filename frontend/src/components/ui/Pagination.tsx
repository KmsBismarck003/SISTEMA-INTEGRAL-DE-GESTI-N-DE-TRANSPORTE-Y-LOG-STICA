import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

const NavBtn: React.FC<{
  onClick: () => void;
  disabled: boolean;
  title?: string;
  children: React.ReactNode;
}> = ({ onClick, disabled, title, children }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={title}
    style={{
      width: '28px',
      height: '28px',
      borderRadius: 'var(--radius-sm)',
      border: '1px solid var(--border-base)',
      background: 'transparent',
      color: 'var(--text-muted)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.35 : 1,
      transition: 'all 0.15s ease',
      fontFamily: 'inherit',
    }}
    className="hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
  >
    {children}
  </button>
);

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const delta = 1;
    const left = currentPage - delta;
    const right = currentPage + delta;

    let range: number[] = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= left && i <= right)) {
        range.push(i);
      }
    }

    let l: number | null = null;
    for (const i of range) {
      if (l !== null) {
        if (i - l === 2) {
          pages.push(l + 1);
        } else if (i - l > 2) {
          pages.push('...');
        }
      }
      pages.push(i);
      l = i;
    }

    return pages;
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px 16px',
        background: 'var(--bg-surface)',
        borderTop: '1px solid var(--border-subtle)',
        borderBottomLeftRadius: 'var(--radius-lg)',
        borderBottomRightRadius: 'var(--radius-lg)',
        userSelect: 'none',
      }}
    >
      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', letterSpacing: '-0.01em' }}>
        Mostrando{' '}
        <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>{startItem}</span>
        {' '}–{' '}
        <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>{endItem}</span>
        {' '}de{' '}
        <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>{totalItems}</span>
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
        <NavBtn onClick={() => onPageChange(1)} disabled={currentPage === 1} title="Primera">
          <ChevronsLeft size={12} />
        </NavBtn>
        <NavBtn onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} title="Anterior">
          <ChevronLeft size={12} />
        </NavBtn>

        {getPageNumbers().map((page, idx) => {
          if (page === '...') {
            return (
              <span
                key={`dots-${idx}`}
                style={{ padding: '0 5px', fontSize: '11.5px', color: 'var(--text-muted)' }}
              >
                …
              </span>
            );
          }
          const pageNum = page as number;
          const isActive = pageNum === currentPage;
          return (
            <button
              key={`page-${pageNum}`}
              onClick={() => onPageChange(pageNum)}
              style={{
                width: '28px',
                height: '28px',
                borderRadius: 'var(--radius-sm)',
                border: isActive ? 'none' : '1px solid var(--border-base)',
                background: isActive ? 'var(--accent)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-muted)',
                fontSize: '11.5px',
                fontWeight: isActive ? '600' : '400',
                fontFamily: 'inherit',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              className={isActive ? '' : 'hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'}
            >
              {pageNum}
            </button>
          );
        })}

        <NavBtn onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} title="Siguiente">
          <ChevronRight size={12} />
        </NavBtn>
        <NavBtn onClick={() => onPageChange(totalPages)} disabled={currentPage === totalPages} title="Última">
          <ChevronsRight size={12} />
        </NavBtn>
      </div>
    </div>
  );
};
export default Pagination;
