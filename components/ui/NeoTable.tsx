'use client'

import type { ReactNode } from 'react'

export interface NeoTableHeader {
  key:      string
  label:    string
  width?:   string   // ex: '200px', '20%'
  align?:   'left' | 'center' | 'right'
}

export type NeoTableRow = Record<string, ReactNode>

export interface NeoTableProps {
  headers:     NeoTableHeader[]
  rows:        NeoTableRow[]
  onRowClick?: (row: NeoTableRow, index: number) => void
  emptyLabel?: string
}

export function NeoTable({
  headers,
  rows,
  onRowClick,
  emptyLabel = 'Nenhum dado encontrado.',
}: NeoTableProps) {
  const isClickable = typeof onRowClick === 'function'

  const alignClass: Record<string, string> = {
    left:   'text-left',
    center: 'text-center',
    right:  'text-right',
  }

  return (
    <div
      className="w-full border-4 border-black overflow-hidden"
      style={{ boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          {/* Head — fundo preto, texto amarelo */}
          <thead>
            <tr style={{ backgroundColor: '#0A0A0A' }}>
              {headers.map((h) => (
                <th
                  key={h.key}
                  className={[
                    'px-4 py-3 text-xs font-black uppercase tracking-wide border-b-4 border-black',
                    alignClass[h.align ?? 'left'],
                  ].join(' ')}
                  style={{
                    fontFamily: 'Arial Black, Arial, sans-serif',
                    color:      '#FACC15',
                    width:      h.width,
                  }}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body — linhas alternadas branco/creme */}
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-8 text-center text-sm font-bold uppercase"
                  style={{
                    fontFamily:      'Arial, sans-serif',
                    color:           '#0A0A0A80',
                    backgroundColor: '#F5F1E3',
                  }}
                >
                  {emptyLabel}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr
                  key={i}
                  onClick={isClickable ? () => onRowClick!(row, i) : undefined}
                  role={isClickable ? 'button' : undefined}
                  tabIndex={isClickable ? 0 : undefined}
                  onKeyDown={
                    isClickable
                      ? (e) => { if (e.key === 'Enter' || e.key === ' ') onRowClick!(row, i) }
                      : undefined
                  }
                  className={[
                    'border-b-2 border-black/10 transition-all duration-100',
                    isClickable
                      ? 'cursor-pointer hover:bg-[#FACC15]/30 focus:outline-none focus:bg-[#FACC15]/20'
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    backgroundColor: i % 2 === 0 ? '#ffffff' : '#F5F1E3',
                  }}
                >
                  {headers.map((h) => (
                    <td
                      key={h.key}
                      className={[
                        'px-4 py-3 text-sm font-bold',
                        alignClass[h.align ?? 'left'],
                      ].join(' ')}
                      style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A' }}
                    >
                      {row[h.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
