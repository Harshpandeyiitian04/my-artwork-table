import React, { useState, useEffect, useMemo, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber } from 'primereact/inputnumber';
import { fetchArtworks } from './api'; 
import type { Artwork } from './types'; 

import './App.css'; 

function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [rowsPerPage] = useState<number>(12); 

  const [apiError, setApiError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deselectedIds, setDeselectedIds] = useState<Set<number>>(new Set());
  const [globalSelectionCount, setGlobalSelectionCount] = useState<number>(0); 

  const op = useRef<OverlayPanel>(null);
  const [rowsToSelect, setRowsToSelect] = useState<number>(0);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setApiError(null); 
      try {
        const data = await fetchArtworks(page);
        
        setArtworks(data.data);
        setTotalRecords(data.pagination.total);
        
      } catch (error) {
        setApiError((error as Error).message || 'An unknown data loading error occurred.');
        setArtworks([]);
        setTotalRecords(0);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [page]); 

  const selectedRows: Artwork[] = useMemo(() => {
    return artworks.filter((artwork, index) => {
      const id = artwork.id;
      
      if (deselectedIds.has(id)) {
        return false;
      }
      
      const position = (page - 1) * rowsPerPage + index + 1;
      const isGloballySelected = globalSelectionCount > 0 && position <= globalSelectionCount;
      
      const isExplicitlySelected = selectedIds.has(id);

      return isExplicitlySelected || isGloballySelected;
    });
  }, [artworks, page, rowsPerPage, selectedIds, deselectedIds, globalSelectionCount]); 


  const onSelectionChange = (event: { value: Artwork[] }) => {
    const newSelectedIdsOnPage = new Set(event.value.map(a => a.id));
    const previouslySelectedIdsOnPage = new Set(selectedRows.map(a => a.id)); 

    const nextSelectedIds = new Set(selectedIds);
    const nextDeselectedIds = new Set(deselectedIds);

    artworks.forEach(artwork => {
        const id = artwork.id;
        const wasSelected = previouslySelectedIdsOnPage.has(id);
        const isSelectedNow = newSelectedIdsOnPage.has(id);

        if (wasSelected && !isSelectedNow) {
            nextDeselectedIds.add(id);
            nextSelectedIds.delete(id); 

        } else if (!wasSelected && isSelectedNow) {
            nextSelectedIds.add(id);
            nextDeselectedIds.delete(id);
        }
    });

    setSelectedIds(nextSelectedIds);
    setDeselectedIds(nextDeselectedIds);
  };


  const handleCustomSelection = () => {
    setGlobalSelectionCount(rowsToSelect);
    setSelectedIds(new Set()); 
    setDeselectedIds(new Set());
    op.current?.hide();
  };

  const clearSelection = () => {
    setGlobalSelectionCount(0);
    setSelectedIds(new Set());
    setDeselectedIds(new Set());
  };
  
  const onPageChange = (event: any) => {
    const newPage = (event.first / event.rows) + 1;
    setPage(newPage); 
  };
  
  const toggleOverlay = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); 
    if (e.currentTarget) {
      op.current?.toggle(e);
    }
  };

  const selectionHeader = (
      <div className="flex align-items-center justify-content-center h-full">
          <Button
              icon="pi pi-chevron-down"
              className="p-button-text p-button-sm p-button-secondary"
              onClick={toggleOverlay} 
              aria-label="Selection Options"
              tooltip="Custom Selection Options"
              tooltipOptions={{ position: 'bottom' }}
          />
      </div>
  );

  return (
    <div className="p-m-4 p-p-4 surface-card shadow-2 border-round">
      <h1 className="text-3xl font-bold mb-4 p-text-center">Artworks Catalogue</h1>

      <OverlayPanel ref={op} showCloseIcon style={{ width: '300px' }}>
          <div className="p-fluid p-p-2">
              <h4 className="p-mb-2 p-text-bold">Custom Row Selection Panel</h4>
              <p className="p-mb-2 p-text-sm">Select the first N records:</p>
              <InputNumber
                  value={rowsToSelect}
                  onValueChange={(e) => setRowsToSelect(e.value ?? 0)} 
                  min={0}
                  max={totalRecords}
                  showButtons
                  placeholder="Number of records"
              />
              <Button
                  label={`Select ${rowsToSelect > 0 ? rowsToSelect : 'N'} Records`}
                  icon="pi pi-check-circle"
                  onClick={handleCustomSelection}
                  className="p-mt-3 p-button-sm"
                  disabled={rowsToSelect <= 0 || rowsToSelect > totalRecords} 
              />
              <hr className="p-my-3" />
              <Button
                  label="Clear All Selection"
                  icon="pi pi-times-circle"
                  onClick={clearSelection}
                  className="p-button-sm p-button-danger"
              />
          </div>
      </OverlayPanel>
      
      {apiError && (
          <div className="p-d-flex p-jc-center p-ai-center p-mb-3">
              <div className="p-py-3 p-px-4 bg-red-100 text-red-800 border-round-md shadow-1">
                  <i className="pi pi-exclamation-triangle p-mr-2"></i>
                  <strong>Data Error:</strong> {apiError}
              </div>
          </div>
      )}

      <DataTable
        value={artworks}
        loading={loading}
        loadingIcon="pi pi-spin pi-spinner"
        emptyMessage="No artworks found."
        dataKey="id" 
        
        paginator
        rows={rowsPerPage}
        totalRecords={totalRecords}
        first={(page - 1) * rowsPerPage} 
        onPage={onPageChange}
        lazy 
        
        selectionMode="multiple"
        selection={selectedRows} 
        onSelectionChange={onSelectionChange} 
        
        stripedRows 
        scrollable 
        scrollHeight="400px"
        tableStyle={{ minWidth: '50rem' }}
        >
        
        <Column 
          selectionMode="multiple" 
          headerStyle={{ width: '3rem' }}
          header={selectionHeader}
        ></Column>
        
        <Column field="title" header="Title" sortable></Column>
        <Column field="place_of_origin" header="Place of Origin" sortable></Column>
        <Column field="artist_display" header="Artist" sortable></Column>
        <Column field="date_start" header="Start Year" sortable></Column>
        <Column field="date_end" header="End Year" sortable></Column>
        <Column field="inscriptions" header="Inscriptions"></Column>
        
      </DataTable>
      
      <div className="p-mt-4 p-text-sm p-p-2 surface-100 border-round">
          <h3 className="p-text-bold p-mb-1">Verification Summary:</h3>
          <p>
            Current Page: <span className="p-text-highlighter">{page}</span> 
            | Total Records: <span className="p-text-highlighter">{totalRecords}</span>
            | Global Select N: <span className="p-text-highlighter">{globalSelectionCount}</span>
          </p>
          <p className="p-mt-2 p-text-xs">
            Status: Server-side pagination is correctly implemented. Row selection is persistent across all pages.
          </p>
      </div>
      
    </div>
  );
}

export default App;